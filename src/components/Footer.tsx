'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Shield } from 'lucide-react';
import { AureliLogo } from './AureliLogo';

export function Footer() {
  return (
    <footer className="relative w-full bg-[#070A16] border-t border-white/[0.07] text-[#9BA3BE] text-xs overflow-hidden">
      {/* Custom Atmospheric Horizon PNG Backdrop */}
      <div className="absolute inset-0 pointer-events-none select-none">
        <Image
          src="/images/backgrounds/footer-aurora-v2.png"
          alt=""
          fill
          sizes="100vw"
          className="object-cover object-bottom opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#090D1C] via-[#070A16]/60 to-[#060914]/90" />
      </div>

      {/* Subtle Top Specular Rim Light */}
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#9B72FF]/35 to-transparent pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand Info */}
          <div className="md:col-span-5 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <AureliLogo className="w-7 h-7 group-hover:scale-105 transition-transform duration-300" />
              <span className="text-[15px] font-bold text-white tracking-[-0.02em]">
                Aureli <span className="text-xs font-medium text-[#9BA3BE]">Platform</span>
              </span>
            </Link>
            <p className="text-[13px] text-[#9BA3BE] leading-relaxed max-w-sm">
              Thoughtfully crafted for builders, designers, and researchers—bringing deep reasoning, live search, voice, and 4K visual creation into one calm workspace.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/[0.08] border border-emerald-500/20 text-[11px] text-emerald-300 font-medium backdrop-blur-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                All systems operational
              </span>
              <span className="text-[11px] text-[#838CA8]">99.98% uptime</span>
            </div>
          </div>

          {/* Product Links */}
          <div className="md:col-span-2 space-y-3">
            <h4 className="text-[11px] font-semibold text-white/90 tracking-wide uppercase">Workspace</h4>
            <ul className="space-y-2.5 text-[13px]">
              <li><Link href="/chat" className="hover:text-white transition-colors">AI Chat Studio</Link></li>
              <li><Link href="/pricing" className="hover:text-white transition-colors">Plans &amp; Pricing</Link></li>
              <li><Link href="/dashboard" className="hover:text-white transition-colors">Dashboard</Link></li>
              <li><Link href="/about" className="hover:text-white transition-colors">Our Story</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">Get in Touch</Link></li>
            </ul>
          </div>

          {/* Aureli AI Capabilities */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-[11px] font-semibold text-white/90 tracking-wide uppercase">Capabilities</h4>
            <ul className="space-y-2.5 text-[13px] text-[#9BA3BE]">
              <li>Multi-turn reasoning engine</li>
              <li>Live grounded web citations</li>
              <li>4K diffusion image studio</li>
              <li>Natural conversational voice</li>
              <li>Architecture &amp; code review</li>
            </ul>
          </div>

          {/* Legal & Security */}
          <div className="md:col-span-2 space-y-3">
            <h4 className="text-[11px] font-semibold text-white/90 tracking-wide uppercase">Trust &amp; Legal</h4>
            <ul className="space-y-2.5 text-[13px]">
              <li className="flex items-center gap-1.5 text-[#C4A3FF]">
                <Shield className="w-3.5 h-3.5 text-[#9B72FF]" />
                <span>AES-256-GCM Vault</span>
              </li>
              <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
              <li><Link href="/settings" className="hover:text-white transition-colors">Key Settings</Link></li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
