'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Sparkles,
  Image as ImageIcon,
  Check,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
  Wand2,
  Sliders,
  ChevronDown,
  Layers,
  Info,
} from 'lucide-react';
import {
  ImageAspectRatio,
  ImageResolutionLevel,
  ImageStylePreset,
  GeneratedImageResult,
} from '@/lib/ai/images/image-generator';
import { GeneratedImageCard, GeneratedImageData } from './GeneratedImageCard';

interface ImageGenerationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImageGeneratedToChat?: (image: GeneratedImageData) => void;
  initialPrompt?: string;
}

const STYLE_OPTIONS: Array<{ id: ImageStylePreset; label: string; desc: string }> = [
  { id: 'natural', label: 'Natural / Exact', desc: 'Direct prompt fidelity, zero style pollution' },
  { id: 'photorealistic', label: 'Photorealistic', desc: 'Clean sharp focus with realistic textures' },
  { id: 'cinematic', label: 'Cinematic', desc: 'Cinematic lighting and atmospheric depth' },
  { id: '3d-render', label: '3D Render', desc: 'Raytraced 3D CGI and Octane lighting' },
  { id: 'anime', label: 'Anime', desc: 'Vibrant Japanese animation art style' },
  { id: 'digital-art', label: 'Digital Art', desc: 'Concept illustration and dynamic art' },
  { id: 'product-photography', label: 'Product Photo', desc: 'Commercial studio presentation' },
  { id: 'architecture', label: 'Architecture', desc: 'Clean architectural perspective' },
  { id: 'cyberpunk', label: 'Cyberpunk', desc: 'Neon glows and futuristic tech' },
  { id: 'watercolor', label: 'Watercolor', desc: 'Soft pigment wash on textured paper' },
  { id: 'minimalist', label: 'Minimalist', desc: 'Clean geometric vector composition' },
];

const ASPECT_RATIOS: Array<{ id: ImageAspectRatio; label: string; ratioDesc: string; aspectClass: string }> = [
  { id: '1:1', label: '1:1 Square', ratioDesc: 'Avatars & Socials (1024×1024 / 3072×3072)', aspectClass: 'aspect-square' },
  { id: '16:9', label: '16:9 Widescreen', ratioDesc: 'Desktop & Wallpapers (1920×1080 / 3840×2160)', aspectClass: 'aspect-video' },
  { id: '9:16', label: '9:16 Story/Reel', ratioDesc: 'Mobile & Vertical (1080×1920 / 2160×3840)', aspectClass: 'aspect-[9/16]' },
  { id: '4:3', label: '4:3 Classic', ratioDesc: 'Presentations & Print (1440×1080 / 2880×2160)', aspectClass: 'aspect-[4/3]' },
  { id: '21:9', label: '21:9 Ultrawide', ratioDesc: 'Cinematic Panoramic (2560×1080 / 3840×1644)', aspectClass: 'aspect-[21/9]' },
];

const RESOLUTION_OPTIONS: Array<{ id: ImageResolutionLevel; label: string; note: string }> = [
  { id: 'HD', label: 'Standard HD', note: 'Fastest generation (1024p)' },
  { id: 'FHD', label: 'Full HD 1080p', note: 'Crisp & sharp (1080p)' },
  { id: '2K', label: '2K QHD', note: 'High visual fidelity (1440p)' },
  { id: '4K', label: '4K Ultra HD', note: 'Maximum clarity & resolution (2160p)' },
];

const PROMPT_SUGGESTIONS = [
  'Futuristic aerodynamic hypercar at dusk with neon reflections on wet asphalt',
  'Cyberpunk neon metropolis in rain, holographic signs, volumetric fog, cinematic 8k',
  'Hyperrealistic portrait shot on 85mm f/1.8 lens, golden hour studio lighting, fine skin pores',
  'Floating Japanese zen temple amidst clouds and cherry blossoms, ethereal atmosphere',
  'Minimalist modern architectural villa with infinity pool and floor-to-ceiling glass at twilight',
];

