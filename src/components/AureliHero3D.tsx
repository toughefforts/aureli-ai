'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  Group,
  IcosahedronGeometry,
  MeshStandardMaterial,
  MeshBasicMaterial,
  Mesh,
  BufferGeometry,
  BufferAttribute,
  PointsMaterial,
  Points,
  AmbientLight,
  PointLight,
  Clock,
  ACESFilmicToneMapping,
  AdditiveBlending,
} from 'three';
import { isReducedMotion } from '@/lib/animations/gsap-utils';

export function AureliHero3D({ className = 'w-full h-full' }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglSupported, setWebglSupported] = useState(true);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = isReducedMotion();
    const width = container.clientWidth || 360;
    const height = container.clientHeight || 360;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        alpha: true,
        antialias: dpr <= 1.0, // Skip expensive MSAA on Retina/HiDPI for instant first-frame boot
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglSupported(false);
      return;
    }

    const scene = new Scene();
    const camera = new PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 5.8;

    renderer.setSize(width, height);
    renderer.setPixelRatio(dpr);
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const masterGroup = new Group();
    scene.add(masterGroup);

    // 1. Core Nexus Energy Orb (Fast MeshStandardMaterial — no expensive transmission render pass)
    const coreGeometry = new IcosahedronGeometry(1.3, 1);
    const coreMaterial = new MeshStandardMaterial({
      color: 0x783bff,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.65,
      roughness: 0.14,
      metalness: 0.35,
      transparent: true,
      opacity: 0.9,
    });
    const coreMesh = new Mesh(coreGeometry, coreMaterial);
    masterGroup.add(coreMesh);

    // 2. Outer Geometric Wireframe Lattice
    const wireGeometry = new IcosahedronGeometry(1.52, 1);
    const wireMaterial = new MeshBasicMaterial({
      color: 0xc4a3ff,
      wireframe: true,
      transparent: true,
      opacity: 0.32,
    });
    const wireMesh = new Mesh(wireGeometry, wireMaterial);
    masterGroup.add(wireMesh);

    // 3. Lightweight Neural Particle Constellation
    const particleCount = 56;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const radius = 1.8 + ((i * 17) % 100) / 100 * 1.5;
      const theta = ((i * 37) % 360) * (Math.PI / 180);
      const phi = Math.acos(2 * (((i * 53) % 100) / 100) - 1);

      particlePositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      particlePositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      particlePositions[i * 3 + 2] = radius * Math.cos(phi);
    }
    const particleGeometry = new BufferGeometry();
    particleGeometry.setAttribute('position', new BufferAttribute(particlePositions, 3));
    const particleMaterial = new PointsMaterial({
      color: 0xc4a3ff,
      size: 0.045,
      transparent: true,
      opacity: 0.75,
      blending: AdditiveBlending,
    });
    const particleField = new Points(particleGeometry, particleMaterial);
    masterGroup.add(particleField);

    // Lighting setup
    scene.add(new AmbientLight(0x0d1326, 2.5));

    const violetPoint = new PointLight(0x783bff, 4.0, 10);
    violetPoint.position.set(3, 2, 3);
    scene.add(violetPoint);

    const cyanPoint = new PointLight(0x38bdf8, 3.0, 10);
    cyanPoint.position.set(-3, -2, 2);
    scene.add(cyanPoint);

    // Interactive pointer parallax
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const handlePointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetX = x * 0.35;
      targetY = y * 0.35;
    };

    window.addEventListener('mousemove', handlePointerMove, { passive: true });

    let isVisible = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    const handleVisibility = () => {
      isVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', handleVisibility);

    let animationFrameId: number;
    const clock = new Clock();

    let hasRenderedFirstFrame = false;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      if (!isVisible || document.hidden) return;
      const delta = clock.getDelta();
      const elapsedTime = clock.getElapsedTime();

      currentX += (targetX - currentX) * 0.05;
      currentY += (targetY - currentY) * 0.05;

      masterGroup.rotation.y = currentX * 0.6 + (reducedMotion ? 0 : elapsedTime * 0.15);
      masterGroup.rotation.x = -currentY * 0.6 + (reducedMotion ? 0 : Math.sin(elapsedTime * 0.4) * 0.08);

      if (!reducedMotion) {
        coreMesh.rotation.y += delta * 0.25;
        wireMesh.rotation.y -= delta * 0.15;
        wireMesh.rotation.x += delta * 0.1;
        particleField.rotation.y += delta * 0.05;
      }

      renderer.render(scene, camera);
      if (!hasRenderedFirstFrame) {
        hasRenderedFirstFrame = true;
        setIsReady(true);
      }
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
      coreGeometry.dispose();
      coreMaterial.dispose();
      wireGeometry.dispose();
      wireMaterial.dispose();
      particleGeometry.dispose();
      particleMaterial.dispose();
    };
  }, []);

  if (!webglSupported) {
    return (
      <div className={`flex items-center justify-center p-8 bg-[#10162B] rounded-3xl border border-white/10 ${className}`}>
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#783BFF]/20 flex items-center justify-center text-[#C4A3FF]">
            <span className="font-mono text-sm font-bold">NEXUS</span>
          </div>
          <p className="text-xs text-[#A6ADC5]">Autonomous Engine Ready</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {!isReady && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none" aria-hidden="true">
          <div className="w-44 h-44 sm:w-56 sm:h-56 rounded-full bg-gradient-to-tr from-[#783BFF]/45 via-[#9250FF]/35 to-[#38BDF8]/30 blur-[1px] border border-[#C4A3FF]/30 shadow-[0_0_60px_rgba(120,59,255,0.45)] animate-pulse" />
        </div>
      )}
      <div
        ref={mountRef}
        className={`w-full h-full transition-opacity duration-300 ${isReady ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}
