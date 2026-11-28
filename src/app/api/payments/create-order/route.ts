import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId } from '@/lib/security/auth';
import { getServerEnv } from '@/config/env';
import { PRICING_PLANS } from '@/config/plans';

export async function POST(req: NextRequest) {
  try {
    const userId = getAuthenticatedUserId(req);
    const body = await req.json();
    const { planId, billingCycle = 'monthly', currency = 'INR', provider = 'razorpay' } = body;

    const plan = PRICING_PLANS[planId];
    if (!plan || planId === 'FREE') {
      return NextResponse.json({ error: 'Invalid plan selected for checkout' }, { status: 400 });
    }

    const env = getServerEnv();
    const isYearly = billingCycle === 'yearly';
    const amount =
      currency.toUpperCase() === 'USD'
        ? isYearly
          ? plan.prices.yearly.usd
          : plan.prices.monthly.usd
        : isYearly
        ? plan.prices.yearly.inr
        : plan.prices.monthly.inr;

    // Generate unique order ID
    const timestamp = Date.now();
    const orderId =
      provider === 'stripe'
        ? `cs_test_${crypto.randomBytes(12).toString('hex')}`
        : `order_${timestamp}_${crypto.randomBytes(6).toString('hex')}`;

    // Record pending transaction in MySQL
    const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    const transaction = await prisma.transaction.create({
      data: {
        userId,
        amount,
        currency: currency.toUpperCase(),
        plan: planId,
        billingCycle: isYearly ? 'yearly' : 'monthly',
        provider,
        orderId,
        status: 'PENDING',
        invoiceNumber,
      },
    });

    // If real Razorpay API key is configured with live credentials, call Razorpay Orders API
    let razorpayPayload: any = null;
    let actualRazorpayOrderId: string | null = null;
    if (
      provider === 'razorpay' &&
      env.RAZORPAY_KEY_ID &&
      env.RAZORPAY_KEY_SECRET &&
      !env.RAZORPAY_KEY_ID.includes('demo') &&
      !env.RAZORPAY_KEY_SECRET.includes('demo')
    ) {
      try {
        const authHeader = 'Basic ' + Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: authHeader,
          },
          body: JSON.stringify({
            amount: amount * 100, // in smallest currency unit (paise/cents)
            currency: currency.toUpperCase(),
            receipt: invoiceNumber,
            notes: { userId, planId, billingCycle },
          }),
        });
        if (rzpRes.ok) {
          razorpayPayload = await rzpRes.json();
          actualRazorpayOrderId = razorpayPayload.id;
          // Update transaction with actual razorpay order ID
          await prisma.transaction.update({
            where: { id: transaction.id },
            data: { orderId: razorpayPayload.id },
          });
        }
      } catch (e) {
        console.warn('Direct Razorpay API call fallback to standard signed checkout mode:', e);
      }
    }

    return NextResponse.json({
      success: true,
      order: {
        id: actualRazorpayOrderId || orderId,
        razorpayOrderId: actualRazorpayOrderId,
        amount,
        currency: currency.toUpperCase(),
        planId,
        planName: plan.name,
        billingCycle,
        invoiceNumber,
        keyId: env.RAZORPAY_KEY_ID || 'rzp_test_U3vgX8jGPe8Nxs',
        stripePublishableKey: env.STRIPE_PUBLISHABLE_KEY || 'pk_test_mock_stripe_key_aureli',
      },
    });
  } catch (err: any) {
    console.error('Create order error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to initiate checkout order' },
      { status: 500 }
    );
  }
}
