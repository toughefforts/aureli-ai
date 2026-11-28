'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  MessageSquare,
  Crown,
  Settings,
  CreditCard,
  Image as ImageIcon,
  Headphones,
  Search,
  ArrowRight,
  TrendingUp,
  Clock,
  Layers,
  ChevronRight,
  ShieldCheck,
  Zap,
  FolderOpen,
  Calendar,
  ExternalLink,
  Plus,
  Compass,
  Wand2,
  Copy,
  Check,
  Maximize2,
  X,
  Sliders,
  Filter,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { CosmicStarfield } from '@/components/CosmicStarfield';
import { ImageGenerationModal } from '@/components/ImageGenerationModal';
import { GeneratedImageData } from '@/components/GeneratedImageCard';
import { gsap, isReducedMotion } from '@/lib/animations/gsap-utils';

interface DashboardData {
  user: {
    id: string;
    name: string;
    email: string;
    avatar: string;
    role: string;
    createdAt: string;
    subscription: {
      plan: string;
      status: string;
      currentPeriodEnd?: string | null;
    };
    stats: {
      conversationsCount: number;
      imagesCount: number;
      filesCount: number;
      savedCount: number;
    };
    recentConversations: Array<{
      id: string;
      title: string;
      model: string;
      updatedAt: string;
    }>;
    recentImages: Array<{
      id: string;
      imageUrl: string;
      prompt: string;
      model?: string;
      createdAt: string;
    }>;
  };
}

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'chats' | 'images'>('all');
  
  // Quick Studio Modal State
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [studioInitialPrompt, setStudioInitialPrompt] = useState('');
  const [quickPromptInput, setQuickPromptInput] = useState('');

  // Selected Image for Preview Modal
  const [selectedPreviewImage, setSelectedPreviewImage] = useState<{
    id: string;
    imageUrl: string;
    prompt: string;
  } | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const metricsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) {
          router.push('/login');
          return null;
        }
        return res.json();
      })
      .then((resData) => {
        if (resData?.authenticated && resData.user) {
          setData(resData);
        }
      })
      .catch(() => {
        router.push('/login');
      })
      .finally(() => setLoading(false));
  }, [router]);

  useEffect(() => {
    if (!loading && data && metricsRef.current && !isReducedMotion()) {
      const cards = metricsRef.current.querySelectorAll('.dashboard-metric-card');
      if (cards.length > 0) {
        gsap.fromTo(
          cards,
          { opacity: 0, y: 25, scale: 0.97 },
          { opacity: 1, y: 0, scale: 1, stagger: 0.08, duration: 0.5, ease: 'power2.out' }
        );
      }
    }
  }, [loading, data]);

  const handleLaunchStudioWithPrompt = (promptText?: string) => {
    const targetPrompt = promptText || quickPromptInput;
    setStudioInitialPrompt(targetPrompt);
    setIsStudioOpen(true);
    setQuickPromptInput('');
  };

  const handleCopyPrompt = (prompt: string) => {
    navigator.clipboard.writeText(prompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090D1C] flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-full border-2 border-[#783BFF] border-t-transparent animate-spin" />
            <p className="text-xs text-[#A6ADC5]">Loading workspace dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  const user = data?.user;
  if (!user) return null;

  const plan = user.subscription?.plan || 'FREE';
  const isProOrEnterprise = plan === 'PRO' || plan === 'ENTERPRISE';

  // Quotas calculations
  const maxImages = isProOrEnterprise ? 150 : 5;
  const usedImages = user.stats.imagesCount || 0;
  const imageQuotaPercent = Math.min(100, Math.round((usedImages / maxImages) * 100));

  const maxChats = isProOrEnterprise ? 1000 : 50;
  const usedChats = user.stats.conversationsCount || 0;
  const chatQuotaPercent = Math.min(100, Math.round((usedChats / maxChats) * 100));

  // Greeting by hour
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="min-h-screen bg-[#090D1C] relative text-[#F8F7FF] flex flex-col selection:bg-[#783BFF]/40 overflow-x-hidden">
      {/* Cosmic Spatial Starfield Background */}
      <CosmicStarfield variant="subtle" showNebula={true} />
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
        
        {/* Workspace Breadcrumb & Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-white/[0.06]">
          <div className="flex items-center gap-2 text-xs text-[#838CA8]">
            <Link href="/" className="hover:text-white transition-colors">Aureli</Link>
            <span className="text-white/20">/</span>
            <span className="text-white font-medium">Workspace</span>
            <span className="text-white/20">/</span>
            <span className="text-[#C4A3FF]">{user.name}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/[0.08] border border-emerald-500/20 text-[11px] text-emerald-300 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              NEXUS Active
            </span>
            <span className="px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-[11px] font-medium text-[#A6ADC5]">
              {plan} Tier
            </span>
          </div>
        </div>

        {/* Top Welcome Banner */}
        <div className="relative rounded-3xl surface-editorial p-6 sm:p-8 overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-[#783BFF]/15 via-[#A855F7]/5 to-transparent blur-3xl pointer-events-none" />

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16 rounded-2xl overflow-hidden border border-white/[0.12] bg-[#12182E] shadow-md shrink-0">
                <Image
                  src={user.avatar || '/images/profiles/default-avatar.webp'}
                  alt={user.name}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-white">
                    {greeting}, {user.name}
                  </h1>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase border ${
                    isProOrEnterprise
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      : 'bg-[#783BFF]/15 text-[#C4A3FF] border-[#783BFF]/25'
                  }`}>
                    {plan}
                  </span>
                </div>
                <p className="text-xs text-[#9BA3BE]">
                  {user.email} · Member since {new Date(user.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
                </p>
              </div>
            </div>

            {/* Quick Action CTAs */}
            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
              <Link
                href="/chat"
                prefetch={true}
                className="btn-tactile flex-1 md:flex-none px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#783BFF] to-[#8E4BFF] hover:from-[#6E34EE] hover:to-[#823EF2] shadow-[0_8px_20px_-6px_rgba(120,59,255,0.45),inset_0_1px_0_rgba(255,255,255,0.2)] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>New AI Chat</span>
              </Link>

              <button
                type="button"
                onClick={() => handleLaunchStudioWithPrompt()}
                className="btn-tactile flex-1 md:flex-none px-4 py-2.5 rounded-xl text-xs font-medium text-white bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.1] flex items-center justify-center gap-2 cursor-pointer"
              >
                <ImageIcon className="w-4 h-4 text-pink-300" />
                <span>Image Studio</span>
              </button>

              {!isProOrEnterprise ? (
                <Link
                  href="/pricing"
                  prefetch={true}
                  className="btn-tactile flex-1 md:flex-none px-4 py-2.5 rounded-xl text-xs font-medium text-amber-200 bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/25 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Crown className="w-4 h-4 text-amber-300" />
                  <span>Upgrade</span>
                </Link>
              ) : (
                <Link
                  href="/settings"
                  prefetch={true}
                  className="btn-tactile flex-1 md:flex-none px-4 py-2.5 rounded-xl text-xs font-medium text-[#D6DAE8] bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-[#C4A3FF]" />
                  <span>Settings</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Quick Studio Prompt Launcher Bar */}
        <div className="rounded-2xl surface-editorial p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex items-center gap-2 text-[#C4A3FF] shrink-0 pl-1">
            <Wand2 size={17} />
            <span className="text-xs font-semibold text-white">4K Studio</span>
          </div>

          <div className="flex-1 relative">
            <input
              type="text"
              value={quickPromptInput}
              onChange={(e) => setQuickPromptInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLaunchStudioWithPrompt()}
              placeholder="Describe a visual scene (e.g. Warm editorial portrait in golden hour light)..."
              className="w-full input-tactile rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-[#77809C] outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => handleLaunchStudioWithPrompt()}
            className="btn-tactile px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#783BFF] to-[#8E4BFF] hover:brightness-110 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-[0_6px_18px_-6px_rgba(120,59,255,0.45)] cursor-pointer shrink-0"
          >
            <Sparkles size={13} />
            <span>Create Visual</span>
          </button>
        </div>

        {/* Metric Overview Grid with Custom PNG Cards & Bottom-to-Top Fill */}
        <div ref={metricsRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          
          {/* Plan & Subscription Card */}
          <div className="dashboard-metric-card card-fill-hover rounded-3xl surface-editorial p-5 space-y-3 group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#9BA3BE]">Subscription Tier</span>
              <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-white/10 shrink-0">
                <Image src="/images/cards/dash-subscription.png" alt="Subscription Tier" fill className="object-cover group-hover:scale-110 transition-transform duration-300" />
              </div>
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums text-white">{plan}</p>
              <p className="text-[11px] text-emerald-400 mt-0.5">Status: {user.subscription?.status || 'Active'}</p>
            </div>
            <Link
              href="/pricing"
              prefetch={true}
              className="card-reveal-content text-[11px] text-[#C4A3FF] hover:text-white flex items-center gap-1 font-medium pt-1"
            >
              {isProOrEnterprise ? 'Manage Subscription' : 'Upgrade for Unlimited'}
              <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          {/* AI Conversations & Quota Progress */}
          <div className="dashboard-metric-card card-fill-hover rounded-3xl surface-editorial p-5 space-y-3 group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#9BA3BE]">Reasoning Queries</span>
              <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-white/10 shrink-0">
                <Image src="/images/cards/dash-conversations.png" alt="Reasoning Queries" fill className="object-cover group-hover:scale-110 transition-transform duration-300" />
              </div>
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums text-white">{user.stats.conversationsCount}</p>
              <div className="w-full h-1.5 bg-[#171E37] rounded-full overflow-hidden mt-2">
                <div
                  className="h-full bg-[#783BFF] rounded-full"
                  style={{ width: `${chatQuotaPercent}%` }}
                />
              </div>
              <p className="text-[10px] text-[#838CA8] mt-1 font-mono">
                {usedChats} / {maxChats} queries ({chatQuotaPercent}%)
              </p>
            </div>
            <Link
              href="/chat"
              prefetch={true}
              className="card-reveal-content text-[11px] text-[#C4A3FF] hover:text-white flex items-center gap-1 font-medium pt-1"
            >
              Launch Chat History
              <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Generated Images & 4K Quota Progress */}
          <div className="dashboard-metric-card card-fill-hover rounded-3xl surface-editorial p-5 space-y-3 group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#9BA3BE]">4K Studio Images</span>
              <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-white/10 shrink-0">
                <Image src="/images/cards/dash-studio.png" alt="4K Studio Images" fill className="object-cover group-hover:scale-110 transition-transform duration-300" />
              </div>
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums text-white">{user.stats.imagesCount}</p>
              <div className="w-full h-1.5 bg-[#171E37] rounded-full overflow-hidden mt-2">
                <div
                  className="h-full bg-gradient-to-r from-pink-500 to-[#783BFF] rounded-full"
                  style={{ width: `${imageQuotaPercent}%` }}
                />
              </div>
              <p className="text-[10px] text-[#838CA8] mt-1 font-mono">
                {usedImages} / {maxImages} 4K renders ({imageQuotaPercent}%)
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleLaunchStudioWithPrompt()}
              className="card-reveal-content text-[11px] text-pink-300 hover:text-white flex items-center gap-1 font-medium pt-1 cursor-pointer"
            >
              Create New Visual
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          {/* Encrypted Vault */}
          <div className="dashboard-metric-card card-fill-hover rounded-3xl surface-editorial p-5 space-y-3 group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#9BA3BE]">API Key Vault</span>
              <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-white/10 shrink-0">
                <Image src="/images/cards/dash-vault.png" alt="API Key Vault" fill className="object-cover group-hover:scale-110 transition-transform duration-300" />
              </div>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">AES-256-GCM</p>
              <p className="text-[11px] text-emerald-400 mt-0.5">Hardware-Isolated &amp; Encrypted</p>
            </div>
            <Link
              href="/settings"
              prefetch={true}
              className="card-reveal-content text-[11px] text-[#C4A3FF] hover:text-white flex items-center gap-1 font-medium pt-1"
            >
              Configure BYOK Keys
              <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Quick Launchpad */}
        <div className="space-y-4">
          <h2 className="text-base font-bold text-white tracking-tight">AI Capabilities Launchpad</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Link
              href="/chat"
              className="card-fill-hover p-5 rounded-3xl surface-editorial group flex items-start gap-4"
            >
              <div className="relative w-12 h-12 rounded-2xl overflow-hidden border border-white/10 shrink-0">
                <Image src="/images/bento/nexus-autonomous-agent.png" alt="NEXUS Reasoning" fill className="object-cover group-hover:scale-110 transition-transform duration-300" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-white">
                    NEXUS v1.0.0 Reasoning
                  </h3>
                  <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-[#783BFF]/20 text-[#C4A3FF] font-bold border border-[#783BFF]/40">
                    AGENT
                  </span>
                </div>
                <p className="card-reveal-content text-xs text-[#A6ADC5] leading-relaxed">
                  Autonomous reasoning with persistent memory, multi-step code planning, and live local search.
                </p>
              </div>
            </Link>

            <div
              onClick={() => handleLaunchStudioWithPrompt()}
              className="card-fill-hover p-5 rounded-3xl surface-editorial group flex items-start gap-4 cursor-pointer"
            >
              <div className="relative w-12 h-12 rounded-2xl overflow-hidden border border-white/10 shrink-0">
                <Image src="/images/bento/4k-diffusion-studio.png" alt="4K Diffusion Studio" fill className="object-cover group-hover:scale-110 transition-transform duration-300" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-white">
                    4K Diffusion Image Studio
                  </h3>
                  <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-pink-500/20 text-pink-300 font-bold border border-pink-500/40">
                    UHD
                  </span>
                </div>
                <p className="card-reveal-content text-xs text-[#A6ADC5] leading-relaxed">
                  High-fidelity local synthesis with Sharp Lanczos3 upscaling and unsharp-mask sharpening.
                </p>
              </div>
            </div>

            <Link
              href="/chat"
              className="card-fill-hover p-5 rounded-3xl surface-editorial group flex items-start gap-4"
            >
              <div className="relative w-12 h-12 rounded-2xl overflow-hidden border border-white/10 shrink-0">
                <Image src="/images/bento/conversational-voice-assistant.png" alt="Conversational Voice" fill className="object-cover group-hover:scale-110 transition-transform duration-300" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-white">
                    Conversational Voice Engine
                  </h3>
                  <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40">
                    LIVE AUDIO
                  </span>
                </div>
                <p className="card-reveal-content text-xs text-[#A6ADC5] leading-relaxed">
                  Real-time natural speech conversation with low-latency synthesis across languages.
                </p>
              </div>
            </Link>
          </div>
        </div>

        {/* Activity Section: Recent Conversations & Generated Images Gallery */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white tracking-tight">Recent Activity & Gallery</h2>
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#10162B] border border-[#303858] text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  activeTab === 'all' ? 'bg-[#783BFF] text-white font-semibold' : 'text-[#A6ADC5] hover:text-white'
                }`}
              >
                All Activity
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('chats')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  activeTab === 'chats' ? 'bg-[#783BFF] text-white font-semibold' : 'text-[#A6ADC5] hover:text-white'
                }`}
              >
                Chats
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('images')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  activeTab === 'images' ? 'bg-[#783BFF] text-white font-semibold' : 'text-[#A6ADC5] hover:text-white'
                }`}
              >
                Studio Images
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Recent Conversations */}
            {(activeTab === 'all' || activeTab === 'chats') && (
              <div className={`${activeTab === 'chats' ? 'lg:col-span-3' : 'lg:col-span-2'} rounded-2xl bg-[#10162B] border border-[#303858] p-6 space-y-4`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#783BFF]" />
                    Conversations
                  </h3>
                  <Link href="/chat" className="text-xs text-[#C4A3FF] hover:underline font-medium">
                    View All in Chat
                  </Link>
                </div>

                {user.recentConversations && user.recentConversations.length > 0 ? (
                  <div className="space-y-2">
                    {user.recentConversations.map((convo) => (
                      <Link
                        key={convo.id}
                        href={`/chat?session=${convo.id}`}
                        className="flex items-center justify-between p-3.5 rounded-xl bg-[#12182E] hover:bg-[#171E37] border border-white/[0.04] hover:border-[#783BFF]/30 transition-all group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-[#783BFF]/15 flex items-center justify-center text-[#C4A3FF] shrink-0">
                            <MessageSquare className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate group-hover:text-[#C4A3FF] transition-colors">
                              {convo.title || 'Untitled Conversation'}
                            </p>
                            <p className="text-[11px] text-[#77809C]">
                              Model: {convo.model} • {new Date(convo.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#77809C] group-hover:text-white transition-colors" />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10 px-4 rounded-xl border border-dashed border-[#303858] text-[#77809C] text-xs space-y-2">
                    <MessageSquare className="w-8 h-8 mx-auto text-[#303858]" />
                    <p>No conversations recorded yet.</p>
                    <Link
                      href="/chat"
                      className="inline-block px-3 py-1.5 rounded-lg bg-[#783BFF]/20 text-[#C4A3FF] hover:text-white text-xs font-semibold"
                    >
                      Start your first AI Chat
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Recent Generated Images Gallery */}
            {(activeTab === 'all' || activeTab === 'images') && (
              <div className={`${activeTab === 'images' ? 'lg:col-span-3' : 'lg:col-span-1'} rounded-2xl bg-[#10162B] border border-[#303858] p-6 space-y-4`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-pink-400" />
                    Studio Visuals
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleLaunchStudioWithPrompt()}
                    className="text-xs text-[#C4A3FF] hover:underline font-medium cursor-pointer"
                  >
                    Open Studio
                  </button>
                </div>

                {user.recentImages && user.recentImages.length > 0 ? (
                  <div className={`grid ${activeTab === 'images' ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-6' : 'grid-cols-2'} gap-3`}>
                    {user.recentImages.map((img) => (
                      <div
                        key={img.id}
                        onClick={() => setSelectedPreviewImage(img)}
                        className="relative aspect-square rounded-xl overflow-hidden border border-[#303858] group bg-[#12182E] cursor-pointer hover:border-[#783BFF]/60 transition-all shadow-md"
                      >
                        <Image
                          src={img.imageUrl}
                          alt={img.prompt}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform"
                          unoptimized
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2 flex flex-col justify-end">
                          <p className="text-[10px] text-white line-clamp-2 leading-tight font-medium">{img.prompt}</p>
                          <span className="text-[8px] text-[#C4A3FF] font-mono mt-1">Click to inspect</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10 px-4 rounded-xl border border-dashed border-[#303858] text-[#77809C] text-xs space-y-2">
                    <ImageIcon className="w-8 h-8 mx-auto text-[#303858]" />
                    <p>No images generated yet.</p>
                    <button
                      type="button"
                      onClick={() => handleLaunchStudioWithPrompt()}
                      className="inline-block px-3 py-1.5 rounded-lg bg-pink-500/20 text-pink-300 hover:text-white text-xs font-semibold cursor-pointer"
                    >
                      Generate your first visual
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Quick Image Generation Studio Modal */}
      <ImageGenerationModal
        isOpen={isStudioOpen}
        onClose={() => setIsStudioOpen(false)}
        initialPrompt={studioInitialPrompt}
      />

      {/* Selected Image Inspection Modal */}
      {selectedPreviewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-2xl p-4 animate-in fade-in"
          onClick={() => setSelectedPreviewImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[92vh] w-full bg-[#10162B] border border-[#303858] rounded-3xl p-5 shadow-2xl flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between pb-3 border-b border-[#303858] mb-4">
              <span className="text-xs font-bold text-white flex items-center gap-2">
                <Sparkles size={14} className="text-[#783BFF]" />
                Studio Visual Asset Preview
              </span>
              <button
                type="button"
                onClick={() => setSelectedPreviewImage(null)}
                className="text-[#77809C] hover:text-white p-1 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            <div className="relative w-full aspect-video max-h-[60vh] rounded-2xl overflow-hidden bg-black/40 border border-[#303858] flex items-center justify-center">
              <img
                src={selectedPreviewImage.imageUrl}
                alt={selectedPreviewImage.prompt}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="w-full mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-[#D6DAE8] line-clamp-2 text-left flex-1">
                &quot;{selectedPreviewImage.prompt}&quot;
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyPrompt(selectedPreviewImage.prompt)}
                  className="px-3 py-1.5 rounded-xl bg-[#171E37] hover:bg-[#1C2548] border border-[#303858] text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  {copiedPrompt ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                  <span>{copiedPrompt ? 'Copied' : 'Copy Prompt'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleLaunchStudioWithPrompt(selectedPreviewImage.prompt);
                    setSelectedPreviewImage(null);
                  }}
                  className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#783BFF] to-[#9250FF] text-white text-xs font-bold flex items-center gap-1.5 shadow-glowPurple cursor-pointer"
                >
                  <Wand2 size={13} />
                  <span>Open in Studio</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
