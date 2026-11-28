'use client';

import React, { useRef, useEffect } from 'react';
import { gsap, isReducedMotion } from '@/lib/animations/gsap-utils';

export function AureliLogo({ className = "w-9 h-9" }: { className?: string }) {
  const logoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = logoRef.current;
    if (!el || isReducedMotion()) return;

    // Gentle logo reveal on mount
    gsap.fromTo(
      el,
      { opacity: 0, scale: 0.9 },
      { opacity: 1, scale: 1, duration: 0.5, ease: 'power2.out' }
    );

    const onEnter = () => {
      gsap.to(el, { scale: 1.08, duration: 0.3, ease: 'power2.out' });
    };

    const onLeave = () => {
      gsap.to(el, { scale: 1.0, duration: 0.3, ease: 'power2.out' });
    };

    el.addEventListener('mouseenter', onEnter);
    el.addEventListener('mouseleave', onLeave);

    return () => {
      el.removeEventListener('mouseenter', onEnter);
      el.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <div ref={logoRef} className={`relative flex items-center justify-center cursor-pointer ${className}`}>
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full drop-shadow-[0_0_12px_rgba(139,92,246,0.55)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Right / Top Main Petal */}
        <path
          d="M52 14C68 20 84 38 82 58C80 72 70 80 58 76C46 72 42 54 44 34C46 22 48 16 52 14Z"
          fill="url(#aureli_grad_main)"
        />
        {/* Left Petal */}
        <path
          d="M44 26C32 30 18 44 20 60C22 72 32 76 40 70C48 64 48 48 48 38C48 30 46 27 44 26Z"
          fill="url(#aureli_grad_left)"
        />
        {/* Bottom Petal */}
        <path
          d="M32 64C20 70 20 82 30 88C40 92 52 86 54 78C56 70 44 60 32 64Z"
          fill="url(#aureli_grad_bottom)"
        />
        <defs>
          <linearGradient id="aureli_grad_main" x1="44" y1="14" x2="82" y2="76" gradientUnits="userSpaceOnUse">
            <stop stopColor="#8A6BFF" />
            <stop offset="1" stopColor="#5B3EFA" />
          </linearGradient>
          <linearGradient id="aureli_grad_left" x1="20" y1="26" x2="48" y2="70" gradientUnits="userSpaceOnUse">
            <stop stopColor="#C4B5FD" />
            <stop offset="1" stopColor="#A78BFA" />
          </linearGradient>
          <linearGradient id="aureli_grad_bottom" x1="20" y1="64" x2="54" y2="88" gradientUnits="userSpaceOnUse">
            <stop stopColor="#9370FF" />
            <stop offset="1" stopColor="#7055FF" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export function AureliBrand({ subtitle = "Your intelligent AI assistant." }: { subtitle?: string }) {
  return (
    <div className="flex items-center gap-3">
      <AureliLogo className="w-10 h-10" />
      <div>
        <div className="text-xl font-bold tracking-tight text-white flex items-center">
          Aureli
        </div>
        {subtitle && (
          <div className="text-[11px] text-aureli-muted font-normal tracking-wide">
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}

