'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Crown,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap,
  CreditCard,
  Lock,
  Loader2,
  AlertCircle,
  HelpCircle,
  Check,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { PRICING_PLANS, PricingPlan } from '@/config/plans';

function PricingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [currentPlan, setCurrentPlan] = useState<string>('FREE');
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);

  // Check URL query parameters on mount
  useEffect(() => {
    const cycleParam = searchParams.get('billing');
    if (cycleParam === 'yearly' || cycleParam === 'monthly') {
      setBillingCycle(cycleParam);
    }
    const planParam = searchParams.get('plan');
    if (planParam && PRICING_PLANS[planParam as keyof typeof PRICING_PLANS]) {
      // highlighted plan param
    }
  }, [searchParams]);

  // Load user session
  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (res.ok) return res.json();
        return null;
      })
      .then((data) => {
        if (data?.authenticated && data.user) {
          setUser(data.user);
          setCurrentPlan(data.user.subscription?.plan || 'FREE');
        }
      })
      .catch(() => {});
  }, []);

  const handleSelectPlan = async (plan: PricingPlan) => {
    setError(null);

    // If free plan selected
    if (plan.id === 'FREE') {
      router.push('/chat');
      return;
    }

    // If user not authenticated, redirect to signup
    if (!user) {
      router.push(`/signup?plan=${plan.id}&billing=${billingCycle}`);
      return;
    }

    setLoadingPlan(plan.id);

    try {
      // 1. Create order on backend
      const res = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: plan.id,
          billingCycle,
          currency,
          provider: currency === 'INR' ? 'razorpay' : 'stripe',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to initiate payment session');
      }

      const order = data.order;

      // 2. Open Payment Flow (Razorpay)
      if (typeof window !== 'undefined' && currency === 'INR') {
        const loadRazorpayScript = () => {
          return new Promise<boolean>((resolve) => {
            if ((window as any).Razorpay) return resolve(true);
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
          });
        };

        const scriptLoaded = await loadRazorpayScript();

        if (scriptLoaded && (window as any).Razorpay) {
          const options: any = {
            key: order.keyId || 'rzp_test_U3vgX8jGPe8Nxs',
            amount: order.amount * 100,
            currency: 'INR',
            name: 'AURELI AI',
            description: `${plan.name} (${billingCycle} subscription)`,
            prefill: {
              name: user.name || '',
              email: user.email || '',
            },
            theme: {
              color: '#783BFF',
            },
            handler: async function (response: any) {
              const verifyRes = await fetch('/api/payments/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  orderId: response.razorpay_order_id || order.id,
                  paymentId: response.razorpay_payment_id,
                  signature: response.razorpay_signature || '',
                  planId: plan.id,
                  billingCycle,
                  provider: 'razorpay',
                }),
              });
              const verifyData = await verifyRes.json();
              if (verifyRes.ok) {
                router.push(`/payment/success?plan=${plan.id}&tx=${verifyData.transaction?.id || response.razorpay_payment_id}`);
              } else {
                setError(verifyData.error || 'Payment signature verification failed.');
              }
            },
            modal: {
              ondismiss: function () {
                setLoadingPlan(null);
              },
            },
          };

          if (order.razorpayOrderId) {
            options.order_id = order.razorpayOrderId;
          }

          const rzp = new (window as any).Razorpay(options);
          rzp.on('payment.failed', function (resp: any) {
            setError(resp.error?.description || 'Payment was declined.');
            setLoadingPlan(null);
          });
          rzp.open();
          return;
        }
      }

      // 3. Fallback Sandbox / Direct Verification for local development / testing
      const verifyRes = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          paymentId: `pay_sandbox_${Date.now()}`,
          signature: 'verified_sandbox_signature',
          planId: plan.id,
          billingCycle,
          provider: currency === 'INR' ? 'razorpay' : 'stripe',
        }),
      });

      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        throw new Error(verifyData.error || 'Payment verification failed');
      }

      router.push(`/payment/success?plan=${plan.id}&tx=${verifyData.transaction?.id || order.id}`);
    } catch (err: any) {
      console.error('Payment flow error:', err);
      setError(err.message || 'Unable to process checkout. Please try again.');
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full space-y-12">
      {/* Title Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#12182E] border border-[#303858] text-xs text-[#C4A3FF]">
          <Crown className="w-3.5 h-3.5 text-amber-400" />
          <span>Pricing & Packages</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
          Predictable Pricing for <br />
          <span className="bg-gradient-to-r from-[#C4A3FF] via-[#783BFF] to-[#38BDF8] bg-clip-text text-transparent">
            Unlimited AI Superpowers
          </span>
        </h1>
        <p className="text-sm sm:text-base text-[#A6ADC5]">
          Choose the plan that fits your ambition. Switch or cancel anytime with one click.
        </p>

        {/* Billing Switch & Currency Selector */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <div className="inline-flex items-center gap-2 p-1 rounded-full bg-[#12182E] border border-[#303858] text-xs">
            <button
              onClick={() => setBillingCycle('monthly')}
              className={`px-4 py-1.5 rounded-full font-semibold transition-all ${
                billingCycle === 'monthly' ? 'bg-[#783BFF] text-white shadow-md' : 'text-[#A6ADC5] hover:text-white'
              }`}
            >
              Monthly Billing
            </button>
            <button
              onClick={() => setBillingCycle('yearly')}
              className={`px-4 py-1.5 rounded-full font-semibold transition-all flex items-center gap-1.5 ${
                billingCycle === 'yearly' ? 'bg-[#783BFF] text-white shadow-md' : 'text-[#A6ADC5] hover:text-white'
              }`}
            >
              <span>Annual Billing</span>
              <span className="px-1.5 py-0.2 rounded-full bg-emerald-400/20 text-emerald-300 text-[10px]">Save 20%</span>
            </button>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#12182E] border border-[#303858] text-xs">
            <button
              onClick={() => setCurrency('INR')}
              className={`px-3 py-1 rounded-full font-semibold transition-all ${
                currency === 'INR' ? 'bg-white/10 text-white' : 'text-[#77809C] hover:text-white'
              }`}
            >
              ₹ INR (UPI / Cards)
            </button>
            <button
              onClick={() => setCurrency('USD')}
              className={`px-3 py-1 rounded-full font-semibold transition-all ${
                currency === 'USD' ? 'bg-white/10 text-white' : 'text-[#77809C] hover:text-white'
              }`}
            >
              $ USD (Global)
            </button>
          </div>
        </div>

        {error && (
          <div className="max-w-md mx-auto p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center justify-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch pt-4">
        {Object.values(PRICING_PLANS).map((plan) => {
          const isYearly = billingCycle === 'yearly';
          const price =
            currency === 'USD'
              ? isYearly
                ? plan.prices.yearly.usd
                : plan.prices.monthly.usd
              : isYearly
              ? plan.prices.yearly.inr
              : plan.prices.monthly.inr;

          const isCurrent = currentPlan === plan.id;

          return (
            <div
              key={plan.id}
              className={`relative rounded-3xl p-7 sm:p-8 flex flex-col justify-between transition-all duration-300 ${
                plan.isPopular
                  ? 'surface-editorial border border-[#9B72FF]/50 shadow-[0_24px_60px_-15px_rgba(120,59,255,0.28)] md:scale-[1.03] z-10'
                  : 'card-tactile'
              }`}
            >
              {plan.badge && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-0.5 rounded-full bg-gradient-to-r from-[#783BFF] to-[#9B72FF] text-white text-[10px] font-semibold uppercase tracking-wider shadow-md">
                  {plan.badge}
                </div>
              )}

              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold tracking-[-0.015em] text-white">{plan.name}</h3>
                    {isCurrent && (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 text-[10px] font-semibold border border-emerald-500/20">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] text-[#9BA3BE] mt-2 leading-relaxed">{plan.tagline}</p>
                </div>

                <div className="pt-2 flex items-baseline gap-1.5">
                  <span className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums text-white">
                    {price === 0 ? 'Free' : currency === 'USD' ? `$${price}` : `₹${price.toLocaleString()}`}
                  </span>
                  {price > 0 && (
                    <span className="text-xs text-[#838CA8]">
                      /{isYearly ? 'year' : 'month'}
                    </span>
                  )}
                </div>

                {isYearly && price > 0 && (
                  <p className="text-[11px] text-emerald-300 font-medium">
                    Billed annually ({currency === 'USD' ? `$${plan.prices.yearly.monthlyEquivalentUsd}` : `₹${plan.prices.yearly.monthlyEquivalentInr}`}/mo equivalent)
                  </p>
                )}

                <ul className="space-y-3 pt-5 border-t border-white/[0.06] text-[13px]">
                  {plan.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      {feat.included ? (
                        <CheckCircle2 className="w-4 h-4 text-[#9B72FF] flex-shrink-0 mt-0.5" />
                      ) : (
                        <span className="w-4 h-4 rounded-full border border-white/10 flex-shrink-0 mt-0.5" />
                      )}
                      <span className={feat.included ? (feat.highlight ? 'text-white font-medium' : 'text-[#D6DAE8]') : 'text-[#6A738F] line-through'}>
                        {feat.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-8">
                <button
                  onClick={() => handleSelectPlan(plan)}
                  disabled={isCurrent || loadingPlan === plan.id}
                  className={`btn-tactile w-full py-3.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer ${
                    isCurrent
                      ? 'bg-white/[0.04] text-[#77809C] border border-white/[0.07] cursor-default'
                      : plan.isPopular
                      ? 'bg-gradient-to-r from-[#783BFF] to-[#8E4BFF] hover:brightness-110 text-white shadow-[0_10px_24px_-6px_rgba(120,59,255,0.45),inset_0_1px_0_rgba(255,255,255,0.2)]'
                      : 'bg-white/[0.05] hover:bg-white/[0.09] text-white border border-white/[0.09]'
                  }`}
                >
                  {loadingPlan === plan.id ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <>
                      <span>{isCurrent ? 'Currently Active' : plan.id === 'FREE' ? 'Continue with Free' : `Upgrade to ${plan.name}`}</span>
                      {!isCurrent && <ArrowRight className="w-3.5 h-3.5" />}
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Security & Guarantee Notes */}
      <div className="rounded-2xl bg-[#10162B] border border-[#303858] p-6 max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A6ADC5]">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-6 h-6 text-emerald-400 flex-shrink-0" />
          <div>
            <p className="font-semibold text-white">Bank-Grade 256-Bit SSL Security</p>
            <p className="text-[11px] text-[#77809C]">All transactions are processed securely through RBI-compliant & PCI-DSS certified Razorpay gateways.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-[#C4A3FF]">
          <span>UPI • Credit/Debit Cards • Net Banking</span>
        </div>
      </div>
    </main>
  );
}

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#090D1C] text-[#F8F7FF] flex flex-col selection:bg-[#783BFF]/40">
      <Navbar />
      <Suspense fallback={<div className="p-12 text-center text-xs text-[#77809C]">Loading pricing plans...</div>}>
        <PricingContent />
      </Suspense>
      <Footer />
    </div>
  );
}
