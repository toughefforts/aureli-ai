'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import {
  Sparkles,
  MessageSquare,
  LayoutDashboard,
  Crown,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Mail,
  Info,
} from 'lucide-react';
import { AureliLogo } from './AureliLogo';
import { animateMobileMenu } from '@/lib/animations/gsap-utils';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar: string;
  plan: string;
}

// Module-level stale-while-revalidate cache so route switches never block on /api/auth/me
let cachedNavUser: UserProfile | null | undefined = undefined;
let cachedNavUserAt = 0;
const NAV_CACHE_TTL_MS = 60_000;

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<UserProfile | null>(
    cachedNavUser !== undefined ? cachedNavUser : null
  );
  const [loading, setLoading] = useState(cachedNavUser === undefined);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mobileMenuOpen && mobileMenuRef.current) {
      animateMobileMenu(mobileMenuRef.current);
    }
  }, [mobileMenuOpen]);

  // Prefetch core navigation routes once for instant switching
  useEffect(() => {
    ['/chat', '/dashboard', '/pricing', '/about', '/contact'].forEach((route) => {
      router.prefetch(route);
    });
  }, [router]);

  // Fetch session user with 60s stale-while-revalidate caching
  useEffect(() => {
    const now = Date.now();
    if (cachedNavUser !== undefined && now - cachedNavUserAt < NAV_CACHE_TTL_MS) {
      setUser(cachedNavUser);
      setLoading(false);
      return;
    }

    let cancelled = false;
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const resolved =
          data?.authenticated && data.user
            ? {
                id: data.user.id,
                name: data.user.name,
                email: data.user.email,
                avatar: data.user.avatar || '/images/profiles/default-avatar.webp',
                plan: data.user.subscription?.plan || 'FREE',
              }
            : null;
        cachedNavUser = resolved;
        cachedNavUserAt = Date.now();
        setUser(resolved);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      cachedNavUser = null;
      cachedNavUserAt = 0;
      setUser(null);
      setDropdownOpen(false);
      router.push('/login');
    } catch {}
  };

  const navLinks = [
    { label: 'Chat', href: '/chat', icon: MessageSquare },
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Pricing', href: '/pricing', icon: Crown },
    { label: 'About', href: '/about', icon: Info },
    { label: 'Contact', href: '/contact', icon: Mail },
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-[#090D1C]/80 backdrop-blur-2xl border-b border-white/[0.06] transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <AureliLogo className="w-8 h-8 group-hover:scale-105 transition-transform duration-300" />
          <div className="flex flex-col">
            <span className="text-[15px] font-bold tracking-[-0.02em] text-white flex items-center gap-1.5">
              Aureli
            </span>
            <span className="text-[10px] text-[#9BA3BE] font-medium leading-none tracking-wide">Workspace</span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1 bg-white/[0.025] p-1 rounded-xl border border-white/[0.05]">
          <Link
            href="/"
            prefetch={true}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
              pathname === '/'
                ? 'text-white bg-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                : 'text-[#A6ADC5] hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            Overview
          </Link>
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                prefetch={true}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                  isActive
                    ? 'text-white bg-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                    : 'text-[#A6ADC5] hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#C4A3FF]' : 'text-[#77809C]'}`} />
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Section: Auth / User Menu */}
        <div className="hidden md:flex items-center gap-3">
          {loading ? (
            <div className="w-8 h-8 rounded-full bg-white/10 animate-pulse" />
          ) : user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2.5 p-1 pl-2.5 pr-2 rounded-full glass-pill hover:border-[#783BFF]/50 transition-all text-left group"
              >
                <div className="flex flex-col items-end">
                  <span className="text-xs font-semibold text-white leading-tight max-w-[110px] truncate">
                    {user.name}
                  </span>
                  <span className="text-[9px] text-[#C4A3FF] font-mono font-medium leading-none">
                    {user.plan}
                  </span>
                </div>
                <div className="relative w-8 h-8 rounded-full overflow-hidden border border-[#783BFF]/40 bg-[#171E37] shadow-sm">
                  <Image
                    src={user.avatar}
                    alt={user.name}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#A6ADC5] group-hover:text-white transition-colors" />
              </button>

              {/* User Dropdown Menu */}
              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl glass-card-elevated p-2 shadow-2xl z-50 border border-white/[0.1] animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-3 py-2 border-b border-white/[0.06] mb-1">
                    <p className="text-xs font-bold text-white truncate">{user.name}</p>
                    <p className="text-[11px] text-[#77809C] truncate">{user.email}</p>
                  </div>

                  <Link
                    href="/dashboard"
                    prefetch={true}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-[#A6ADC5] hover:text-white hover:bg-white/[0.06] transition-colors"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 text-[#C4A3FF]" />
                    <span>Dashboard</span>
                  </Link>

                  <Link
                    href="/pricing"
                    prefetch={true}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-[#A6ADC5] hover:text-white hover:bg-white/[0.06] transition-colors"
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-400" />
                    <span>Subscription ({user.plan})</span>
                  </Link>

                  <Link
                    href="/settings"
                    prefetch={true}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-[#A6ADC5] hover:text-white hover:bg-white/[0.06] transition-colors"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#783BFF]" />
                    <span>Settings & Keys</span>
                  </Link>

                  <div className="my-1 border-t border-white/[0.06]" />

                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Log Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                prefetch={true}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#A6ADC5] hover:text-white hover:bg-white/[0.04] transition-all"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                prefetch={true}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#783BFF] to-[#9333EA] hover:from-[#6B2FE6] hover:to-[#7E22CE] shadow-md shadow-[#783BFF]/25 hover:shadow-lg transition-all flex items-center gap-1.5"
              >
                <Sparkles className="w-3 h-3 text-white" />
                <span>Get Started</span>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <div className="md:hidden flex items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl glass-pill text-[#A6ADC5] hover:text-white focus:outline-none"
            aria-label="Toggle Navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div
          ref={mobileMenuRef}
          className="md:hidden glass-nav border-t border-white/[0.06] px-4 pt-3 pb-6 space-y-3"
        >
          <div className="space-y-1">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-xs font-medium text-white hover:bg-white/[0.04]"
            >
              Overview
            </Link>
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#A6ADC5] hover:text-white hover:bg-white/[0.04]"
              >
                <link.icon className="w-4 h-4 text-[#783BFF]" />
                <span>{link.label}</span>
              </Link>
            ))}
          </div>

          <div className="pt-3 border-t border-white/[0.06]">
            {user ? (
              <div className="space-y-2">
                <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.02]">
                  <div className="relative w-8 h-8 rounded-full overflow-hidden border border-[#783BFF]/40">
                    <Image src={user.avatar} alt={user.name} fill className="object-cover" unoptimized />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">{user.name}</p>
                    <p className="text-[10px] text-[#783BFF] font-mono">{user.plan} Plan</p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 py-2 text-xs font-semibold text-rose-400 hover:text-rose-300"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 text-center text-xs font-semibold text-white glass-pill rounded-xl"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 text-center text-xs font-bold text-white bg-gradient-to-r from-[#783BFF] to-[#9333EA] rounded-xl shadow-md"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
