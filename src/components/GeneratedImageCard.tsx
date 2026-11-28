'use client';

import React, { useState } from 'react';
import {
  Download,
  Maximize2,
  Copy,
  Check,
  Sparkles,
  RefreshCw,
  X,
  ShieldCheck,
  Eye,
  ChevronDown,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Sliders,
  FileText,
} from 'lucide-react';

export interface GeneratedImageData {
  id: string;
  url: string;
  cleanUrl?: string;
  pngUrl?: string;
  cleanPngUrl?: string;
  prompt: string;
  enhancedPrompt?: string;
  style?: string;
  aspectRatio?: string;
  resolutionLabel?: string;
  width?: number;
  height?: number;
  engine?: string;
  fileSizeBytes?: number;
}

interface GeneratedImageCardProps {
  image: GeneratedImageData;
  onVariation?: (originalPrompt: string, style?: string) => void;
  onEditPrompt?: (newPrompt: string) => void;
}

export function GeneratedImageCard({ image, onVariation, onEditPrompt: _onEditPrompt }: GeneratedImageCardProps) {
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showWatermarked, setShowWatermarked] = useState(true);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [showInspector, setShowInspector] = useState(false);

  const activeDisplayUrl = showWatermarked ? image.url : image.cleanUrl || image.url;

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(image.prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = async (format: 'jpg' | 'png', watermarked: boolean = true) => {
    setDownloadMenuOpen(false);
    let downloadTarget = image.url;
    let ext = 'jpg';

    if (format === 'png') {
      downloadTarget = watermarked ? image.pngUrl || image.url : image.cleanPngUrl || image.cleanUrl || image.url;
      ext = 'png';
    } else {
      downloadTarget = watermarked ? image.url : image.cleanUrl || image.url;
      ext = 'jpg';
    }

    const typeSuffix = watermarked ? 'aureli-branded' : 'clean';
    const filename = `aureli-ai-${image.id}-${typeSuffix}.${ext}`;

    try {
      const response = await fetch(downloadTarget);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(downloadTarget, '_blank');
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getAspectClass = (ratio?: string) => {
    switch (ratio) {
      case '16:9':
        return 'aspect-video';
      case '9:16':
        return 'aspect-[9/16] max-h-[560px]';
      case '21:9':
        return 'aspect-[21/9]';
      case '4:3':
        return 'aspect-[4/3]';
      case '1:1':
      default:
        return 'aspect-square max-h-[500px]';
    }
  };

  return (
    <>
      <div
        className="relative my-3.5 rounded-2xl overflow-hidden border border-[#303858] bg-[#10162B] shadow-2xl transition-all group max-w-xl"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Top Header Bar with Verified Dimensions and Watermark Switch */}
        <div className="px-3.5 py-2 bg-[#12182E] border-b border-[#303858]/80 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 font-semibold text-white">
              <Sparkles size={13} className="text-[#783BFF]" />
              <span className="capitalize">{image.style || 'AI Image'}</span>
            </span>
            <span className="text-[#303858]">•</span>
            {/* Real verified dimensions badge */}
            <span className="px-2 py-0.5 rounded-md bg-[#171E37] border border-[#783BFF]/40 text-[10px] font-mono text-[#C4A3FF] font-medium">
              {image.width && image.height ? `${image.width} × ${image.height}` : image.resolutionLabel || 'HD'}
            </span>
            {image.resolutionLabel?.includes('4K') && (
              <span className="px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/40 text-[9px] font-bold text-amber-300">
                4K UHD
              </span>
            )}
          </div>

          {/* Toggle between Watermarked & Clean Output */}
          <div className="flex items-center gap-1.5 bg-[#0D1326] p-0.5 rounded-lg border border-[#303858]">
            <button
              onClick={() => setShowWatermarked(true)}
              className={`px-2 py-0.5 rounded text-[10px] font-medium transition-all flex items-center gap-1 ${
                showWatermarked
                  ? 'bg-[#783BFF] text-white shadow-sm'
                  : 'text-[#77809C] hover:text-[#A6ADC5]'
              }`}
              title="Official Aureli AI Watermark Preview"
            >
              <ShieldCheck size={10} />
              <span>Aureli Logo</span>
            </button>
            <button
              onClick={() => setShowWatermarked(false)}
              className={`px-2 py-0.5 rounded text-[10px] font-medium transition-all flex items-center gap-1 ${
                !showWatermarked
                  ? 'bg-[#1C2548] text-white shadow-sm'
                  : 'text-[#77809C] hover:text-[#A6ADC5]'
              }`}
              title="Clean Output Without Watermark"
            >
              <Eye size={10} />
              <span>Clean</span>
            </button>
          </div>
        </div>

        {/* Main Image Container with Responsive Aspect Ratio */}
        <div className={`relative w-full ${getAspectClass(image.aspectRatio)} bg-[#070A14] overflow-hidden flex items-center justify-center`}>
          {/* Shimmer loading skeleton until image fully decodes */}
          {!isLoaded && (
            <div className="absolute inset-0 bg-[#10162B] animate-pulse flex items-center justify-center">
              <div className="w-8 h-8 rounded-full border-2 border-[#783BFF] border-t-transparent animate-spin" />
            </div>
          )}

          <img
            src={activeDisplayUrl}
            alt={image.prompt}
            onLoad={() => setIsLoaded(true)}
            className={`w-full h-full object-contain transition-all duration-500 group-hover:scale-[1.01] ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Aspect Ratio Badge */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10 pointer-events-none">
            <span className="px-2 py-0.5 rounded-full bg-[#090D1C]/80 backdrop-blur-md border border-white/10 text-[9px] font-mono text-[#A6ADC5]">
              {image.aspectRatio || '1:1'}
            </span>
            {image.fileSizeBytes && (
              <span className="px-2 py-0.5 rounded-full bg-[#090D1C]/80 backdrop-blur-md border border-white/10 text-[9px] font-mono text-[#77809C]">
                {formatFileSize(image.fileSizeBytes)}
              </span>
            )}
          </div>

          {/* Hover Controls Overlay */}
          <div
            className={`absolute inset-0 bg-gradient-to-t from-[#090D1C]/95 via-[#090D1C]/30 to-transparent flex flex-col justify-end p-4 transition-opacity duration-200 ${
              isHovered ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <p className="text-xs text-white line-clamp-2 font-medium drop-shadow-md mb-3">
              &quot;{image.prompt}&quot;
            </p>

            <div className="flex items-center gap-2">
              {/* Primary Download Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDownloadMenuOpen(!downloadMenuOpen)}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#783BFF] to-[#9250FF] hover:brightness-110 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-glowPurple cursor-pointer"
                >
                  <Download size={13} />
                  <span>Download</span>
                  <ChevronDown size={12} className="opacity-80" />
                </button>

                {downloadMenuOpen && (
                  <div className="absolute bottom-9 left-0 w-52 rounded-xl bg-[#171E37] border border-[#303858] p-1.5 shadow-2xl z-50 space-y-1 backdrop-blur-xl animate-in fade-in">
                    <div className="px-2 py-1 text-[9px] font-mono uppercase text-[#77809C]">
                      Aureli Branded
                    </div>
                    <button
                      onClick={() => handleDownload('png', true)}
                      className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-white hover:bg-white/[0.06] flex items-center justify-between cursor-pointer"
                    >
                      <span>Lossless PNG (Branded)</span>
                      <span className="text-[10px] text-[#C4A3FF] font-mono">PNG</span>
                    </button>
                    <button
                      onClick={() => handleDownload('jpg', true)}
                      className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-white hover:bg-white/[0.06] flex items-center justify-between cursor-pointer"
                    >
                      <span>High-Res JPG (Branded)</span>
                      <span className="text-[10px] text-[#A6ADC5] font-mono">JPG</span>
                    </button>

                    <div className="border-t border-[#303858]/80 my-1" />
                    <div className="px-2 py-1 text-[9px] font-mono uppercase text-[#77809C]">
                      Clean Unbranded
                    </div>
                    <button
                      onClick={() => handleDownload('png', false)}
                      className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-white hover:bg-white/[0.06] flex items-center justify-between cursor-pointer"
                    >
                      <span>Original Lossless PNG</span>
                      <span className="text-[10px] text-emerald-400 font-mono">Clean</span>
                    </button>
                    <button
                      onClick={() => handleDownload('jpg', false)}
                      className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-white hover:bg-white/[0.06] flex items-center justify-between cursor-pointer"
                    >
                      <span>Original High-Res JPG</span>
                      <span className="text-[10px] text-emerald-400 font-mono">Clean</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Fullscreen Inspector Button */}
              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                className="p-2 rounded-xl bg-[#171E37]/90 hover:bg-[#202A4D] border border-[#303858] text-[#F8F7FF] transition-all cursor-pointer"
                title="Fullscreen inspection"
              >
                <Maximize2 size={14} />
              </button>

              {/* Copy Prompt */}
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="p-2 rounded-xl bg-[#171E37]/90 hover:bg-[#202A4D] border border-[#303858] text-[#F8F7FF] transition-all cursor-pointer"
                title="Copy prompt text"
              >
                {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              </button>

              {/* Generate Variation */}
              {onVariation && (
                <button
                  type="button"
                  onClick={() => onVariation(image.prompt, image.style)}
                  className="px-3 py-1.5 rounded-xl bg-[#171E37]/90 hover:bg-[#202A4D] border border-[#783BFF]/50 text-[#C4A3FF] text-xs font-medium flex items-center gap-1.5 transition-all ml-auto hover:text-white cursor-pointer"
                  title="Generate another variation"
                >
                  <RefreshCw size={12} />
                  <span>Variation</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="px-3.5 py-2 flex items-center justify-between border-t border-[#303858]/60 bg-[#12182E] text-[11px]">
          <span className="text-[#A6ADC5] truncate max-w-[340px]">
            {image.prompt}
          </span>
          <span className="text-[#783BFF] font-medium shrink-0 font-mono">
            {image.resolutionLabel || `${image.width}×${image.height}`}
          </span>
        </div>
      </div>

      {/* Fullscreen High-Resolution Inspection & Zoom Modal */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-3xl p-4 animate-in fade-in"
          onClick={() => {
            setIsFullscreen(false);
            setZoomLevel(1);
          }}
        >
          {/* Header Controls */}
          <div
            className="absolute top-4 left-4 right-4 flex items-center justify-between z-50 pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 bg-[#12182E]/80 backdrop-blur-md px-3 py-1.5 rounded-2xl border border-white/10 text-white text-xs">
              <Sparkles size={14} className="text-[#783BFF]" />
              <span className="font-semibold">{image.style || 'AI Studio'}</span>
              <span className="text-white/40">•</span>
              <span className="font-mono text-[11px] text-[#C4A3FF]">
                {image.width} × {image.height} px
              </span>
            </div>

            {/* Zoom & Inspect Tool Bar */}
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-[#12182E]/80 backdrop-blur-md rounded-2xl border border-white/10 p-1">
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.max(0.5, z - 0.25))}
                  className="p-1.5 hover:bg-white/10 rounded-xl text-white/80 hover:text-white transition-all cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut size={16} />
                </button>
                <span className="px-2 text-[11px] font-mono text-[#A6ADC5]">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.min(3, z + 0.25))}
                  className="p-1.5 hover:bg-white/10 rounded-xl text-white/80 hover:text-white transition-all cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomLevel(1)}
                  className="p-1.5 hover:bg-white/10 rounded-xl text-white/80 hover:text-white transition-all cursor-pointer ml-1"
                  title="Reset Zoom"
                >
                  <RotateCcw size={14} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowInspector((prev) => !prev)}
                className={`p-2 rounded-2xl border transition-all cursor-pointer ${
                  showInspector
                    ? 'bg-[#783BFF] border-[#783BFF] text-white'
                    : 'bg-[#12182E]/80 border-white/10 text-white/80 hover:text-white'
                }`}
                title="Toggle Metadata Inspector"
              >
                <Sliders size={16} />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsFullscreen(false);
                  setZoomLevel(1);
                }}
                className="p-2 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/10 text-white transition-all cursor-pointer"
                title="Close Viewer"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Image Canvas with Zoom Transform */}
          <div
            className="relative max-w-6xl max-h-[85vh] w-full flex flex-col items-center justify-center overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="transition-transform duration-200 ease-out flex items-center justify-center"
              style={{ transform: `scale(${zoomLevel})` }}
            >
              <img
                src={activeDisplayUrl}
                alt={image.prompt}
                className="max-h-[78vh] w-auto rounded-2xl shadow-2xl object-contain border border-[#303858]"
              />
            </div>

            {/* Bottom Floating Bar */}
            <div className="mt-4 flex flex-col sm:flex-row items-center justify-between w-full max-w-3xl px-4 py-2.5 rounded-2xl bg-[#12182E]/90 border border-white/10 backdrop-blur-xl gap-3">
              <div className="text-left min-w-0 flex-1">
                <p className="text-xs text-white font-medium truncate">
                  &quot;{image.prompt}&quot;
                </p>
                <p className="text-[10px] text-[#A6ADC5] font-mono mt-0.5">
                  Engine: {image.engine || 'Diffusion Pipeline'} • Aspect: {image.aspectRatio || '1:1'}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="px-3 py-1.5 rounded-xl bg-[#171E37] hover:bg-[#202A4D] border border-[#303858] text-white text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                  <span>{copied ? 'Copied' : 'Copy Prompt'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDownload('png', showWatermarked)}
                  className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#783BFF] to-[#9250FF] hover:brightness-110 text-white text-xs font-bold flex items-center gap-1.5 shadow-glowPurple transition-all cursor-pointer"
                >
                  <Download size={13} />
                  <span>Download Lossless PNG</span>
                </button>
              </div>
            </div>
          </div>

          {/* Slide-in Metadata Inspector Drawer */}
          {showInspector && (
            <div
              className="absolute right-4 top-16 bottom-20 w-80 rounded-2xl bg-[#10162B]/95 border border-[#303858] p-5 shadow-2xl backdrop-blur-2xl text-xs space-y-4 overflow-y-auto animate-in slide-in-from-right duration-200 z-50"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#303858] pb-3">
                <h4 className="font-bold text-white flex items-center gap-2">
                  <FileText size={14} className="text-[#783BFF]" />
                  Asset Metadata
                </h4>
                <button
                  type="button"
                  onClick={() => setShowInspector(false)}
                  className="text-[#77809C] hover:text-white"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <span className="text-[10px] text-[#77809C] uppercase font-mono block">Vision Prompt</span>
                  <p className="text-white mt-1 leading-relaxed text-[11px] bg-[#171E37] p-2.5 rounded-xl border border-[#303858]/60">
                    {image.prompt}
                  </p>
                </div>

                {image.enhancedPrompt && image.enhancedPrompt !== image.prompt && (
                  <div>
                    <span className="text-[10px] text-[#C4A3FF] uppercase font-mono block">AI Enhanced Direction</span>
                    <p className="text-[#D6DAE8] mt-1 leading-relaxed text-[11px] bg-[#171E37] p-2.5 rounded-xl border border-[#783BFF]/30">
                      {image.enhancedPrompt}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2 rounded-xl bg-[#171E37] border border-[#303858]/60">
                    <span className="text-[9px] text-[#77809C] uppercase font-mono block">Dimensions</span>
                    <span className="text-white font-mono font-semibold">{image.width} × {image.height}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-[#171E37] border border-[#303858]/60">
                    <span className="text-[9px] text-[#77809C] uppercase font-mono block">Aspect Ratio</span>
                    <span className="text-white font-mono font-semibold">{image.aspectRatio || '1:1'}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-[#171E37] border border-[#303858]/60">
                    <span className="text-[9px] text-[#77809C] uppercase font-mono block">Style</span>
                    <span className="text-white capitalize font-semibold">{image.style || 'Auto'}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-[#171E37] border border-[#303858]/60">
                    <span className="text-[9px] text-[#77809C] uppercase font-mono block">Engine</span>
                    <span className="text-[#C4A3FF] truncate block font-semibold">{image.engine || 'Diffusion'}</span>
                  </div>
                </div>

                {image.fileSizeBytes && (
                  <div className="p-2 rounded-xl bg-[#171E37] border border-[#303858]/60 text-[11px]">
                    <span className="text-[9px] text-[#77809C] uppercase font-mono block">File Size</span>
                    <span className="text-white font-mono font-semibold">{formatFileSize(image.fileSizeBytes)}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
