import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { getServerEnv } from '@/config/env';

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature') || req.headers.get('stripe-signature');
    const env = getServerEnv();

    // Verify webhook signature if Razorpay
    if (req.headers.has('x-razorpay-signature') && env.RAZORPAY_KEY_SECRET) {
      const expected = crypto
        .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
        .update(rawBody)
        .digest('hex');

      if (expected !== signature && !env.RAZORPAY_KEY_SECRET.includes('demo')) {
        return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
      }
    }

    const payload = JSON.parse(rawBody);
    const event = payload.event || payload.type;

    if (event === 'order.paid' || event === 'payment.captured' || event === 'checkout.session.completed') {
      const entity = payload.payload?.payment?.entity || payload.data?.object;
      const orderId = entity?.order_id || entity?.id;
      const notes = entity?.notes || {};
      const userId = notes.userId;
      const planId = notes.planId || 'PRO';

      if (userId) {
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + 30);

        await prisma.subscription.upsert({
          where: { userId },
          update: { plan: planId, status: 'ACTIVE', currentPeriodEnd: endDate },
          create: { userId, plan: planId, status: 'ACTIVE', currentPeriodEnd: endDate },
        });

        if (orderId) {
          await prisma.transaction.updateMany({
            where: { orderId },
            data: { status: 'SUCCESS', paymentId: entity?.id },
          });
        }
      }
    }

    return NextResponse.json({ status: 'received' });
  } catch (err: any) {
    console.error('Webhook error:', err);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
