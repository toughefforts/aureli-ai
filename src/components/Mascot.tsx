'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';

interface MascotProps {
  className?: string;
  size?: number;
  isDraggable?: boolean;
  onClick?: () => void;
}

const STORAGE_KEY = 'aureli_mascot_position';

export function Mascot({
  className = "",
  size = 90,
  isDraggable = true,
  onClick,
}: MascotProps) {
  const [mounted, setMounted] = useState(false);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const mascotRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    elemX: number;
    elemY: number;
  }>({ pointerX: 0, pointerY: 0, elemX: 0, elemY: 0 });
  const hasMovedRef = useRef(false);

  // Helper to clamp coordinates within visible viewport boundaries
  const clampPosition = useCallback((x: number, y: number, elemWidth: number, elemHeight: number) => {
    if (typeof window === 'undefined') return { x, y };
    const padding = 8;
    const maxX = Math.max(padding, window.innerWidth - elemWidth - padding);
    const maxY = Math.max(padding, window.innerHeight - elemHeight - padding);
    return {
      x: Math.max(padding, Math.min(maxX, x)),
      y: Math.max(padding, Math.min(maxY, y)),
    };
  }, []);

  // Hydrate position from localStorage on mount (only for draggable mascot)
  useEffect(() => {
    setMounted(true);
    if (!isDraggable) return;

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
          const clamped = clampPosition(parsed.x, parsed.y, size, size);
          setPosition(clamped);
        }
      }
    } catch {
      // Ignore storage errors safely
    }
  }, [isDraggable, size, clampPosition]);

  // Handle window resize to keep mascot safely inside visible viewport boundaries
  useEffect(() => {
    if (!isDraggable) return;

    const handleResize = () => {
      setPosition((prev) => {
        if (!prev) return null;
        const el = mascotRef.current;
        const w = el?.offsetWidth || size;
        const h = el?.offsetHeight || size;
        const clamped = clampPosition(prev.x, prev.y, w, h);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(clamped));
        } catch {}
        return clamped;
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isDraggable, size, clampPosition]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggable) return;
    if (e.button !== 0) return;

    const el = mascotRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const currentX = position ? position.x : rect.left;
    const currentY = position ? position.y : rect.top;

    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      elemX: currentX,
      elemY: currentY,
    };
    hasMovedRef.current = false;
    setIsDragging(true);

    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !isDraggable) return;

    const deltaX = e.clientX - dragStartRef.current.pointerX;
    const deltaY = e.clientY - dragStartRef.current.pointerY;

    if (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5) {
      hasMovedRef.current = true;
    }

    const el = mascotRef.current;
    const w = el?.offsetWidth || size;
    const h = el?.offsetHeight || size;

    const rawX = dragStartRef.current.elemX + deltaX;
    const rawY = dragStartRef.current.elemY + deltaY;

    const clamped = clampPosition(rawX, rawY, w, h);
    setPosition(clamped);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !isDraggable) return;
    setIsDragging(false);

    const el = mascotRef.current;
    if (el) {
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {}
    }

    if (hasMovedRef.current && position) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(position));
      } catch {}
    } else if (!hasMovedRef.current) {
      if (onClick) {
        onClick();
      }
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    const el = mascotRef.current;
    if (el) {
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  // Double click resets the mascot back to its default docked location in the sidebar
  const handleDoubleClick = (e: React.MouseEvent) => {
    if (!isDraggable) return;
    e.stopPropagation();
    setPosition(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  // Dock action for docked placeholder
  const handleDockReset = () => {
    setPosition(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  // The Mascot visual markup — Subtle, professional, stable hover, ZERO tooltips or popups
  const mascotVisual = (
    <div
      ref={mascotRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onDoubleClick={handleDoubleClick}
      style={
        position && isDraggable
          ? {
              position: 'fixed',
              left: `${position.x}px`,
              top: `${position.y}px`,
              zIndex: 9999,
              touchAction: 'none',
            }
          : { touchAction: isDraggable ? 'none' : 'auto' }
      }
      className={`relative inline-flex items-center justify-center select-none ${
        isDraggable
          ? (isDragging ? 'cursor-grabbing' : 'cursor-grab')
          : (onClick ? 'cursor-pointer' : 'cursor-default')
      } ${
        isDragging
          ? 'scale-[1.02] drop-shadow-[0_10px_20px_rgba(120,59,255,0.25)]'
          : 'hover:brightness-105 transition-all duration-200'
      } ${className}`}
    >
      {/* Subtle ambient purple aura behind mascot */}
      <div className="absolute -inset-1 bg-violet-600/10 rounded-full blur-md pointer-events-none -z-10" />

      {/* Mascot container — stable, sharp, perfectly preserves aspect ratio */}
      <div className="relative flex items-center justify-center">
        <Image
          src="/images/mascot/aureli-mascot.webp"
          alt="Aureli AI Robot Mascot"
          width={size}
          height={size}
          priority
          draggable={false}
          className="drop-shadow-[0_4px_12px_rgba(120,59,255,0.18)] object-contain select-none pointer-events-none"
        />
      </div>
    </div>
  );

  // If floating with custom position and mounted, render into body via portal to prevent overflow-hidden clipping
  if (mounted && position && isDraggable) {
    return (
      <>
        {/* Subtle Dock Placeholder inside the sidebar indicating mascot is floating */}
        <div
          onClick={handleDockReset}
          className="w-full flex items-center justify-center p-2 rounded-xl border border-dashed border-[#303858]/80 hover:border-[#783BFF]/60 hover:bg-[#783BFF]/10 text-[10px] text-[#77809C] hover:text-[#C4A3FF] transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#783BFF] animate-pulse" />
            <span>Mascot floating • Click to dock</span>
          </div>
        </div>

        {createPortal(mascotVisual, document.body)}
      </>
    );
  }

  // Otherwise, render docked in place
  return mascotVisual;
}
