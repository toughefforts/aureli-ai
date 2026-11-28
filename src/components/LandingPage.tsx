'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Headphones,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  Check,
  Activity,
  Compass,
  Volume2,
  RefreshCw,
  Copy,
  Bot,
  Aperture,
  Radar,
  Leaf,
  KeyRound,
} from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CosmicStarfield } from './CosmicStarfield';
import { PRICING_PLANS, PricingPlan } from '@/config/plans';
import { animateHeroEntrance, animateScrollStagger, animateFloatingObject } from '@/lib/animations/gsap-utils';

// High-Performance Dynamic Code Splitting for Three.js 3D Canvas with Instant Visual Placeholder
const AureliHero3D = dynamic(
  () => import('./AureliHero3D').then((m) => m.AureliHero3D),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center relative" aria-hidden="true">
        <div className="w-44 h-44 sm:w-56 sm:h-56 rounded-full bg-gradient-to-tr from-[#783BFF]/45 via-[#9250FF]/35 to-[#38BDF8]/30 blur-[1px] border border-[#C4A3FF]/30 shadow-[0_0_60px_rgba(120,59,255,0.45)] animate-pulse flex items-center justify-center">
          <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full border border-dashed border-[#C4A3FF]/40 animate-spin [animation-duration:12s]" />
        </div>
      </div>
    ),
  }
);

const CYCLING_WORDS = [
  'Builders.',
  'Developers.',
  'Creators.',
  'Founders.',
  'Visionaries.',
  'Innovators.',
];

interface AureliShowcaseScenario {
  id: string;
  tabLabel: string;
  tag: string;
  userPrompt: string;
  badge: string;
  content: string;
  systemMetrics: Array<{ label: string; value: string; status: 'active' | 'verified' | 'optimal' }>;
}

const AURELI_SHOWCASE_SCENARIOS: AureliShowcaseScenario[] = [
  {
    id: 'nexus-engine',
    tabLabel: 'NEXUS Autonomous Core',
    tag: 'Autonomous Intelligence',
    badge: 'Neural Engine for eXascale Unified Synthesis',
    userPrompt: 'What is the core philosophy and architecture of NEXUS v1.0.0 inside Aureli?',
    content: `NEXUS (v1.0.0) is Aureli's flagship autonomous co-pilot, architected to bridge human creative intent with uncompromised machine intelligence.

Key Architectural Pillars:
• Deliberative First-Principles Reasoning: Deconstructs complex user prompts, validates edge constraints, and formulates verified multi-step execution plans.
• Tool & Workspace Unification: Eliminates tool fragmentation by housing deep multi-turn chat, prompt-faithful 4K diffusion generation, and sub-second voice within one cohesive cockpit.
• High-Precision Knowledge Grounding: Integrates live verified search with an AES-256-GCM hardware-encrypted private memory vault for zero-hallucination accuracy.`,
    systemMetrics: [
      { label: 'Autonomous Reasoning Engine', value: 'Active (Sub-Second)', status: 'active' },
      { label: 'Multi-Turn Contextual Coherence', value: '100% Verified', status: 'verified' },
      { label: 'Tool Switching Overhead', value: 'Zero (Unified Stack)', status: 'optimal' },
    ],
  },
  {
    id: 'studio-4k',
    tabLabel: '4K Ultra HD Studio',
    tag: 'Prompt-Faithful Vision',
    badge: 'FLUX.1 + Sharp Lanczos3 Resampling',
    userPrompt: 'How does Aureli produce prompt-faithful 4K visual assets without hallucinated styles?',
    content: `Aureli Creative Studio prioritizes 100% exact prompt fidelity without unwanted style distortion or artificial hallucinations.

Creative Pipeline Capabilities:
• Sinc-Windowed Detail Sharpening: Utilizes a high-order Lanczos3 kernel (a=3) to reconstruct ultra-fine edges and textures, eliminating Gibbs ringing artifacts at 3840×2160 resolution.
• Flexible Production Aspect Ratios: Renders natively across widescreen (16:9), cinematic (21:9), vertical reels (9:16), photography (4:3), and classic square (1:1).
• Zero Distortion Guarantee: Faithful adherence to complex user prompts, maintaining natural lighting, authentic skin textures, and micro-details.`,
    systemMetrics: [
      { label: 'Prompt Adherence Metric', value: '99.4% Faithful', status: 'verified' },
      { label: 'Lanczos3 Detail Reconstruction', value: '3840 × 2160 UHD', status: 'optimal' },
      { label: 'Aspect Ratio Fidelity', value: 'Zero Layout Shift', status: 'active' },
    ],
  },
  {
    id: 'founder-vision',
    tabLabel: 'Founder & Mission',
    tag: 'Sachin Sharma • Founder & CEO',
    badge: 'Architectural Vision',
    userPrompt: 'Who created Aureli Platform and what mission does it fulfill for modern creators?',
    content: `Aureli was founded, designed, and architected by Sachin Sharma (Founder, CEO & Principal Systems Architect).

The Creator's Mission:
• Overcoming Tool Fragmentation: Creators and builders previously had to juggle 4-5 disconnected tools for research, coding, image creation, and speech synthesis.
• The Living Cognitive Bridge: Sachin Sharma engineered NEXUS as a living bridge between human vision and autonomous computing, allowing ideas to transition from intent to production in seconds.
• Production Excellence: Engineered on Next.js 15, high-concurrency stream processing, and hardened security for enterprise-grade dependability.`,
    systemMetrics: [
      { label: 'Founder & Principal Architect', value: 'Sachin Sharma (CEO)', status: 'verified' },
      { label: 'Ecosystem Architecture', value: 'All-in-One AI Studio', status: 'optimal' },
      { label: 'Platform Availability', value: '99.98% SLA', status: 'active' },
    ],
  },
  {
    id: 'voice-mode',
    tabLabel: 'Conversational Voice',
    tag: 'Real-Time Edge Streaming',
    badge: '<180ms Latency Pipeline',
    userPrompt: 'How does Aureli achieve natural, sub-second conversational voice interaction?',
    content: `Aureli Voice Mode delivers fluid, natural, human-grade voice interaction with zero awkward pauses.

Conversational Voice Architecture:
• Dual-Stream Audio Processing: Ingests user voice and synthesizes acoustic responses simultaneously over high-throughput WebSockets and HTTP/3 streaming.
• Acoustic Noise Cleaning: Normalizes room resonance, background noise, and breath pauses to synthesize crystal-clear, articulate vocal delivery.
• Multilingual Natural Cadence: Communicates effortlessly with natural inflections in English, pure Hindi, and conversational Hinglish.`,
    systemMetrics: [
      { label: 'End-to-End Voice Latency', value: '< 180ms Ultra-Fast', status: 'optimal' },
      { label: 'Acoustic Signal Processing', value: 'Active Real-Time', status: 'active' },
      { label: 'Multilingual Fluidity', value: 'Native Eng / Hindi / Hinglish', status: 'verified' },
    ],
  },
  {
    id: 'security-vault',
    tabLabel: 'Zero-Trust Security',
    tag: 'Hardware-Grade AES-256-GCM',
    badge: 'Hardware Vault Protection',
    userPrompt: 'How does Aureli safeguard user workspaces, API credentials, and private context?',
    content: `Aureli operates under an uncompromising Zero-Trust security posture designed for founders, enterprises, and engineers.

Security & Privacy Guarantees:
• Hardware-Grade AES-256-GCM: All personal API keys (Gemini, Groq, OpenAI, Anthropic) are encrypted at rest with hardware-derived keys and decrypted solely inside transient volatile memory.
• Zero Model Training on User Data: Your proprietary source code, queries, creative prompts, and conversation histories are never used to train public AI models.
• Complete Workspace Privacy: Isolated multi-tenant environments with secure session isolation and cryptographic token validation.`,
    systemMetrics: [
      { label: 'Data Encryption at Rest', value: 'AES-256-GCM Vault', status: 'optimal' },
      { label: 'Private Memory Isolation', value: 'Hardware Partitioned', status: 'verified' },
      { label: 'Third-Party Model Training', value: 'Strictly Prohibited', status: 'active' },
    ],
  },
];

