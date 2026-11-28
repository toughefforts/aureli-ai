'use client';

import React from 'react';
import Link from 'next/link';
import { XCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

export default function PaymentCancelPage() {
  return (
    <div className="min-h-screen bg-[#090D1C] text-[#F8F7FF] flex flex-col selection:bg-[#783BFF]/40">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-20 sm:px-6 lg:px-8 relative overflow-hidden">
        <div className="w-full max-w-md rounded-3xl surface-editorial p-8 text-center space-y-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-rose-500/15 border border-rose-500/25 text-rose-300 mb-2">
            <XCircle className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-white">Payment Cancelled</h1>
            <p className="text-[13px] text-[#A6ADC5] leading-relaxed">
              Your transaction was not completed. Your existing account status and payment details remain untouched.
            </p>
          </div>

          <div className="pt-2 flex flex-col gap-2.5">
            <Link
              href="/pricing"
              className="btn-tactile w-full py-3 px-4 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#783BFF] to-[#8E4BFF] shadow-[0_8px_20px_-6px_rgba(120,59,255,0.45)] flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Try Again</span>
            </Link>

            <Link
              href="/dashboard"
              className="btn-tactile w-full py-2.5 px-4 rounded-xl text-xs font-medium text-[#A6ADC5] hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Dashboard</span>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
