'use client';

/**
 * AURELI PLATFORM — Professional GSAP Animation Suite
 *
 * Provides performance-optimized, accessible GSAP animations with:
 * - GSAP Core & ScrollTrigger integration
 * - Coordinated Timelines & Staggers
 * - Automatic Prefers-Reduced-Motion fallback
 * - Memory-Safe Context Cleanups for Next.js 15 & React 19
 */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Register ScrollTrigger only on the client side
if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export { gsap, ScrollTrigger };

/**
 * Checks if user prefers reduced motion for accessibility
 */
export function isReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Coordinated Hero Section Entrance Timeline
 */
export function animateHeroEntrance(scope: HTMLElement | null): gsap.core.Timeline | null {
  if (!scope || isReducedMotion()) return null;

  const tl = gsap.timeline({
    defaults: { ease: 'power3.out', duration: 0.8 },
  });

  const badge = scope.querySelector('.hero-badge');
  const headline = scope.querySelector('.hero-headline');
  const subtitle = scope.querySelector('.hero-subtitle');
  const ctas = scope.querySelectorAll('.hero-cta');
  const stats = scope.querySelectorAll('.hero-stat');
  const preview = scope.querySelector('.hero-preview');

  if (badge) {
    tl.fromTo(badge, { opacity: 0, y: -18 }, { opacity: 1, y: 0, duration: 0.6 });
  }

  if (headline) {
    tl.fromTo(headline, { opacity: 0, y: 28, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: 0.9 }, '-=0.4');
  }

  if (subtitle) {
    tl.fromTo(subtitle, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.7 }, '-=0.5');
  }

  if (ctas.length > 0) {
    tl.fromTo(ctas, { opacity: 0, y: 16, scale: 0.95 }, { opacity: 1, y: 0, scale: 1, stagger: 0.12, duration: 0.6 }, '-=0.4');
  }

  if (stats.length > 0) {
    tl.fromTo(stats, { opacity: 0, y: 20 }, { opacity: 1, y: 0, stagger: 0.08, duration: 0.6 }, '-=0.3');
  }

  if (preview) {
    tl.fromTo(
      preview,
      { opacity: 0, y: 40, scale: 0.97 },
      { opacity: 1, y: 0, scale: 1, duration: 1.0, ease: 'power2.out' },
      '-=0.4'
    );
  }

  return tl;
}

/**
 * ScrollTrigger-Powered Staggered Content Reveal with 3D Depth
 */
export function animateScrollStagger(
  triggerElement: HTMLElement | null,
  targetSelector: string,
  staggerTime: number = 0.1
): ScrollTrigger | null {
  if (!triggerElement || isReducedMotion()) return null;

  const targets = triggerElement.querySelectorAll(targetSelector);
  if (targets.length === 0) return null;

  const tween = gsap.fromTo(
    targets,
    { opacity: 0, y: 45, scale: 0.96, rotateX: 5 },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      rotateX: 0,
      duration: 0.85,
      stagger: staggerTime,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: triggerElement,
        start: 'top 85%',
        toggleActions: 'play none none none',
        once: true,
      },
    }
  );

  return tween.scrollTrigger || null;
}

/**
 * Continuous Gentle Floating Animation for Side & Hero Elements
 */
export function animateFloatingObject(
  element: HTMLElement | null,
  yDistance: number = 10,
  duration: number = 3.6
): gsap.core.Tween | null {
  if (!element || isReducedMotion()) return null;

  return gsap.to(element, {
    y: -yDistance,
    duration,
    repeat: -1,
    yoyo: true,
    ease: 'power1.inOut',
  });
}

/**
 * Subtle Interactive Card Hover Micro-Interaction
 */
export function attachCardHover(element: HTMLElement | null): () => void {
  if (!element || isReducedMotion()) return () => {};

  const onEnter = () => {
    gsap.to(element, {
      y: -4,
      scale: 1.015,
      boxShadow: '0 20px 30px -10px rgba(120, 59, 255, 0.22)',
      duration: 0.3,
      ease: 'power2.out',
    });
  };

  const onLeave = () => {
    gsap.to(element, {
      y: 0,
      scale: 1,
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
      duration: 0.3,
      ease: 'power2.out',
    });
  };

  element.addEventListener('mouseenter', onEnter);
  element.addEventListener('mouseleave', onLeave);

  return () => {
    element.removeEventListener('mouseenter', onEnter);
    element.removeEventListener('mouseleave', onLeave);
  };
}

/**
 * Elegant Chat Message Entrance Animation
 */
export function animateMessageBubble(element: HTMLElement | null): void {
  if (!element || isReducedMotion()) return;

  gsap.fromTo(
    element,
    { opacity: 0, y: 14, scale: 0.98 },
    { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'power2.out' }
  );
}

/**
 * Ambient Breathing Glow Animation for AI Mascot / Thinking Indicator
 */
export function animateThinkingPulse(element: HTMLElement | null): gsap.core.Tween | null {
  if (!element || isReducedMotion()) return null;

  return gsap.to(element, {
    scale: 1.08,
    opacity: 0.85,
    repeat: -1,
    yoyo: true,
    duration: 1.1,
    ease: 'sine.inOut',
  });
}

/**
 * Mobile Navigation Menu Slide & Stagger Timeline
 */
export function animateMobileMenu(
  menuElement: HTMLElement | null,
  linkSelector: string = '.mobile-nav-link'
): gsap.core.Timeline | null {
  if (!menuElement || isReducedMotion()) return null;

  const links = menuElement.querySelectorAll(linkSelector);
  const tl = gsap.timeline();

  tl.fromTo(
    menuElement,
    { opacity: 0, y: -20 },
    { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }
  );

  if (links.length > 0) {
    tl.fromTo(
      links,
      { opacity: 0, x: -15 },
      { opacity: 1, x: 0, stagger: 0.06, duration: 0.3, ease: 'power2.out' },
      '-=0.15'
    );
  }

  return tl;
}