export function LandingPage() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const [user, setUser] = useState<any>(null);
  const [heroTab, setHeroTab] = useState<'reasoning' | 'studio' | 'voice' | 'search'>('reasoning');
  const [cyclingIndex, setCyclingIndex] = useState(0);

  // Aureli AI Interactive Typewriter Showcase State
  const [activeScenarioIdx, setActiveScenarioIdx] = useState(0);
  const [displayedChars, setDisplayedChars] = useState(0);
  const [visibleMetricsCount, setVisibleMetricsCount] = useState(0);
  const [isTextStreaming, setIsTextStreaming] = useState(false);
  const [copiedInsight, setCopiedInsight] = useState(false);
  const [isAutoCycle, setIsAutoCycle] = useState(true);

  const activeScenario = AURELI_SHOWCASE_SCENARIOS[activeScenarioIdx];

  // Auto-cycle through Aureli AI showcase scenarios
  useEffect(() => {
    if (!isAutoCycle || heroTab !== 'reasoning') return;
    const cycleTimer = setTimeout(() => {
      setActiveScenarioIdx((prev) => (prev + 1) % AURELI_SHOWCASE_SCENARIOS.length);
    }, 12500);
    return () => clearTimeout(cycleTimer);
  }, [isAutoCycle, activeScenarioIdx, heroTab]);

  // Typewriter streaming animation for Aureli AI insights
  useEffect(() => {
    setDisplayedChars(0);
    setVisibleMetricsCount(0);
    setIsTextStreaming(true);

    const fullText = activeScenario.content;
    const interval = setInterval(() => {
      setDisplayedChars((prev) => {
        if (prev >= fullText.length) {
          clearInterval(interval);
          setIsTextStreaming(false);
          return fullText.length;
        }
        return Math.min(prev + 5, fullText.length);
      });
    }, 18);

    return () => clearInterval(interval);
  }, [activeScenarioIdx, activeScenario.content]);

  // Sequential system metrics reveal after typewriter completion
  useEffect(() => {
    if (!isTextStreaming && visibleMetricsCount < activeScenario.systemMetrics.length) {
      const timeout = setTimeout(() => {
        setVisibleMetricsCount((prev) => prev + 1);
      }, 200);
      return () => clearTimeout(timeout);
    }
  }, [isTextStreaming, visibleMetricsCount, activeScenario.systemMetrics.length]);

  const handleCopyInsight = () => {
    if (typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(activeScenario.content);
      setCopiedInsight(true);
      setTimeout(() => setCopiedInsight(false), 2000);
    }
  };

  const handleReplayInsight = () => {
    setDisplayedChars(0);
    setVisibleMetricsCount(0);
    setIsTextStreaming(true);
  };

  const handleNextScenario = () => {
    setActiveScenarioIdx((prev) => (prev + 1) % AURELI_SHOWCASE_SCENARIOS.length);
  };

  const handlePrevScenario = () => {
    setActiveScenarioIdx((prev) => (prev - 1 + AURELI_SHOWCASE_SCENARIOS.length) % AURELI_SHOWCASE_SCENARIOS.length);
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setCyclingIndex((prev) => (prev + 1) % CYCLING_WORDS.length);
    }, 2600);
    return () => clearInterval(interval);
  }, []);

  const heroRef = useRef<HTMLDivElement>(null);
  const floating3DRef = useRef<HTMLDivElement>(null);
  const bentoRef = useRef<HTMLDivElement>(null);
  const stepsRef = useRef<HTMLDivElement>(null);
  const pricingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated && data.user) {
          setUser(data.user);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const heroTl = animateHeroEntrance(heroRef.current);
    const bentoTrigger = animateScrollStagger(bentoRef.current, '.bento-card', 0.08);
    const stepTrigger = animateScrollStagger(stepsRef.current, '.step-card', 0.1);
    const pricingTrigger = animateScrollStagger(pricingRef.current, '.pricing-card', 0.1);
    const floatTween = animateFloatingObject(floating3DRef.current, 12, 3.8);

    return () => {
      if (heroTl) heroTl.kill();
      if (bentoTrigger) bentoTrigger.kill();
      if (stepTrigger) stepTrigger.kill();
      if (pricingTrigger) pricingTrigger.kill();
      if (floatTween) floatTween.kill();
    };
  }, []);

  const faqs = [
    {
      q: 'What makes Aureli AI and the NEXUS v1.0.0 engine unique?',
      a: 'Aureli unifies autonomous conversational reasoning, verified real-time Google search grounding, high-fidelity diffusion image synthesis (up to 4K Ultra HD), and conversational voice mode into one cohesive zero-friction platform.',
    },
    {
      q: 'How does the 4K Ultra HD Image Studio work?',
      a: 'The studio prioritizes 100% exact user prompt adherence without distorting adjectives. Combined with Sharp Lanczos3 scaling and unsharp-masking, you get crisp visuals in square, 16:9, 9:16, 4:3, or 21:9 aspect ratios without layout shifts.',
    },
    {
      q: 'Does Aureli support Bring-Your-Own-Key (BYOK)?',
      a: 'Yes. You can input your personal Gemini, OpenAI, Anthropic, or Groq API keys. Keys are encrypted at rest with hardware-grade AES-256-GCM and decrypted solely inside volatile memory during request execution.',
    },
    {
      q: 'What payment methods are supported for Pro and Enterprise plans?',
      a: 'We support all major payment methods including UPI, credit and debit cards, net banking, and international cards via secure Razorpay checkout with instant verification.',
    },
    {
      q: 'How does question decomposition prevent AI hallucinations?',
      a: 'Every prompt is analyzed for contextual references, demonstrative pronouns, and factual freshness requirements before generating a response. If real-time information is needed, verified search citations are pulled live from Google.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#090D1C] text-[#F8F7FF] flex flex-col selection:bg-[#783BFF]/40 overflow-x-hidden">
      <Navbar />

      {/* Hero Section with Cosmic Celestial Starfield & Interactive 3D Canvas */}
      <section ref={heroRef} className="relative pt-2 sm:pt-4 pb-8 sm:pb-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Cosmic Celestial Starfield Engine (Twinkling Stars, Star Dust & Nebulae) */}
        <CosmicStarfield variant="hero" showNebula={true} />

        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start lg:items-center">
            
            {/* Left Column: Elevated Value Proposition, Capabilities & CTAs */}
            <div className="lg:col-span-7 space-y-5 text-left py-2">
              {/* Elevated Responsive Headline with Dynamic Scrolling Word Cycler */}
              <h1 className="hero-headline text-3xl sm:text-5xl lg:text-6xl xl:text-[64px] font-extrabold tracking-[-0.03em] text-white leading-[1.08]">
                Intelligence, <br />
                <span className="inline-flex items-baseline flex-wrap">
                  <span className="text-white mr-2 sm:mr-3 font-extrabold">
                    Designed for
                  </span>
                  <span className="relative inline-block h-[1.18em] overflow-hidden align-baseline min-w-[190px] sm:min-w-[280px] lg:min-w-[340px]">
                    <span
                      key={cyclingIndex}
                      className="inline-block text-[#B388FF] font-extrabold animate-slideUpFade drop-shadow-[0_2px_14px_rgba(168,85,247,0.28)]"
                    >
                      {CYCLING_WORDS[cyclingIndex]}
                    </span>
                  </span>
                </span>
              </h1>

              {/* Subheadline (Human-crafted, clear & inviting) */}
              <p className="hero-subtitle max-w-xl text-sm sm:text-base text-[#A6ADC5] leading-relaxed">
                Thoughtful multi-turn reasoning, prompt-faithful 4K image creation, and natural voice interaction—unified in one calm, fast workspace.
              </p>

              {/* Restrained Capability Pills */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.035] border border-white/[0.07] text-[#D6DAE8] font-medium text-[11px]">
                  <Image src="/images/mascot/aureli-mascot.webp" alt="Reasoning" width={14} height={14} className="object-contain" />
                  <span>Deep Reasoning</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.035] border border-white/[0.07] text-[#D6DAE8] font-medium text-[11px]">
                  <Image src="/images/branding/aureli-icon.svg" alt="4K" width={13} height={13} className="object-contain" />
                  <span>4K Visual Studio</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.035] border border-white/[0.07] text-[#D6DAE8] font-medium text-[11px]">
                  <Volume2 size={12} className="text-emerald-400" />
                  <span>Natural Voice</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.035] border border-white/[0.07] text-[#D6DAE8] font-medium text-[11px]">
                  <Image src="/images/providers/gemini.svg" alt="Google" width={13} height={13} className="object-contain" />
                  <span>Live Grounding</span>
                </span>
              </div>

              {/* Primary & Secondary CTA Pair */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  href="/signup"
                  prefetch={true}
                  className="hero-cta btn-tactile px-6 py-3 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-[#783BFF] to-[#8E4BFF] hover:from-[#6E34EE] hover:to-[#823EF2] rounded-xl shadow-[0_8px_24px_-6px_rgba(120,59,255,0.45),inset_0_1px_0_rgba(255,255,255,0.2)] flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-white/90" />
                  <span>Get Started Free</span>
                  <ArrowRight className="w-4 h-4 text-white/80 group-hover:translate-x-0.5 transition-transform" />
                </Link>

                <Link
                  href="/chat"
                  prefetch={true}
                  className="hero-cta btn-tactile px-5 py-3 text-xs sm:text-sm font-medium text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.09] hover:border-white/[0.18] rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-[#C4A3FF]" />
                  <span>Open Workspace</span>
                  <ChevronRight className="w-4 h-4 text-[#838CA8]" />
                </Link>
              </div>

              {/* Calm Trust Footprint */}
              <div className="pt-2 flex flex-wrap items-center gap-6 text-xs text-[#838CA8]">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                  <span>99.98% uptime</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#9B72FF]" />
                  <span>AES-256-GCM vault</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-sky-400" />
                  <span>Sub-100ms routing</span>
                </div>
              </div>
            </div>

            {/* Right Column: Unified Spatial 3D Entity with GSAP Floating Motion */}
            <div className="lg:col-span-5 relative flex flex-col items-center justify-center px-2 sm:px-4">
              {/* Frameless Floating 3D Spatial Canvas with Cosmic Aura (Clean & Ringless) */}
              <div ref={floating3DRef} className="relative w-full aspect-square max-w-[340px] sm:max-w-[390px] lg:max-w-[430px] flex items-center justify-center p-3 sm:p-5 overflow-visible">
                {/* Ambient Luminous Spatial Glow Aura */}
                <div className="absolute inset-2 bg-gradient-to-tr from-[#783BFF]/45 via-[#9250FF]/30 to-[#38BDF8]/25 blur-[80px] rounded-full pointer-events-none animate-pulseGlow" />

                {/* Seamless Interactive 3D Canvas */}
                <div className="w-full h-full relative z-10 cursor-grab active:cursor-grabbing">
                  <AureliHero3D className="w-full h-full" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Interactive Product Overview Canvas (Hero Showcase) */}
        <div id="overview" className="max-w-5xl mx-auto mt-6 sm:mt-8 rounded-3xl p-1 bg-gradient-to-b from-white/[0.12] via-white/[0.03] to-transparent shadow-2xl">
          <div className="rounded-[22px] glass-card-elevated p-4 sm:p-6 overflow-hidden border border-white/[0.08]">
            
            {/* Top Interactive Feature Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block" />
                <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
                <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
                <span className="ml-2 text-xs font-mono text-[#77809C]">aureli-platform • NEXUS v2.0.0</span>
              </div>

              {/* Interactive Tabs Switcher */}
              <div className="flex items-center gap-1 bg-[#090D1C]/80 p-1 rounded-xl border border-white/[0.06] text-xs">
                <button
                  type="button"
                  onClick={() => setHeroTab('reasoning')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                    heroTab === 'reasoning'
                      ? 'bg-[#783BFF] text-white shadow-md'
                      : 'text-[#A6ADC5] hover:text-white'
                  }`}
                >
                  <Image src="/images/mascot/aureli-mascot.webp" alt="Reasoning" width={15} height={15} className="object-contain" />
                  <span>Reasoning</span>
                </button>

                <button
                  type="button"
                  onClick={() => setHeroTab('studio')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                    heroTab === 'studio'
                      ? 'bg-pink-600 text-white shadow-md'
                      : 'text-[#A6ADC5] hover:text-white'
                  }`}
                >
                  <Image src="/images/branding/aureli-icon.svg" alt="4K Studio" width={14} height={14} className="object-contain" />
                  <span>4K Studio</span>
                </button>

                <button
                  type="button"
                  onClick={() => setHeroTab('voice')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                    heroTab === 'voice'
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'text-[#A6ADC5] hover:text-white'
                  }`}
                >
                  <Headphones size={13} />
                  <span>Voice Mode</span>
                </button>

                <button
                  type="button"
                  onClick={() => setHeroTab('search')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                    heroTab === 'search'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'text-[#A6ADC5] hover:text-white'
                  }`}
                >
                  <Image src="/images/providers/gemini.svg" alt="Live Search" width={14} height={14} className="object-contain" />
                  <span>Live Search</span>
                </button>
              </div>
            </div>

            {/* Tab 1: Reasoning & Full Aureli AI Insights Showcase via Live Typewriter */}
            {heroTab === 'reasoning' && (
              <div className="py-4 space-y-3.5 font-sans text-sm animate-in fade-in duration-200">
                {/* Interactive Scenario Switcher Pills & Controls */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-1.5 text-xs text-[#A6ADC5]">
                      <Sparkles size={12} className="text-[#C4A3FF]" />
                      <span className="font-semibold text-white">Aureli AI Platform Intelligence</span>
                      <span className="text-[10px] text-[#77809C]">({activeScenarioIdx + 1} of {AURELI_SHOWCASE_SCENARIOS.length})</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIsAutoCycle(!isAutoCycle)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono transition-all flex items-center gap-1 cursor-pointer border ${
                          isAutoCycle
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            : 'bg-white/[0.04] text-[#77809C] border-white/10'
                        }`}
                        title="Toggle continuous auto-cycling insights"
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${isAutoCycle ? 'bg-emerald-400 animate-pulse' : 'bg-gray-500'}`} />
                        <span>{isAutoCycle ? 'Auto-Cycle' : 'Paused'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handlePrevScenario}
                        className="px-2 py-0.5 rounded-lg bg-[#12182E] hover:bg-[#18203E] text-[10px] text-[#C4CADF] border border-white/[0.06] transition-all cursor-pointer"
                        title="Previous Insight"
                      >
                        ◀
                      </button>

                      <button
                        type="button"
                        onClick={handleNextScenario}
                        className="px-2.5 py-0.5 rounded-lg bg-[#783BFF]/20 hover:bg-[#783BFF]/35 text-[10px] text-[#C4A3FF] border border-[#783BFF]/40 font-semibold transition-all cursor-pointer flex items-center gap-1"
                        title="Next Insight"
                      >
                        <span>Next</span>
                        <span>▶</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#090D1C]/80 border border-white/[0.06]">
                    {AURELI_SHOWCASE_SCENARIOS.map((scenario, sIdx) => (
                      <button
                        key={scenario.id}
                        type="button"
                        onClick={() => setActiveScenarioIdx(sIdx)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                          activeScenarioIdx === sIdx
                            ? 'bg-gradient-to-r from-[#783BFF] to-[#9333EA] text-white shadow-sm shadow-[#783BFF]/30 font-semibold'
                            : 'text-[#8E97B8] hover:text-white hover:bg-white/[0.04]'
                        }`}
                      >
                        <Sparkles size={11} className={activeScenarioIdx === sIdx ? 'text-white' : 'text-[#77809C]'} />
                        <span>{scenario.tabLabel}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* User Inquiring Box */}
                <div className="flex items-start gap-3 bg-[#12182E]/70 p-3.5 rounded-2xl border border-white/[0.05]">
                  <Image
                    src="/images/profiles/default-avatar.webp"
                    alt="User"
                    width={28}
                    height={28}
                    className="rounded-full object-cover shrink-0 border border-white/10"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <p className="text-xs text-[#A6ADC5] font-semibold">Inquiring Creator</p>
                        <span className="px-1.5 py-0.5 rounded bg-[#783BFF]/15 text-[#C4A3FF] text-[9px] font-mono">Topic {activeScenarioIdx + 1}/{AURELI_SHOWCASE_SCENARIOS.length}</span>
                      </div>
                      <span className="text-[10px] text-emerald-400 font-mono px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20">
                        {activeScenario.tag}
                      </span>
                    </div>
                    <p className="text-white text-xs mt-1 leading-relaxed">
                      {activeScenario.userPrompt}
                    </p>
                  </div>
                </div>

                {/* NEXUS AI Engine Interactive Output Card */}
                <div className="glass-card p-4 rounded-2xl border border-[#783BFF]/25 shadow-xl space-y-3">
                  {/* Header Row */}
                  <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#783BFF] to-[#38BDF8] p-[1.5px] shrink-0">
                        <div className="w-full h-full rounded-lg bg-[#090D1C] flex items-center justify-center p-0.5">
                          <Image
                            src="/images/mascot/aureli-mascot.webp"
                            alt="NEXUS"
                            width={20}
                            height={20}
                            className="object-contain"
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-bold text-white tracking-tight">NEXUS v2.0.0 (AURELI AI)</p>
                          <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[9px] font-bold border border-emerald-500/25">
                            Live Typewriter
                          </span>
                        </div>
                        <p className="text-[10px] text-[#A6ADC5]">Autonomous Multi-Turn Synthesis Engine</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleReplayInsight}
                        title="Replay Typewriter Stream"
                        className="px-2 py-1 rounded-md text-[10px] text-[#A6ADC5] hover:text-white hover:bg-white/[0.06] transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw size={10} className={isTextStreaming ? 'animate-spin text-[#C4A3FF]' : ''} />
                        <span>Replay</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyInsight}
                        title="Copy Insight"
                        className="px-2 py-1 rounded-md text-[10px] text-[#A6ADC5] hover:text-white hover:bg-white/[0.06] transition-all flex items-center gap-1 cursor-pointer"
                      >
                        {copiedInsight ? <Check size={10} className="text-emerald-400" /> : <Copy size={10} />}
                        <span>{copiedInsight ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Live Typewriter Stream Window for Aureli AI Insights */}
                  <div className="rounded-xl overflow-hidden border border-white/[0.08] bg-[#070A16] shadow-2xl">
                    {/* Top Window Bar */}
                    <div className="px-3.5 py-2.5 bg-[#0E1428] border-b border-white/[0.06] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 inline-block" />
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block" />
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
                        </div>
                        <span className="text-[11px] font-mono text-[#8E97B8] ml-2 flex items-center gap-1.5">
                          <Sparkles size={11} className="text-[#C4A3FF]" />
                          <span>{activeScenario.badge}</span>
                        </span>
                      </div>

                      <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        <span>{isTextStreaming ? 'Streaming...' : 'Complete'}</span>
                      </span>
                    </div>

                    {/* Typewriter Text Display Area with Active Typing Cursor */}
                    <div className="p-4 font-sans text-xs leading-relaxed text-[#D6DAE8] whitespace-pre-wrap min-h-[160px] max-h-[220px] overflow-y-auto">
                      {activeScenario.content.slice(0, displayedChars)}
                      {isTextStreaming && (
                        <span className="inline-block w-2 h-3.5 ml-0.5 bg-[#C4A3FF] animate-pulse align-middle" />
                      )}
                    </div>

                    {/* Integrated Platform Diagnostics & Metrics Console */}
                    <div className="border-t border-white/[0.06] bg-[#05070F] p-3 text-[10px] font-mono space-y-1.5">
                      <div className="flex items-center justify-between text-[#77809C] pb-1 border-b border-white/[0.04]">
                        <span className="flex items-center gap-1.5">
                          <Activity size={11} className="text-emerald-400" />
                          <span>Platform Verification & Diagnostics</span>
                        </span>
                        <span className="flex items-center gap-1 text-[9px] text-emerald-400 font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                          <span>Live Telemetry</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5">
                        {activeScenario.systemMetrics.slice(0, visibleMetricsCount).map((metric, mIdx) => (
                          <div
                            key={mIdx}
                            className="p-2 rounded-lg bg-[#0C1122] border border-white/[0.04] space-y-0.5 animate-in fade-in slide-in-from-bottom-1 duration-150"
                          >
                            <span className="text-[9px] text-[#77809C] block">{metric.label}</span>
                            <div className="flex items-center justify-between">
                              <span className="text-white font-semibold text-[11px]">{metric.value}</span>
                              <span className="px-1.5 py-0.2 rounded text-[8px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                                {metric.status.toUpperCase()}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {isTextStreaming && visibleMetricsCount === 0 && (
                        <div className="text-[#77809C] italic flex items-center gap-1.5 pt-1">
                          <RefreshCw size={9} className="animate-spin text-[#783BFF]" />
                          <span>Synthesizing real-time platform insight...</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: 4K Ultra HD Studio Showcase */}
            {heroTab === 'studio' && (
              <div className="py-6 space-y-4 font-sans text-sm animate-in fade-in duration-200">
                <div className="flex items-center justify-between bg-[#12182E]/80 p-3 rounded-2xl border border-white/[0.04]">
                  <div className="flex items-center gap-2">
                    <Sparkles size={14} className="text-pink-400" />
                    <span className="text-xs text-white font-mono">&quot;Futuristic Neo-Tokyo street with neon reflections, 4K&quot;</span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-pink-500/20 text-pink-300">16:9 Widescreen</span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">3840 × 2160 UHD</span>
                  </div>
                </div>

                <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-[#303858] bg-[#070A14] flex items-center justify-center">
                  <Image
                    src="/uploads/generated/img_1795461540187_4lsjt3.jpg"
                    alt="Aureli Studio 4K Output"
                    fill
                    sizes="(max-width: 1024px) 100vw, 80vw"
                    className="object-cover"
                  />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between p-2.5 rounded-xl bg-[#090D1C]/90 border border-white/10 backdrop-blur-md text-xs">
                    <span className="text-[#A6ADC5] text-[11px]">Subject: Neo-Tokyo Street • Engine: FLUX.1 + Lanczos3</span>
                    <Link
                      href="/chat"
                      prefetch={true}
                      className="px-3 py-1 rounded-lg bg-pink-600 text-white font-semibold text-[11px] hover:brightness-110"
                    >
                      Open in Studio
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Conversational Voice Mode */}
            {heroTab === 'voice' && (
              <div className="py-6 space-y-5 text-center animate-in fade-in duration-200">
                <div className="flex items-center justify-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center p-1.5 shadow-lg shadow-emerald-500/20">
                    <Image
                      src="/images/mascot/aureli-mascot.webp"
                      alt="Voice Assistant"
                      width={38}
                      height={38}
                      className="object-contain drop-shadow-[0_4px_12px_rgba(16,185,129,0.5)]"
                    />
                  </div>
                  <div className="text-left">
                    <h4 className="text-sm font-bold text-white">Sub-Second Bidirectional Audio</h4>
                    <p className="text-xs text-[#A6ADC5]">Real-time natural speech recognition with immediate voice return</p>
                  </div>
                </div>

                {/* Animated Audio Waveform */}
                <div className="flex items-center justify-center gap-1.5 h-14 max-w-md mx-auto p-3 rounded-2xl bg-[#090D1C]/90 border border-white/[0.08]">
                  {[30, 60, 90, 45, 100, 75, 40, 85, 95, 65, 30, 80, 50, 95, 70, 40, 85, 60].map((h, idx) => (
                    <div
                      key={idx}
                      className="w-1.5 rounded-full bg-gradient-to-t from-emerald-500 to-teal-300 animate-pulse"
                      style={{ height: `${h}%`, animationDelay: `${idx * 0.06}s` }}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-center gap-6 text-[11px] text-[#A6ADC5] font-mono">
                  <span>Latency: &lt;240ms</span>
                  <span>•</span>
                  <span>Opus Audio Compression</span>
                  <span>•</span>
                  <span>Hands-Free VAD</span>
                </div>
              </div>
            )}

            {/* Tab 4: Grounded Live Web Search */}
            {heroTab === 'search' && (
              <div className="py-6 space-y-4 font-sans text-sm animate-in fade-in duration-200">
                <div className="flex items-center gap-2 bg-[#12182E]/80 p-3 rounded-2xl border border-white/[0.04]">
                  <Image src="/images/providers/gemini.svg" alt="Google Search" width={16} height={16} className="object-contain shrink-0" />
                  <p className="text-xs text-white">
                    &quot;What are the latest James Webb Space Telescope discoveries regarding early galaxy formation?&quot;
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#090D1C]/90 border border-blue-500/30 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-blue-400 flex items-center gap-1.5">
                      <Image src="/images/providers/gemini.svg" alt="Live Citations" width={14} height={14} className="object-contain" />
                      Live Verified Grounding Citations
                    </span>
                    <span className="text-[10px] text-emerald-400 font-mono">Updated Real-Time</span>
                  </div>

                  <p className="text-xs text-[#D6DAE8] leading-relaxed">
                    NEXUS retrieved confirmed spectroscopic observations from JADES-GS-z14-0, verifying galaxy structures formed less than 300 million years following the Big Bang with heavy element abundance.
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-300 text-[10px] font-mono">
                      nasa.gov • Web Citation #1
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-300 text-[10px] font-mono">
                      nature.com/articles/s41586 • Citation #2
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Asymmetric Bento Grid Features */}
      <section ref={bentoRef} className="pt-8 pb-16 sm:pt-12 sm:pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full relative">
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#783BFF]/10 border border-[#783BFF]/25 text-[11px] font-mono text-[#C4A3FF]">
            <Sparkles size={12} className="text-[#38BDF8]" />
            <span>AURELI INTELLIGENCE SUITE</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
            Built for Modern Workflows &amp; Deep Creation
          </h2>
          <p className="text-sm sm:text-base text-[#A6ADC5] max-w-2xl mx-auto">
            An asymmetric suite of intelligence tools designed to operate in total harmony.
          </p>
        </div>

        {/* 12-Column Responsive Bento Architecture */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Card 1: NEXUS Autonomous Agent Core (Spans 7 cols on LG) */}
          <div className="bento-card card-fill-hover lg:col-span-7 rounded-3xl bg-[#0B1024] border border-[#232B4E] p-6 sm:p-8 shadow-2xl flex flex-col justify-between relative overflow-hidden group">
            {/* Ambient Background Glow */}
            <div className="absolute -top-24 -left-24 w-72 h-72 bg-[#783BFF]/20 rounded-full blur-[80px] pointer-events-none group-hover:bg-[#783BFF]/30 transition-all duration-500" />
            
            <div className="space-y-4 relative z-10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#783BFF]/25 to-[#38BDF8]/15 border border-[#783BFF]/40 flex items-center justify-center shadow-lg shadow-[#783BFF]/20 group-hover:scale-105 transition-transform duration-300 shrink-0">
                    <Bot className="w-5 h-5 text-[#C4A3FF]" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-[#9B72FF] font-bold tracking-wider uppercase block">
                      CORE INTELLIGENCE
                    </span>
                    <span className="text-xs font-semibold text-white">NEXUS Autonomous Agent</span>
                  </div>
                </div>

                <span className="px-3 py-1 rounded-full bg-[#783BFF]/15 border border-[#783BFF]/25 text-[#C4A3FF] text-[10px] font-mono font-semibold tracking-wider">
                  AUTONOMOUS AGENT
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="text-xl sm:text-2xl font-bold text-white group-hover:text-[#C4A3FF] transition-colors">
                  NEXUS v2.0.0 Core Reasoning Pipeline
                </h3>
                <p className="text-xs sm:text-sm text-[#A6ADC5] leading-relaxed max-w-xl">
                  Deconstructs multi-turn conversational intent, resolves pronoun antecedents, and plans complex code reviews without hallucinatory filler.
                </p>
              </div>

              {/* Dynamic Telemetry Matrix */}
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="px-2.5 py-1 rounded-lg bg-[#141A38] border border-white/5 text-[11px] font-mono text-[#D6DAE8] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#783BFF] animate-pulse" />
                  Intent Analysis: <strong className="text-white font-semibold">99.4% Precision</strong>
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#141A38] border border-white/5 text-[11px] font-mono text-[#D6DAE8] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
                  Pronoun Disambiguation: <strong className="text-white font-semibold">Active</strong>
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#141A38] border border-white/5 text-[11px] font-mono text-[#D6DAE8] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Hallucination Filter: <strong className="text-emerald-400 font-semibold">Zero-Tolerance</strong>
                </span>
              </div>
            </div>

            {/* Custom High-Definition PNG Artwork Frame */}
            <div className="mt-6 relative w-full aspect-[16/9] rounded-2xl overflow-hidden border border-white/10 group-hover:border-[#783BFF]/50 transition-all duration-500 shadow-xl bg-[#060813]">
              <Image
                src="/images/bento/nexus-autonomous-agent.png"
                alt="NEXUS Autonomous Agent 3D Core"
                fill
                sizes="(max-width: 768px) 100vw, 60vw"
                className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080C1B] via-transparent to-transparent opacity-80" />
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] font-mono">
                <span className="text-white font-medium flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#38BDF8] animate-ping" />
                  Holographic Neural Lattice
                </span>
                <span className="text-[#C4A3FF] bg-[#090D1C]/80 px-2.5 py-0.5 rounded-md border border-white/10">
                  O(1) Memory
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: 4K Ultra HD Diffusion Studio (Spans 5 cols on LG) */}
          <div className="bento-card card-fill-hover lg:col-span-5 rounded-3xl bg-[#0B1024] border border-[#232B4E] p-6 sm:p-8 shadow-2xl flex flex-col justify-between relative overflow-hidden group">
            {/* Ambient Background Glow */}
            <div className="absolute -top-24 -right-24 w-72 h-72 bg-pink-500/20 rounded-full blur-[80px] pointer-events-none group-hover:bg-pink-500/30 transition-all duration-500" />

            <div className="space-y-4 relative z-10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-pink-500/25 to-purple-500/15 border border-pink-500/40 flex items-center justify-center shadow-lg shadow-pink-500/20 group-hover:scale-105 transition-transform duration-300 shrink-0">
                    <Aperture className="w-5 h-5 text-pink-300" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-pink-400 font-bold tracking-wider uppercase block">
                      VISUAL SYNTHESIS
                    </span>
                    <span className="text-xs font-semibold text-white">4K Diffusion Studio</span>
                  </div>
                </div>

                <span className="px-3 py-1 rounded-full bg-pink-500/15 border border-pink-500/25 text-pink-300 text-[10px] font-mono font-semibold tracking-wider">
                  4K RESOLUTION
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="text-xl sm:text-2xl font-bold text-white group-hover:text-pink-300 transition-colors">
                  Multi-Tier Diffusion Studio
                </h3>
                <p className="text-xs sm:text-sm text-[#A6ADC5] leading-relaxed">
                  Generate stunning visuals across 5 aspect ratios with genuine Lanczos3 upscaling and unsharp masking.
                </p>
              </div>

              {/* Resolution tags */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['1:1 Square', '16:9 Cinematic', '9:16 Vertical', '21:9 Ultrawide', 'Lanczos3 4K'].map((res, i) => (
                  <span key={i} className="px-2 py-0.5 rounded-md bg-[#141A38] border border-white/5 text-[10px] font-mono text-[#D6DAE8]">
                    {res}
                  </span>
                ))}
              </div>
            </div>

            {/* Custom High-Definition PNG Artwork Frame */}
            <div className="mt-6 relative w-full aspect-[4/3] rounded-2xl overflow-hidden border border-white/10 group-hover:border-pink-500/50 transition-all duration-500 shadow-xl bg-[#060813]">
              <Image
                src="/images/bento/4k-diffusion-studio.png"
                alt="4K Studio Diffusion Canvas"
                fill
                sizes="(max-width: 768px) 100vw, 40vw"
                className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080C1B] via-transparent to-transparent opacity-80" />
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] font-mono">
                <span className="text-white font-medium">Ray-Traced Optical Prism</span>
                <span className="text-pink-300 bg-[#090D1C]/80 px-2.5 py-0.5 rounded-md border border-white/10">
                  Lanczos3 3840×2160
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Google Grounding (Spans 4 cols on LG) */}
          <div className="bento-card card-fill-hover lg:col-span-4 rounded-3xl bg-[#0B1024] border border-[#232B4E] p-6 sm:p-7 shadow-2xl flex flex-col justify-between relative overflow-hidden group">
            {/* Ambient Background Glow */}
            <div className="absolute -top-20 -left-20 w-60 h-60 bg-blue-500/20 rounded-full blur-[70px] pointer-events-none group-hover:bg-blue-500/30 transition-all duration-500" />

            <div className="space-y-4 relative z-10">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-500/25 to-cyan-500/15 border border-blue-500/40 flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform duration-300 shrink-0">
                    <Radar className="w-5 h-5 text-sky-300" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-sky-400 font-bold tracking-wider uppercase block">
                      WEB INDEXING
                    </span>
                    <span className="text-xs font-semibold text-white">Google Grounding</span>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/25 text-blue-300 text-[10px] font-mono font-semibold tracking-wider shrink-0">
                  LIVE CITATIONS
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-lg sm:text-xl font-bold text-white group-hover:text-blue-300 transition-colors">
                  Grounded Web Search
                </h3>
                <p className="text-xs text-[#A6ADC5] leading-relaxed">
                  Real-time Google search integration verifying facts with clickable citations, eliminating out-of-date responses.
                </p>
              </div>
            </div>

            {/* Custom High-Definition PNG Artwork Frame */}
            <div className="mt-5 relative w-full aspect-[16/10] rounded-2xl overflow-hidden border border-white/10 group-hover:border-blue-500/50 transition-all duration-500 shadow-xl bg-[#060813]">
              <Image
                src="/images/bento/google-grounding-web.png"
                alt="Google Grounding Holographic Globe"
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080C1B] via-transparent to-transparent opacity-80" />
              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[10px] font-mono">
                <span className="text-white font-medium truncate">Global Radar Index</span>
                <span className="text-blue-300 bg-[#090D1C]/80 px-2 py-0.5 rounded border border-white/10 shrink-0">
                  Verified
                </span>
              </div>
            </div>
          </div>

          {/* Card 4: Conversational Voice Mode (Spans 4 cols on LG) */}
          <div className="bento-card card-fill-hover lg:col-span-4 rounded-3xl bg-[#0B1024] border border-[#232B4E] p-6 sm:p-7 shadow-2xl flex flex-col justify-between relative overflow-hidden group">
            {/* Ambient Background Glow */}
            <div className="absolute -top-20 -right-20 w-60 h-60 bg-emerald-500/20 rounded-full blur-[70px] pointer-events-none group-hover:bg-emerald-500/30 transition-all duration-500" />

            <div className="space-y-4 relative z-10">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-500/25 to-teal-500/15 border border-emerald-500/40 flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform duration-300 shrink-0">
                    <Leaf className="w-5 h-5 text-emerald-300" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-emerald-400 font-bold tracking-wider uppercase block">
                      NATURAL CADENCE
                    </span>
                    <span className="text-xs font-semibold text-white">Voice Assistant</span>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 text-[10px] font-mono font-semibold tracking-wider shrink-0">
                  SUB-SECOND AUDIO
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-lg sm:text-xl font-bold text-white group-hover:text-emerald-300 transition-colors">
                  Real-Time Conversational Voice
                </h3>
                <p className="text-xs text-[#A6ADC5] leading-relaxed">
                  Hands-free conversational speech recognition and low-latency audio synthesis. Talk to NEXUS just like speaking to a senior peer.
                </p>
              </div>
            </div>

            {/* Custom High-Definition PNG Artwork Frame */}
            <div className="mt-5 relative w-full aspect-[16/10] rounded-2xl overflow-hidden border border-white/10 group-hover:border-emerald-500/50 transition-all duration-500 shadow-xl bg-[#060813]">
              <Image
                src="/images/bento/conversational-voice-assistant.png"
                alt="Voice Assistant Sonic Waveform"
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080C1B] via-transparent to-transparent opacity-80" />
              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[10px] font-mono">
                <span className="text-emerald-300 font-medium flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  &lt;180ms Latency
                </span>
                <span className="text-white bg-[#090D1C]/80 px-2 py-0.5 rounded border border-white/10">
                  Active
                </span>
              </div>
            </div>
          </div>

          {/* Card 5: Encrypted BYOK Vault (Spans 4 cols on LG) */}
          <div className="bento-card card-fill-hover lg:col-span-4 rounded-3xl bg-[#0B1024] border border-[#232B4E] p-6 sm:p-7 shadow-2xl flex flex-col justify-between relative overflow-hidden group">
            {/* Ambient Background Glow */}
            <div className="absolute -top-20 -left-20 w-60 h-60 bg-amber-500/20 rounded-full blur-[70px] pointer-events-none group-hover:bg-amber-500/30 transition-all duration-500" />

            <div className="space-y-4 relative z-10">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-500/25 to-orange-500/15 border border-amber-500/40 flex items-center justify-center shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform duration-300 shrink-0">
                    <KeyRound className="w-5 h-5 text-amber-300" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-amber-400 font-bold tracking-wider uppercase block">
                      KEY ISOLATION
                    </span>
                    <span className="text-xs font-semibold text-white">Hardware Vault</span>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/25 text-amber-300 text-[10px] font-mono font-semibold tracking-wider shrink-0">
                  ZERO-TRUST
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-lg sm:text-xl font-bold text-white group-hover:text-amber-300 transition-colors">
                  AES-256-GCM Vault
                </h3>
                <p className="text-xs text-[#A6ADC5] leading-relaxed">
                  Bring your own keys with total isolation. Stored with authenticated encryption and never logged.
                </p>
              </div>
            </div>

            {/* Custom High-Definition PNG Artwork Frame */}
            <div className="mt-5 relative w-full aspect-[16/10] rounded-2xl overflow-hidden border border-white/10 group-hover:border-amber-500/50 transition-all duration-500 shadow-xl bg-[#060813]">
              <Image
                src="/images/bento/hardware-isolation-vault.png"
                alt="Hardware Isolation Security Vault"
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080C1B] via-transparent to-transparent opacity-80" />
              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[10px] font-mono">
                <span className="text-amber-300 font-medium">Hardware Isolation</span>
                <span className="text-emerald-400 bg-[#090D1C]/80 px-2 py-0.5 rounded border border-white/10">
                  Shielded
                </span>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Pricing Section */}
      <section ref={pricingRef} className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full border-t border-white/[0.05]">
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-[#783BFF]">Pricing & Access</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Transparent, Predictable Plans
          </h2>
          <p className="text-sm text-[#A6ADC5]">
            Start free with full core intelligence, or upgrade to Pro or Enterprise for unlimited queries and high-resolution generation.
          </p>

          {/* Billing Switch */}
          <div className="inline-flex items-center gap-2 p-1 rounded-full glass-card text-xs border border-white/10">
            <button
              onClick={() => setBillingCycle('monthly')}
              className={`px-4 py-1.5 rounded-full font-semibold transition-all cursor-pointer ${
                billingCycle === 'monthly' ? 'bg-[#783BFF] text-white shadow-md' : 'text-[#A6ADC5] hover:text-white'
              }`}
            >
              Monthly Billing
            </button>
            <button
              onClick={() => setBillingCycle('yearly')}
              className={`px-4 py-1.5 rounded-full font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                billingCycle === 'yearly' ? 'bg-[#783BFF] text-white shadow-md' : 'text-[#A6ADC5] hover:text-white'
              }`}
            >
              <span>Annual Billing</span>
              <span className="px-1.5 py-0.2 rounded-full bg-emerald-400/20 text-emerald-300 text-[10px]">Save 20%</span>
            </button>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {Object.values(PRICING_PLANS).map((plan: PricingPlan) => {
            const isPopular = plan.isPopular;
            const price = billingCycle === 'yearly' ? plan.prices.yearly.inr : plan.prices.monthly.inr;

            return (
              <div
                key={plan.id}
                className={`pricing-card rounded-3xl p-7 flex flex-col justify-between transition-all relative ${
                  isPopular
                    ? 'bg-gradient-to-b from-[#1C2548] to-[#10162B] border-2 border-[#783BFF] shadow-2xl shadow-[#783BFF]/20'
                    : 'bg-[#10162B] border border-[#303858] hover:border-white/20'
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-[#783BFF] to-[#9250FF] text-white text-[10px] font-bold tracking-wider uppercase shadow-md">
                    Most Popular
                  </div>
                )}

                <div className="space-y-5">
                  <div>
                    <h3 className="text-xl font-bold text-white">{plan.name}</h3>
                    <p className="text-xs text-[#A6ADC5] mt-1">{plan.tagline}</p>
                  </div>

                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold text-white">₹{price}</span>
                    <span className="text-xs text-[#77809C]">/{billingCycle === 'yearly' ? 'year' : 'month'}</span>
                  </div>

                  <div className="space-y-2.5 pt-4 border-t border-white/[0.08]">
                    {plan.features.map((feat, idx) => (
                      <div key={idx} className="flex items-center gap-2.5 text-xs text-[#D6DAE8]">
                        <CheckCircle2 className={`w-4 h-4 shrink-0 ${feat.included ? 'text-[#783BFF]' : 'text-white/20'}`} />
                        <span className={feat.included ? '' : 'text-[#77809C] line-through'}>{feat.text}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-8">
                  <Link
                    href={user ? `/pricing?plan=${plan.id}&billing=${billingCycle}` : `/signup?plan=${plan.id}&billing=${billingCycle}`}
                    prefetch={true}
                    className={`w-full py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      isPopular
                        ? 'bg-gradient-to-r from-[#783BFF] to-[#9250FF] hover:brightness-110 text-white shadow-glowPurple'
                        : 'bg-[#171E37] hover:bg-[#1C2544] border border-[#303858] text-white'
                    }`}
                  >
                    <span>{plan.id === 'FREE' ? 'Get Started' : 'Upgrade to ' + plan.name}</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* FAQ Accordion Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full border-t border-white/[0.05]">
        <div className="text-center mb-12 space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#783BFF]">Frequently Asked Questions</span>
          <h2 className="text-3xl font-extrabold text-white tracking-tight">Everything You Need to Know</h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = activeFaq === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl bg-[#10162B] border border-[#303858] overflow-hidden transition-all"
              >
                <button
                  type="button"
                  onClick={() => setActiveFaq(isOpen ? null : idx)}
                  className="w-full p-5 text-left flex items-center justify-between text-sm font-bold text-white hover:text-[#C4A3FF] transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    size={16}
                    className={`text-[#77809C] transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#783BFF]' : ''}`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-xs text-[#A6ADC5] leading-relaxed border-t border-[#303858]/40 pt-3 animate-in fade-in">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <Footer />
    </div>
  );
}
