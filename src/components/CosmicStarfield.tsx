'use client';

import React, { useMemo } from 'react';

interface Star {
  id: number;
  top: number; // percentage
  left: number; // percentage
  size: number; // px
  opacity: number;
  color: string;
  animationType: 'twinkle' | 'twinkleSlow' | 'none';
  delay: string;
  duration: string;
}

interface Sparkle {
  id: number;
  top: number;
  left: number;
  size: number;
  color: string;
  delay: string;
}

interface CosmicStarfieldProps {
  variant?: 'hero' | 'full' | 'subtle';
  className?: string;
  showNebula?: boolean;
}

export function CosmicStarfield({
  variant = 'full',
  className = '',
  showNebula = true,
}: CosmicStarfieldProps) {
  // Deterministic seed generation so hydration matches on client and server
  const { stars, sparkles } = useMemo(() => {
    const starCount = variant === 'hero' ? 48 : variant === 'subtle' ? 20 : 45;
    const sparkleCount = variant === 'hero' ? 9 : variant === 'subtle' ? 4 : 8;

    const colors = [
      '#FFFFFF',
      '#F4E8FF',
      '#C4A3FF',
      '#93C5FD',
      '#E0E7FF',
      '#783BFF',
      '#38BDF8',
    ];

    const generatedStars: Star[] = [];
    for (let i = 0; i < starCount; i++) {
      // Deterministic distribution pseudo-random
      const pseudoX = ((i * 41 + 17) % 1000) / 10;
      const pseudoY = ((i * 59 + 23) % 1000) / 10;
      const sizeIndex = (i * 19) % 100;
      const size = sizeIndex > 90 ? 3.0 : sizeIndex > 65 ? 2.2 : 1.5;
      const opacity = 0.55 + ((i * 29) % 45) / 100;
      const color = colors[i % colors.length];
      const animMod = i % 3;
      const animType = animMod === 0 ? 'twinkle' : animMod === 1 ? 'twinkleSlow' : 'none';
      const delay = `${((i * 17) % 40) / 10}s`;
      const duration = `${2.8 + ((i * 13) % 35) / 10}s`;

      generatedStars.push({
        id: i,
        top: pseudoY,
        left: pseudoX,
        size,
        opacity,
        color,
        animationType: animType,
        delay,
        duration,
      });
    }

    const generatedSparkles: Sparkle[] = [];
    for (let i = 0; i < sparkleCount; i++) {
      const pseudoX = ((i * 79 + 37) % 940) / 10 + 3;
      const pseudoY = ((i * 83 + 19) % 920) / 10 + 4;
      const size = 11 + ((i * 23) % 9);
      const color = i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? '#C4A3FF' : '#38BDF8';
      const delay = `${((i * 27) % 50) / 10}s`;

      generatedSparkles.push({
        id: i,
        top: pseudoY,
        left: pseudoX,
        size,
        color,
        delay,
      });
    }

    return { stars: generatedStars, sparkles: generatedSparkles };
  }, [variant]);

  return (
    <div
      className={`absolute inset-0 overflow-hidden pointer-events-none select-none -z-10 ${className}`}
      aria-hidden="true"
    >
      {/* Deep Cosmic Nebulae Auroras with high spatial luminescence */}
      {showNebula && (
        <>
          {/* Primary Celestial Center Nebula right behind 3D space */}
          <div className="absolute top-[10%] right-[5%] w-[550px] sm:w-[700px] h-[550px] sm:h-[700px] bg-gradient-to-tr from-[#783BFF]/35 via-[#9250FF]/25 to-[#38BDF8]/20 blur-[110px] rounded-full animate-pulseGlow" />

          {/* Secondary Peripheral Aurora on the left side */}
          <div className="absolute top-[20%] left-[-5%] w-[450px] sm:w-[600px] h-[450px] sm:h-[600px] bg-gradient-to-r from-[#783BFF]/22 via-[#4F46E5]/15 to-transparent blur-[120px] rounded-full" />

          {/* Tertiary Cosmic Dust Depth Glow */}
          <div className="absolute -bottom-10 right-1/4 w-[500px] h-[500px] bg-gradient-to-t from-[#38BDF8]/18 via-[#783BFF]/15 to-transparent blur-[110px] rounded-full" />
        </>
      )}

      {/* Starfield Layer: Crisp Micro & Twinkling Stars */}
      <svg
        className="absolute inset-0 w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id="starGlowFilter" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="1" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {stars.map((star) => (
          <circle
            key={star.id}
            cx={`${star.left}%`}
            cy={`${star.top}%`}
            r={star.size / 2}
            fill={star.color}
            opacity={star.opacity}
            filter={star.size > 2.0 ? 'url(#starGlowFilter)' : undefined}
            style={{
              animation:
                star.animationType === 'twinkle'
                  ? `twinkle ${star.duration} ease-in-out infinite ${star.delay}`
                  : star.animationType === 'twinkleSlow'
                  ? `twinkleSlow ${star.duration} ease-in-out infinite ${star.delay}`
                  : undefined,
            }}
          />
        ))}
      </svg>

      {/* Sparkling 4-Point Diamond Cross Stars (✦) */}
      {sparkles.map((sparkle) => (
        <div
          key={sparkle.id}
          className="absolute transform -translate-x-1/2 -translate-y-1/2 animate-twinkle"
          style={{
            top: `${sparkle.top}%`,
            left: `${sparkle.left}%`,
            animationDelay: sparkle.delay,
            animationDuration: '4s',
          }}
        >
          <svg
            width={sparkle.size}
            height={sparkle.size}
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{ filter: `drop-shadow(0 0 6px ${sparkle.color})` }}
          >
            <path
              d="M12 0C12 7.5 16.5 12 24 12C16.5 12 12 16.5 12 24C12 16.5 7.5 12 0 12C7.5 12 12 0Z"
              fill={sparkle.color}
            />
          </svg>
        </div>
      ))}
    </div>
  );
}
