'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, ZoomIn, ZoomOut, RotateCw, RotateCcw, Check, Move } from 'lucide-react';

interface AvatarCropModalProps {
  imageSrc: string;
  fileName?: string;
  onCancel: () => void;
  onConfirm: (croppedBlob: Blob, previewDataUrl: string) => void;
}

const VIEWPORT_SIZE = 280;
const EXPORT_SIZE = 512;

export function AvatarCropModal({
  imageSrc,
  onCancel,
  onConfirm,
}: AvatarCropModalProps) {
  const [zoom, setZoom] = useState(1.15);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [imgSize, setImgSize] = useState({ width: 0, height: 0 });
  const [exporting, setExporting] = useState(false);

  const dragStartRef = useRef({ x: 0, y: 0 });
  const offsetStartRef = useRef({ x: 0, y: 0 });
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      setImgSize({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  const getBaseScale = useCallback(() => {
    if (!imgSize.width || !imgSize.height) return 1;
    const isRotated90 = rotation % 180 !== 0;
    const w = isRotated90 ? imgSize.height : imgSize.width;
    const h = isRotated90 ? imgSize.width : imgSize.height;
    return Math.max(VIEWPORT_SIZE / w, VIEWPORT_SIZE / h);
  }, [imgSize, rotation]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    offsetStartRef.current = { ...offset };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    const maxPan = (VIEWPORT_SIZE * zoom) / 2;
    setOffset({
      x: Math.max(-maxPan, Math.min(maxPan, offsetStartRef.current.x + dx)),
      y: Math.max(-maxPan, Math.min(maxPan, offsetStartRef.current.y + dy)),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setIsDragging(false);
    }
  };

  const handleReset = () => {
    setZoom(1.15);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  const handleSave = async () => {
    const img = imgRef.current;
    if (!img) return;
    setExporting(true);

    try {
      const canvas = document.createElement('canvas');
      canvas.width = EXPORT_SIZE;
      canvas.height = EXPORT_SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const ratio = EXPORT_SIZE / VIEWPORT_SIZE;
      const scale = getBaseScale() * zoom * ratio;

      ctx.clearRect(0, 0, EXPORT_SIZE, EXPORT_SIZE);
      ctx.save();
      ctx.translate(EXPORT_SIZE / 2 + offset.x * ratio, EXPORT_SIZE / 2 + offset.y * ratio);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(scale, scale);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      ctx.restore();

      const previewUrl = canvas.toDataURL('image/webp', 0.92);
      canvas.toBlob(
        (blob) => {
          if (blob) {
            onConfirm(blob, previewUrl);
          }
          setExporting(false);
        },
        'image/webp',
        0.92
      );
    } catch {
      setExporting(false);
    }
  };

  const displayScale = getBaseScale() * zoom;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-150">
      <div className="w-full max-w-md rounded-3xl surface-editorial p-6 space-y-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
          <div>
            <h3 className="text-base font-bold text-white tracking-[-0.015em]">Adjust Profile Photo</h3>
            <p className="text-[11px] text-[#9BA3BE]">Drag to reposition and zoom to frame your portrait.</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-xl text-[#9BA3BE] hover:text-white hover:bg-white/[0.06] transition-colors"
            aria-label="Close photo editor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Crop Viewport */}
        <div className="flex flex-col items-center gap-3">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: VIEWPORT_SIZE, height: VIEWPORT_SIZE }}
            className={`relative rounded-2xl overflow-hidden bg-[#060813] border border-white/[0.12] select-none touch-none ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {imgSize.width > 0 && (
              <img
                src={imageSrc}
                alt="Crop preview"
                draggable={false}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  width: imgSize.width,
                  height: imgSize.height,
                  maxWidth: 'none',
                  transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) rotate(${rotation}deg) scale(${displayScale})`,
                  transformOrigin: 'center center',
                }}
              />
            )}

            {/* Circular Framing Guide Overlay */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                boxShadow: '0 0 0 999px rgba(6, 8, 19, 0.58)',
                borderRadius: '9999px',
                border: '1.5px solid rgba(196, 163, 255, 0.65)',
              }}
            />

            <div className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-[10px] text-white/85 flex items-center gap-1 border border-white/10">
              <Move className="w-3 h-3 text-[#C4A3FF]" />
              <span>Drag to position</span>
            </div>
          </div>
        </div>

        {/* Zoom & Rotate Controls */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
              className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[#A6ADC5] hover:text-white transition-colors"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              min={1}
              max={3}
              step={0.02}
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="flex-1 accent-[#8E4BFF] cursor-pointer"
              aria-label="Zoom level"
            />
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
              className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[#A6ADC5] hover:text-white transition-colors"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono text-[#9BA3BE] w-10 text-right tabular-nums">
              {zoom.toFixed(1)}x
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="btn-tactile px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-[#D6DAE8] flex items-center gap-1.5"
              >
                <RotateCw className="w-3.5 h-3.5 text-[#C4A3FF]" />
                <span>Rotate</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="btn-tactile px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-[#9BA3BE] hover:text-white flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-[#A6ADC5] hover:text-white hover:bg-white/[0.05] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={exporting || imgSize.width === 0}
                className="btn-tactile px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#783BFF] to-[#8E4BFF] shadow-[0_6px_18px_-4px_rgba(120,59,255,0.45)] flex items-center gap-1.5 disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{exporting ? 'Saving...' : 'Apply Photo'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
