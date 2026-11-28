'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, ArrowRight, Download, ShieldCheck, Crown } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

function SuccessContent() {
  const searchParams = useSearchParams();
  const plan = searchParams.get('plan') || 'PRO';
  const tx = searchParams.get('tx') || `TX-${Date.now()}`;
  const [downloaded, setDownloaded] = useState(false);

  const handleDownloadReceipt = () => {
    const receiptContent = `================================================
AURELI - PAYMENT RECEIPT & TAX INVOICE
================================================
Invoice No: INV-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}
Date: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}
Transaction ID: ${tx}
Subscription Plan: ${plan} Plan
Status: PAID & VERIFIED
Payment Gateway: Razorpay 256-Bit SSL
================================================
Capabilities Activated:
- Autonomous Multi-Turn Intelligence (NEXUS v1.0.0)
- High-Fidelity Diffusion Image Studio & 4K Vision
- Conversational Real-Time Voice Synthesis
- AES-256-GCM Encrypted Key Vault
================================================
Thank you for subscribing to AURELI!
Support: support@aureli.ai
================================================`;

    const blob = new Blob([receiptContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Aureli-Receipt-${tx}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    setDownloaded(true);
  };

  return (
    <main className="flex-1 flex items-center justify-center px-4 py-20 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-emerald-500/10 blur-[120px] rounded-full pointer-events-none -z-10" />

      <div className="w-full max-w-lg rounded-3xl surface-editorial p-8 sm:p-10 text-center space-y-6">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 mb-2">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-200 text-xs font-semibold uppercase tracking-wider border border-amber-500/25 inline-flex items-center gap-1.5">
            <Crown className="w-3.5 h-3.5 text-amber-300" />
            {plan} Plan Active
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] text-white">Payment Confirmed</h1>
          <p className="text-xs sm:text-sm text-[#A6ADC5]">
            Your subscription has been verified and activated on your account.
          </p>
        </div>

        <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-4 text-left space-y-2.5 text-xs">
          <div className="flex justify-between items-center text-[#A6ADC5]">
            <span>Transaction Reference:</span>
            <span className="font-mono text-white text-[11px] truncate max-w-[200px]">{tx}</span>
          </div>
          <div className="flex justify-between items-center text-[#A6ADC5]">
            <span>Activated Plan:</span>
            <span className="font-bold text-white">{plan}</span>
          </div>
          <div className="flex justify-between items-center text-[#A6ADC5]">
            <span>Billing Status:</span>
            <span className="text-emerald-400 font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Active & Verified
            </span>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
          <Link
            href="/dashboard"
            className="w-full sm:flex-1 py-3 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#783BFF] to-[#9333EA] hover:from-[#6B2FE6] hover:to-[#7E22CE] shadow-lg shadow-[#783BFF]/25 transition-all flex items-center justify-center gap-2"
          >
            <span>Go to Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          <button
            onClick={handleDownloadReceipt}
            className="w-full sm:w-auto py-3 px-4 rounded-xl text-xs font-semibold text-[#A6ADC5] hover:text-white bg-[#171E37] hover:bg-[#1C2544] border border-[#303858] transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{downloaded ? 'Invoice Downloaded' : 'Download Invoice'}</span>
          </button>
        </div>
      </div>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen bg-[#090D1C] text-[#F8F7FF] flex flex-col selection:bg-[#783BFF]/40">
      <Navbar />
      <Suspense fallback={<div className="p-12 text-center text-xs text-[#77809C]">Loading receipt...</div>}>
        <SuccessContent />
      </Suspense>
      <Footer />
    </div>
  );
}
