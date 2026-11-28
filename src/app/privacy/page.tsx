'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#090D1C] text-[#F8F7FF] flex flex-col selection:bg-[#783BFF]/40">
      <Navbar />

      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-[#9BA3BE] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Overview</span>
        </Link>

        <div className="space-y-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#C4A3FF]">Privacy &amp; Trust</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-white">Privacy Policy</h1>
          <p className="text-xs text-[#838CA8]">Last updated: November 2026 · Zero-Training Guarantee</p>
        </div>

        <div className="rounded-3xl surface-editorial p-6 sm:p-10 space-y-7 text-[13.5px] text-[#D6DAE8] leading-[1.75]">
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-white uppercase tracking-wide">1. Zero Model Training Policy</h2>
            <p>
              Your privacy is fundamental to our architecture. We strictly enforce a Zero-Training Guarantee: your prompts,
              uploaded documents, source code, and generated responses are never used to train, retrain, or fine-tune public foundation AI models.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-white uppercase tracking-wide">2. Data Isolation & IDOR Protection</h2>
            <p>
              All user records, conversations, and uploaded assets are strictly partitioned using cryptographic session authentication
              and multi-tenant isolation barriers, preventing unauthorized access or indirect object reference (IDOR) vulnerabilities.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-white uppercase tracking-wide">3. Encryption of API Keys</h2>
            <p>
              Personal API keys supplied for Gemini, Claude, OpenAI, or Groq are encrypted using AES-256-GCM. We never log or inspect
              your plaintext keys, and keys are decrypted strictly in memory at the moment of request dispatch.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-white uppercase tracking-wide">4. Data Export & Deletion Rights</h2>
            <p>
              In compliance with global data protection standards (GDPR, CCPA), you may download a full export of your data
              at any time or request permanent deletion of your account and associated records directly within Settings.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
