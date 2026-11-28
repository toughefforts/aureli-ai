'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Mail,
  MessageSquare,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  MapPin,
  Clock,
  Sparkles,
  ShieldCheck,
  Activity,
  Headphones,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { CosmicStarfield } from '@/components/CosmicStarfield';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Enterprise Licensing');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const subjects = [
    'Enterprise Licensing',
    'Custom Model Integration',
    'Billing & Invoicing',
    'Technical Support & Bug',
    'Partnership & Co-Creation',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to transmit message.');

      setSuccess('Thank you! Your inquiry has been dispatched to our engineering leadership. We will respond within 4 business hours.');
      setName('');
      setEmail('');
      setMessage('');
    } catch (err: any) {
      setError(err.message || 'Error sending message. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090D1C] relative text-[#F8F7FF] flex flex-col selection:bg-[#783BFF]/40 overflow-x-hidden">
      {/* Cosmic Celestial Starfield Backdrop */}
      <CosmicStarfield variant="full" showNebula={true} />
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 w-full space-y-12 sm:space-y-16">
        {/* Elevated Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 pt-2 sm:pt-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs text-[#C4A3FF]">
            <Mail className="w-3.5 h-3.5 text-[#9B72FF]" />
            <span>Contact Us</span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-[-0.03em] leading-[1.08]">
            We&apos;d love to{' '}
            <span className="bg-gradient-to-r from-[#FFFFFF] via-[#E2D4FF] to-[#A855F7] bg-clip-text text-transparent">
              hear from you
            </span>
          </h1>
          <p className="text-sm sm:text-base text-[#A6ADC5] max-w-xl mx-auto leading-relaxed">
            Have an enterprise question, custom integration request, or thoughtful feedback? Reach our team directly.
          </p>
        </div>

        {/* 3-Column Interactive Channel Cards with Custom PNGs & Bottom-to-Top Fill */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="card-fill-hover rounded-3xl surface-editorial p-6 space-y-4 group">
            <div className="flex items-center justify-between">
              <div className="relative w-12 h-12 rounded-2xl overflow-hidden border border-white/10 shrink-0">
                <Image src="/images/cards/contact-mail.png" alt="Direct Support" fill className="object-cover group-hover:scale-110 transition-transform duration-300" />
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10px] text-emerald-300 font-medium">
                Available
              </span>
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-white">Direct Support</h3>
              <p className="text-xs text-[#C4A3FF] font-mono">support@aureli.ai</p>
            </div>
            <p className="card-reveal-content text-xs text-[#9BA3BE] leading-relaxed">
              Reach our engineering leadership directly for licensing, partnerships, or platform help.
            </p>
          </div>

          <div className="card-fill-hover rounded-3xl surface-editorial p-6 space-y-4 group">
            <div className="flex items-center justify-between">
              <div className="relative w-12 h-12 rounded-2xl overflow-hidden border border-white/10 shrink-0">
                <Image src="/images/cards/contact-speed.png" alt="Response SLA" fill className="object-cover group-hover:scale-110 transition-transform duration-300" />
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#783BFF]/15 border border-[#783BFF]/25 text-[10px] text-[#C4A3FF] font-medium">
                99.98% SLA
              </span>
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-white">Fast Response</h3>
              <p className="text-xs text-emerald-300 font-medium">Under 4 Hours</p>
            </div>
            <p className="card-reveal-content text-xs text-[#9BA3BE] leading-relaxed">
              Dedicated priority triage for Pro &amp; Enterprise teams around the clock.
            </p>
          </div>

          <div className="card-fill-hover rounded-3xl surface-editorial p-6 space-y-4 group">
            <div className="flex items-center justify-between">
              <div className="relative w-12 h-12 rounded-2xl overflow-hidden border border-white/10 shrink-0">
                <Image src="/images/cards/contact-global.png" alt="Global Studios" fill className="object-cover group-hover:scale-110 transition-transform duration-300" />
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/25 text-[10px] text-sky-300 font-medium">
                Global
              </span>
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-white">Global Presence</h3>
              <p className="text-xs text-[#D6DAE8] font-medium">Bengaluru · SF · Singapore</p>
            </div>
            <p className="card-reveal-content text-xs text-[#9BA3BE] leading-relaxed">
              Distributed systems architects supporting creators across every major time zone.
            </p>
          </div>
        </div>

        {/* Wide Split Inquiry Studio Card */}
        <div className="rounded-3xl surface-editorial p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Context & Documentation Link (4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#C4A3FF] uppercase tracking-wider">Send a Message</span>
              <h2 className="text-2xl font-bold tracking-[-0.02em] text-white">Start a Conversation</h2>
              <p className="text-xs sm:text-[13px] text-[#9BA3BE] leading-relaxed">
                Share your goals, team requirements, or feedback. Every message goes straight to our core team.
              </p>
            </div>

            <div className="space-y-3 pt-2 border-t border-white/[0.06] text-xs text-[#9BA3BE]">
              <div className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-[#9B72FF]" />
                <span>SOC-2 &amp; AES-256-GCM Protected</span>
              </div>
              <div className="flex items-center gap-2">
                <Activity size={15} className="text-sky-400" />
                <span>Direct Engineering Routing</span>
              </div>
            </div>

            <Link
              href="/about"
              className="btn-tactile inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-medium text-white"
            >
              <span>Read Our Story</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          {/* Right Inquiry Form (8 cols) */}
          <div className="lg:col-span-8">
            {success && (
              <div className="mb-6 p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-xs text-emerald-300 flex items-start gap-3 animate-in fade-in duration-200">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}
            {error && (
              <div className="mb-6 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-300 flex items-start gap-3 animate-in fade-in duration-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Name & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#A6ADC5]">Your Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Sachin Sharma"
                    className="w-full px-4 py-3 rounded-xl bg-[#12182E]/80 border border-white/[0.08] focus:border-[#783BFF] focus:ring-2 focus:ring-[#783BFF]/40 text-xs text-white placeholder:text-[#77809C] outline-none transition-all"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#A6ADC5]">Work Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="sachin@example.com"
                    className="w-full px-4 py-3 rounded-xl bg-[#12182E]/80 border border-white/[0.08] focus:border-[#783BFF] focus:ring-2 focus:ring-[#783BFF]/40 text-xs text-white placeholder:text-[#77809C] outline-none transition-all"
                  />
                </div>
              </div>

              {/* Subject Selection Pills */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#A6ADC5]">Topic of Inquiry</label>
                <div className="flex flex-wrap gap-2">
                  {subjects.map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setSubject(sub)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                        subject === sub
                          ? 'bg-[#783BFF] text-white shadow-md shadow-[#783BFF]/30 border border-[#783BFF]'
                          : 'bg-white/[0.04] text-[#A6ADC5] hover:text-white border border-white/[0.06] hover:border-white/[0.12]'
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              </div>

              {/* Message */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#A6ADC5]">Inquiry Details</label>
                <textarea
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your team size, custom model needs, or questions regarding NEXUS v1.0.0..."
                  className="w-full px-4 py-3 rounded-xl bg-[#12182E]/80 border border-white/[0.08] focus:border-[#783BFF] focus:ring-2 focus:ring-[#783BFF]/40 text-xs text-white placeholder:text-[#77809C] outline-none transition-all resize-none leading-relaxed"
                />
              </div>

              {/* Submit Button */}
              <div className="pt-2 flex items-center justify-between">
                <p className="text-[11px] text-[#77809C]">
                  🔒 Protected by client-side AES encryption
                </p>

                <button
                  type="submit"
                  disabled={loading}
                  className="px-7 py-3 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#783BFF] to-[#9333EA] hover:from-[#6B2FE6] hover:to-[#7E22CE] shadow-lg shadow-[#783BFF]/30 hover:shadow-[#783BFF]/50 disabled:opacity-60 transition-all flex items-center gap-2 group cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Transmitting...</span>
                    </>
                  ) : (
                    <>
                      <span>Transmit Inquiry</span>
                      <Send className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