export function ImageGenerationModal({
  isOpen,
  onClose,
  onImageGeneratedToChat,
  initialPrompt = '',
}: ImageGenerationModalProps) {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [negativePrompt, setNegativePrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<ImageStylePreset>('natural');
  const [selectedRatio, setSelectedRatio] = useState<ImageAspectRatio>('16:9');
  const [selectedResolution, setSelectedResolution] = useState<ImageResolutionLevel>('4K');
  const [watermarkEnabled, setWatermarkEnabled] = useState(true);
  const [watermarkPosition, setWatermarkPosition] = useState<'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'>('bottom-right');
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.85);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isEnhancingPrompt, setIsEnhancingPrompt] = useState(false);
  const [progressStep, setProgressStep] = useState<string>('');
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [latestGeneratedImage, setLatestGeneratedImage] = useState<GeneratedImageResult | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (initialPrompt && initialPrompt !== prompt) {
      setPrompt(initialPrompt);
    }
  }, [initialPrompt]);

  // Handle Ctrl+Enter or Cmd+Enter to generate
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && isOpen && !isGenerating && prompt.trim()) {
        e.preventDefault();
        handleGenerate();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isGenerating, prompt]);

  const handleEnhancePrompt = async () => {
    if (!prompt.trim() || isEnhancingPrompt) return;
    setIsEnhancingPrompt(true);
    setErrorNotice(null);

    try {
      const res = await fetch('/api/images/enhance-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim(), style: selectedStyle }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.enhancedPrompt) {
          setPrompt(data.enhancedPrompt);
        }
      }
    } catch {
      // Non-blocking error
    } finally {
      setIsEnhancingPrompt(false);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setErrorNotice(null);
    setProgressPercent(15);
    setProgressStep('Refining prompt parameters & artistic style...');

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const t1 = setTimeout(() => {
      setProgressPercent(40);
      setProgressStep('Synthesizing high-resolution latent diffusion tensors...');
    }, 1200);

    const t2 = setTimeout(() => {
      setProgressPercent(75);
      setProgressStep(
        selectedResolution === '4K'
          ? 'Running Sharp Lanczos3 4K Ultra HD detail sharpening...'
          : 'Processing high-fidelity image output...'
      );
    }, 3200);

    const t3 = setTimeout(() => {
      setProgressPercent(90);
      setProgressStep('Compositing official Aureli watermark & color profiles...');
    }, 5500);

    try {
      const res = await fetch('/api/images/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          negativePrompt: negativePrompt.trim() || undefined,
          style: selectedStyle,
          aspectRatio: selectedRatio,
          resolution: selectedResolution,
          watermark: {
            enabled: watermarkEnabled,
            position: watermarkPosition,
            opacity: watermarkOpacity,
          },
        }),
        signal: controller.signal,
      });

      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to generate image');
      }

      const data = await res.json();
      const generated = data.image as GeneratedImageResult;
      setProgressPercent(100);
      setProgressStep('Complete!');
      setLatestGeneratedImage(generated);

      if (onImageGeneratedToChat) {
        onImageGeneratedToChat(generated);
      }
    } catch (err: any) {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      if (err.name !== 'AbortError') {
        setErrorNotice(err.message || 'Generation failed. Please try again.');
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsGenerating(false);
      setProgressStep('');
      setProgressPercent(0);
    }
  };

  const activeRatioConfig = ASPECT_RATIOS.find((r) => r.id === selectedRatio) || ASPECT_RATIOS[0];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090D1C]/92 backdrop-blur-2xl p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl max-h-[94vh] bg-[#10162B] border border-[#303858] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#303858] flex items-center justify-between shrink-0 bg-[#12182E]/90 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-[#783BFF] to-[#9250FF] text-white shadow-glowPurple">
              <Sparkles size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                  Aureli AI Image Studio
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-[#783BFF]/20 border border-[#783BFF]/40 text-[10px] font-mono text-[#C4A3FF] font-semibold">
                  4K Ultra HD
                </span>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-mono text-emerald-400 font-medium">
                  Zero-Latency Multi-Tier
                </span>
              </div>
              <p className="text-xs text-[#A6ADC5] mt-0.5">
                High-fidelity diffusion synthesis with authentic Lanczos3 upscaling & post-process watermarking.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/[0.08] text-[#A6ADC5] hover:text-white transition-colors"
            aria-label="Close Image Studio"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body: Left controls & Right live preview */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden">
          
          {/* Controls Column */}
          <div className="w-full md:w-1/2 p-5 sm:p-6 overflow-y-auto space-y-4 scrollbar-thin md:border-r border-b md:border-b-0 border-[#303858]/60 shrink-0 md:shrink">
            
            {/* Prompt Input & AI Enhancement */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>Vision Prompt</span>
                  <span className="text-[10px] font-normal text-[#77809C]">(Natural Language)</span>
                </label>
                <button
                  type="button"
                  onClick={handleEnhancePrompt}
                  disabled={!prompt.trim() || isEnhancingPrompt || isGenerating}
                  className="px-2.5 py-1 rounded-lg bg-[#783BFF]/20 hover:bg-[#783BFF]/30 border border-[#783BFF]/40 text-[11px] font-semibold text-[#C4A3FF] hover:text-white transition-all flex items-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none"
                  title="Use AI to automatically enrich details, lighting, and composition"
                >
                  <Wand2 size={12} className={isEnhancingPrompt ? 'animate-spin text-white' : ''} />
                  <span>{isEnhancingPrompt ? 'Enhancing...' : 'Enhance Prompt'}</span>
                </button>
              </div>

              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe what you want to see (e.g. A futuristic cyber city at twilight with neon reflections in 4K...)"
                className="w-full bg-[#171E37] border border-[#303858] focus:border-[#783BFF] focus:ring-1 focus:ring-[#783BFF] rounded-xl p-3 text-xs text-white placeholder:text-[#77809C] outline-none transition-all resize-none shadow-inner leading-relaxed"
              />

              {/* Prompt Suggestions */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="text-[10px] text-[#77809C] self-center">Ideas:</span>
                {PROMPT_SUGGESTIONS.slice(0, 3).map((sug, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPrompt(sug)}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-[#12182E] hover:bg-[#1C2548] border border-[#303858] text-[#A6ADC5] hover:text-white transition-all truncate max-w-[200px]"
                    title={sug}
                  >
                    {sug}
                  </button>
                ))}
              </div>
            </div>

            {/* Negative Prompt */}
            <div>
              <label className="block text-xs font-semibold text-[#A6ADC5] mb-1">
                Negative Prompt <span className="text-[10px] font-normal text-[#77809C]">(Optional - what to avoid)</span>
              </label>
              <input
                type="text"
                value={negativePrompt}
                onChange={(e) => setNegativePrompt(e.target.value)}
                placeholder="blurry, distorted, extra limbs, bad anatomy, low resolution..."
                className="w-full bg-[#171E37] border border-[#303858] focus:border-[#783BFF] rounded-xl px-3 py-2 text-xs text-white placeholder:text-[#77809C] outline-none transition-all"
              />
            </div>

            {/* Style Preset Selector */}
            <div>
              <label className="block text-xs font-bold text-white mb-1.5 flex items-center justify-between">
                <span>Artistic Style Preset</span>
                <span className="text-[10px] text-[#77809C] font-normal">{STYLE_OPTIONS.length} Presets Available</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {STYLE_OPTIONS.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => setSelectedStyle(style.id)}
                    className={`p-2 rounded-xl border text-left transition-all ${
                      selectedStyle === style.id
                        ? 'bg-[#783BFF]/25 border-[#783BFF] text-white shadow-sm ring-1 ring-[#783BFF]'
                        : 'bg-[#171E37]/60 border-[#303858] text-[#A6ADC5] hover:text-white hover:bg-[#171E37]'
                    }`}
                  >
                    <div className="text-xs font-semibold flex items-center justify-between">
                      <span>{style.label}</span>
                      {selectedStyle === style.id && <Check size={12} className="text-[#C4A3FF]" />}
                    </div>
                    <div className="text-[9px] text-[#77809C] truncate mt-0.5">{style.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Aspect Ratio Selector */}
            <div>
              <label className="block text-xs font-bold text-white mb-1.5">
                Aspect Ratio Format
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {ASPECT_RATIOS.map((ratio) => (
                  <button
                    key={ratio.id}
                    type="button"
                    onClick={() => setSelectedRatio(ratio.id)}
                    className={`px-2.5 py-1.5 rounded-xl border text-left transition-all ${
                      selectedRatio === ratio.id
                        ? 'bg-[#783BFF]/25 border-[#783BFF] text-white ring-1 ring-[#783BFF]'
                        : 'bg-[#171E37]/60 border-[#303858] text-[#A6ADC5] hover:text-white'
                    }`}
                  >
                    <div className="text-xs font-semibold">{ratio.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Resolution Selector */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-white">Target Output Resolution</label>
                <span className="text-[10px] text-emerald-400 font-mono">True Pixel Scaling</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {RESOLUTION_OPTIONS.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => setSelectedResolution(res.id)}
                    className={`p-2 rounded-xl border text-left transition-all ${
                      selectedResolution === res.id
                        ? 'bg-[#783BFF]/25 border-[#783BFF] text-white ring-1 ring-[#783BFF]'
                        : 'bg-[#171E37]/60 border-[#303858] text-[#A6ADC5] hover:text-white'
                    }`}
                  >
                    <div className="text-xs font-semibold flex items-center justify-between">
                      <span>{res.label}</span>
                      {res.id === '4K' && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[8px] font-bold border border-amber-500/40">
                          UHD
                        </span>
                      )}
                    </div>
                    <div className="text-[9px] text-[#77809C] mt-0.5">{res.note}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Aureli Brand Watermark Settings */}
            <div className="p-3.5 rounded-2xl bg-[#171E37]/60 border border-[#303858] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-[#783BFF]" />
                  Aureli AI Brand Watermark
                </span>
                <input
                  type="checkbox"
                  checked={watermarkEnabled}
                  onChange={(e) => setWatermarkEnabled(e.target.checked)}
                  className="rounded border-[#303858] accent-[#783BFF] w-4 h-4 cursor-pointer"
                />
              </div>

              {watermarkEnabled && (
                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                  <div>
                    <label className="block text-[#77809C] mb-1">Position</label>
                    <select
                      value={watermarkPosition}
                      onChange={(e) => setWatermarkPosition(e.target.value as any)}
                      className="w-full bg-[#10162B] border border-[#303858] rounded-lg p-1.5 text-xs text-white outline-none"
                    >
                      <option value="bottom-right">Bottom-Right (Default)</option>
                      <option value="bottom-left">Bottom-Left</option>
                      <option value="top-right">Top-Right</option>
                      <option value="top-left">Top-Left</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#77809C] mb-1">
                      Opacity ({Math.round(watermarkOpacity * 100)}%)
                    </label>
                    <input
                      type="range"
                      min={0.3}
                      max={1.0}
                      step={0.05}
                      value={watermarkOpacity}
                      onChange={(e) => setWatermarkOpacity(parseFloat(e.target.value))}
                      className="w-full accent-[#783BFF] mt-2 cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Live Preview Canvas & Actions */}
          <div className="w-full md:w-1/2 p-5 sm:p-6 bg-[#0D1326] flex flex-col justify-between items-center overflow-y-auto shrink-0 md:shrink min-h-[400px]">
            
            {/* Display State: Generating Skeleton vs. Latest Generated vs. Empty Canvas */}
            {isGenerating ? (
              <div className="w-full my-auto flex flex-col items-center justify-center space-y-4">
                {/* Shimmer Aspect Ratio Skeleton Container (Eliminates CLS) */}
                <div
                  className={`relative w-full max-w-md ${activeRatioConfig.aspectClass} rounded-2xl overflow-hidden border border-[#783BFF]/40 bg-[#12182E] shadow-2xl flex flex-col items-center justify-center p-6`}
                >
                  {/* Shimmer Sweep Animation */}
                  <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />

                  <div className="relative z-10 flex flex-col items-center text-center space-y-3">
                    <div className="relative">
                      <div className="w-14 h-14 rounded-2xl bg-[#783BFF]/20 border border-[#783BFF]/40 flex items-center justify-center text-[#C4A3FF] animate-pulse">
                        <Sparkles size={24} />
                      </div>
                      <div className="absolute -inset-1 rounded-2xl bg-[#783BFF]/30 blur-lg -z-10" />
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-xs sm:text-sm font-bold text-white">Synthesizing Artwork</h4>
                      <p className="text-[11px] text-[#A6ADC5] font-mono">{activeRatioConfig.label} • {selectedResolution}</p>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-48 sm:w-64 space-y-1.5 pt-2">
                      <div className="w-full h-1.5 bg-[#171E37] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#783BFF] via-[#A855F7] to-[#38BDF8] rounded-full transition-all duration-300"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-[#77809C]">
                        <span>{progressStep}</span>
                        <span className="font-mono">{progressPercent}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : latestGeneratedImage ? (
              <div className="w-full space-y-3 my-auto">
                <GeneratedImageCard
                  image={latestGeneratedImage}
                  onVariation={(origPrompt, origStyle) => {
                    setPrompt(origPrompt);
                    if (origStyle) setSelectedStyle(origStyle as any);
                    handleGenerate();
                  }}
                />
              </div>
            ) : (
              <div className="my-auto text-center p-8 border-2 border-dashed border-[#303858] rounded-3xl max-w-sm space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-[#171E37] border border-[#303858] flex items-center justify-center mx-auto text-[#783BFF]">
                  <ImageIcon size={28} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Studio Canvas Ready</h3>
                  <p className="text-xs text-[#77809C] mt-1 leading-relaxed">
                    Set your prompt and parameters, then hit Generate to produce your 4K Ultra HD visual.
                  </p>
                </div>
                <div className="pt-2 flex items-center justify-center gap-2 text-[10px] text-[#A6ADC5] font-mono">
                  <span>Aspect: {selectedRatio}</span>
                  <span>•</span>
                  <span>Target: {selectedResolution}</span>
                </div>
              </div>
            )}

            {/* Error Notification */}
            {errorNotice && (
              <div className="w-full p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs flex items-center gap-2.5 mb-3 animate-in fade-in">
                <AlertCircle size={16} className="shrink-0 text-rose-400" />
                <span>{errorNotice}</span>
              </div>
            )}

            {/* Bottom Actions Bar */}
            <div className="w-full pt-4 border-t border-[#303858] flex items-center justify-between gap-3 shrink-0">
              <div className="text-[11px] text-[#77809C] hidden sm:flex items-center gap-1.5 font-mono">
                <kbd className="px-1.5 py-0.5 rounded bg-[#171E37] border border-[#303858] text-[10px]">Ctrl</kbd>
                <span>+</span>
                <kbd className="px-1.5 py-0.5 rounded bg-[#171E37] border border-[#303858] text-[10px]">Enter</kbd>
                <span>to generate</span>
              </div>

              <div className="flex items-center gap-2.5 ml-auto">
                {isGenerating ? (
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-4 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/60 text-rose-300 text-xs font-semibold transition-all"
                  >
                    Cancel Generation
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={!prompt.trim()}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#783BFF] to-[#9250FF] hover:brightness-110 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-glowPurple disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                  >
                    <Sparkles size={15} />
                    <span>Generate Artwork ({selectedResolution})</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
