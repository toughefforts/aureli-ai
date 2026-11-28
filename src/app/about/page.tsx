'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Sparkles,
  ArrowRight,
  Shield,
  Cpu,
  Lock,
  Globe,
  Activity,
  Compass,
  Quote,
  Aperture,
  Radar,
  Leaf,
  KeyRound,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { CosmicStarfield } from '@/components/CosmicStarfield';

export default function AboutPage() {
  const studioPillars = [
    {
      title: 'Unified Multi-Model Core',
      desc: 'Switch fluidly across frontier models without losing session context or workflow momentum.',
      icon: Cpu,
      color: 'text-[#C4A3FF]',
      bg: 'bg-[#783BFF]/15 border-[#783BFF]/25',
    },
    {
      title: '4K Diffusion Studio',
      desc: 'Prompt-faithful visual synthesis with genuine Lanczos3 upscaling across 5 aspect ratios.',
      icon: Aperture,
      color: 'text-pink-300',
      bg: 'bg-pink-500/15 border-pink-500/25',
    },
    {
      title: 'Live Grounded Search',
      desc: 'Real-time Google Search verification with clickable citations so answers stay current.',
      icon: Radar,
      color: 'text-sky-300',
      bg: 'bg-blue-500/15 border-blue-500/25',
    },
    {
      title: 'Natural Voice Mode',
      desc: 'Sub-second conversational audio with clean acoustic pacing in English, Hindi, and Hinglish.',
      icon: Leaf,
      color: 'text-emerald-300',
      bg: 'bg-emerald-500/15 border-emerald-500/25',
    },
  ];

  const chapters = [
    {
      year: '2024',
      label: 'Chapter I · Genesis',
      title: 'Solving Tool Fragmentation',
      desc: 'Built the first low-latency orchestration layer to replace juggling ten disconnected AI tabs with one cohesive workspace.',
    },
    {
      year: '2025',
      label: 'Chapter II · Craft',
      title: '4K Vision & Grounded Truth',
      desc: 'Engineered prompt-faithful Lanczos3 image generation and live web citation pipelines to eliminate hallucinations.',
    },
    {
      year: '2026',
      label: 'Chapter III · NEXUS',
      title: 'One Calm Intelligent OS',
      desc: 'Unified multi-turn reasoning, natural voice interaction, and hardware-isolated AES-256-GCM key storage.',
    },
  ];

  const commitments = [
    {
      title: 'Zero Model Training',
      desc: 'Your prompts, code, and documents are never used to train public models.',
      icon: Lock,
    },
    {
      title: 'AES-256-GCM Vault',
      desc: 'Personal API keys are encrypted at rest and decrypted only in transient memory.',
      icon: KeyRound,
    },
    {
      title: 'Verified Citations',
      desc: 'Live web grounding backs factual claims with transparent sources.',
      icon: Globe,
    },
    {
      title: 'Sub-100ms Routing',
      desc: 'Engineered for responsive, dependable daily execution at scale.',
      icon: Activity,
    },
  ];

  return (
    <div className="min-h-screen bg-[#090D1C] relative text-[#F8F7FF] flex flex-col selection:bg-[#783BFF]/40 overflow-x-hidden">
      <CosmicStarfield variant="subtle" showNebula={true} />
      <Navbar />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 w-full space-y-20">
        
        {/* 1. Centered Editorial Header */}
        <section className="text-center max-w-3xl mx-auto space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs text-[#C4A3FF]">
            <Sparkles className="w-3.5 h-3.5 text-[#9B72FF]" />
            <span>About Aureli</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-[-0.03em] leading-[1.08]">
            Thoughtful intelligence,{' '}
            <span className="bg-gradient-to-r from-[#FFFFFF] via-[#E2D4FF] to-[#A855F7] bg-clip-text text-transparent">
              crafted for creators
            </span>
          </h1>

          <p className="text-sm sm:text-base text-[#A6ADC5] leading-relaxed max-w-2xl mx-auto">
            Aureli AI brings deep reasoning, live web research, 4K visual creation, and natural voice together in one calm, dependable workspace.
          </p>
        </section>

        {/* 2. Signature Founder & Studio Showcase */}
        <section className="rounded-3xl surface-editorial p-6 sm:p-10 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-80 h-80 bg-[#783BFF]/12 rounded-full blur-[100px] pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center relative z-10">
            {/* Left: Studio Portrait Card (4 cols) */}
            <div className="lg:col-span-4">
              <div className="relative aspect-[4/5] w-full max-w-[320px] mx-auto rounded-2xl overflow-hidden border border-white/[0.12] bg-[#0E1325] shadow-2xl">
                <Image
                  src="/images/founder/sachin-sharma.jpg"
                  alt="Sachin Sharma — Founder & CEO of Aureli AI"
                  fill
                  sizes="(max-width: 1024px) 320px, 360px"
                  className="object-cover object-top"
                  priority
                />
                {/* Soft bottom vignette so caption integrates smoothly into dark UI */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#090D1C] via-[#090D1C]/20 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-5 space-y-1">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#783BFF]/25 border border-[#783BFF]/40 text-[10px] font-medium text-[#E2D4FF] backdrop-blur-md">
                    Founder &amp; Architect
                  </span>
                  <h2 className="text-xl font-bold tracking-[-0.015em] text-white">
                    Sachin Sharma
                  </h2>
                  <p className="text-xs text-[#C4CBE0]">
                    CEO &amp; Principal Systems Architect
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Founder Note & Studio Architecture (8 cols) */}
            <div className="lg:col-span-8 space-y-7">
              <div className="space-y-3">
                <Quote className="w-7 h-7 text-[#9B72FF]/60" />
                <blockquote className="text-lg sm:text-2xl font-semibold text-white leading-relaxed tracking-[-0.015em]">
                  &ldquo;I created Aureli AI so builders and creators never have to trade speed for clarity or privacy—everything you need to think, design, and ship lives in one place.&rdquo;
                </blockquote>
                <p className="text-xs sm:text-sm text-[#9BA3BE] leading-relaxed">
                  Architected from the ground up on Next.js 15, hardware-isolated key encryption, and multi-model orchestration to feel fast, quiet, and dependable.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { ...studioPillars[0], img: '/images/cards/about-multimodel.png' },
                  { ...studioPillars[1], img: '/images/cards/dash-studio.png' },
                  { ...studioPillars[2], img: '/images/cards/contact-global.png' },
                  { ...studioPillars[3], img: '/images/bento/conversational-voice-assistant.png' },
                ].map((pillar) => (
                  <div
                    key={pillar.title}
                    className="card-fill-hover p-4 rounded-2xl bg-white/[0.025] border border-white/[0.06] space-y-2.5 group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-white/10 shrink-0">
                        <Image src={pillar.img} alt={pillar.title} fill className="object-cover group-hover:scale-110 transition-transform duration-300" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-semibold text-white">{pillar.title}</h3>
                    </div>
                    <p className="card-reveal-content text-xs text-[#9BA3BE] leading-relaxed">{pillar.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Three-Chapter Evolution */}
        <section className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-white/[0.06]">
            <div>
              <span className="text-xs font-semibold text-[#C4A3FF] uppercase tracking-wider">Evolution</span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-white mt-1">
                From First Prototype to NEXUS
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#9BA3BE] max-w-md">
              Built step by step with a focus on real-world reliability and human-centered craft.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {chapters.map((ch) => (
              <div key={ch.year} className="card-tactile p-6 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#C4A3FF]">{ch.label}</span>
                  <span className="text-lg font-extrabold tabular-nums text-white/90">{ch.year}</span>
                </div>
                <h3 className="text-base font-semibold text-white">{ch.title}</h3>
                <p className="text-xs sm:text-[13px] text-[#9BA3BE] leading-relaxed">{ch.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Core Engineering Standards */}
        <section className="space-y-8">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-white">
              Built on Trust &amp; Privacy
            </h2>
            <p className="text-xs sm:text-sm text-[#9BA3BE]">
              Security and data ownership are foundational to every layer of Aureli.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { ...commitments[0], img: '/images/cards/about-privacy.png' },
              { ...commitments[1], img: '/images/cards/dash-vault.png' },
              { ...commitments[2], img: '/images/cards/contact-global.png' },
              { ...commitments[3], img: '/images/cards/contact-speed.png' },
            ].map((item) => (
              <div key={item.title} className="card-fill-hover card-tactile p-5 rounded-2xl space-y-3 group">
                <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-white/10">
                  <Image src={item.img} alt={item.title} fill className="object-cover group-hover:scale-110 transition-transform duration-300" />
                </div>
                <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                <p className="card-reveal-content text-xs text-[#9BA3BE] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Warm Closing CTA */}
        <section className="rounded-3xl surface-editorial p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-white">
              Ready to step into a calmer workspace?
            </h2>
            <p className="text-xs sm:text-sm text-[#9BA3BE]">
              Start free with full core intelligence or explore our transparent plans.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <Link
              href="/chat"
              className="btn-tactile px-5 py-3 rounded-xl text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-[#783BFF] to-[#8E4BFF] shadow-[0_8px_24px_-6px_rgba(120,59,255,0.45)] flex items-center gap-2"
            >
              <Compass className="w-4 h-4" />
              <span>Open Workspace</span>
            </Link>
            <Link
              href="/pricing"
              className="btn-tactile px-5 py-3 rounded-xl text-xs sm:text-sm font-medium text-white bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.09] flex items-center gap-1.5"
            >
              <span>View Plans</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
