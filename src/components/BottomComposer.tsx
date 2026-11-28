'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Paperclip,
  Image as ImageIcon,
  FileText,
  Globe,
  Send,
  ChevronDown,
  Check,
  Square,
  X,
  FileSpreadsheet,
  FileCode,
  File,
  Mic,
  MicOff,
  Sparkles,
  Headphones,
  CheckCircle2,
} from 'lucide-react';
import { AureliLogo } from './AureliLogo';
import { speechRecognizer } from '@/lib/voice/speech-recognizer';

export interface ModelOption {
  id: string;
  name: string;
  detail: string;
  badgeType: 'claude' | 'gpt' | 'gemini' | 'llama' | 'aureli';
}

export interface AttachmentItem {
  id: string;
  name: string;
  size: number;
  type: string;
  content?: string; // Text content or base64 dataUrl
  previewUrl?: string;
  isImage?: boolean;
  base64Data?: string;
  summary?: string;
}

export const NEXUS_MODEL: ModelOption = {
  id: 'nexus-v1',
  name: 'NEXUS v1.0.0',
  detail: 'Autonomous Agentic Intelligence inside Aureli',
  badgeType: 'aureli',
};

export const COMPOSER_MODELS: ModelOption[] = [NEXUS_MODEL];

export function BottomComposer({
  input,
  setInput,
  onSend,
  onSendVoice,
  onStop,
  isGenerating,
  selectedModel,
  onSelectModel,
  onToggleWebSearch,
  isWebSearchActive = false,
  attachments = [],
  onAddAttachment,
  onRemoveAttachment,
  onOpenVoiceMode,
  onOpenImageStudio,
}: {
  input: string;
  setInput: (val: string) => void;
  onSend: () => void;
  onSendVoice?: (text: string) => void;
  onStop: () => void;
  isGenerating: boolean;
  selectedModel: ModelOption;
  onSelectModel: (model: ModelOption) => void;
  onToggleWebSearch?: () => void;
  isWebSearchActive?: boolean;
  attachments?: AttachmentItem[];
  onAddAttachment?: (item: AttachmentItem) => void;
  onRemoveAttachment?: (id: string) => void;
  onOpenVoiceMode?: () => void;
  onOpenImageStudio?: () => void;
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'listening' | 'speaking' | 'submitting'>('idle');
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);

  // Auto-resize textarea as text grows up to 140px, then enable smooth scrolling
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollH = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(Math.max(scrollH, 24), 140)}px`;
    }
  }, [input]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleVoiceSubmit = (finalText: string) => {
    setIsListening(false);
    setVoiceStatus('submitting');
    setAudioLevel(0);
    const clean = finalText.trim();
    if (!clean) {
      setVoiceStatus('idle');
      return;
    }

    setInput(clean);

    // Immediate automatic execution without requiring send button click
    if (onSendVoice) {
      onSendVoice(clean);
    } else {
      setTimeout(() => {
        onSend();
      }, 50);
    }

    setTimeout(() => {
      setVoiceStatus('idle');
    }, 600);
  };

  const handleToggleVoiceInput = () => {
    if (isListening) {
      // User tapped mic button while listening -> finalize current transcript
      const text = speechRecognizer.stopListening();
      if (text) {
        handleVoiceSubmit(text);
      } else {
        setIsListening(false);
        setVoiceStatus('idle');
        setAudioLevel(0);
      }
      return;
    }

    setVoiceNotice(null);
    setVoiceStatus('listening');

    const started = speechRecognizer.startListening(
      {
        onStart: () => {
          setIsListening(true);
          setVoiceStatus('listening');
        },
        onSpeechStart: () => {
          setVoiceStatus('speaking');
        },
        onInterimResult: (text) => {
          setInput(text);
          setVoiceStatus('speaking');
        },
        onFinalResult: (text) => {
          setInput(text);
        },
        onSpeechEnd: (finalTranscript) => {
          // Automatic search & submission on silence detection!
          handleVoiceSubmit(finalTranscript);
        },
        onAudioLevel: (lvl) => {
          setAudioLevel(lvl);
        },
        onError: (err) => {
          setIsListening(false);
          setVoiceStatus('idle');
          setAudioLevel(0);
          setVoiceNotice(err);
          setTimeout(() => setVoiceNotice(null), 4000);
        },
        onEnd: () => {
          setIsListening(false);
          setVoiceStatus('idle');
          setAudioLevel(0);
        },
      },
      {
        shortPauseMinMs: 600,
        silenceEndpointMs: 1300,
        maxDurationMs: 60000,
      }
    );

    if (!started) {
      setIsListening(false);
      setVoiceStatus('idle');
      setVoiceNotice('Microphone not available');
      setTimeout(() => setVoiceNotice(null), 3000);
    }
  };

  const handleCancelVoice = () => {
    speechRecognizer.cancelListening();
    setIsListening(false);
    setVoiceStatus('idle');
    setAudioLevel(0);
    setInput('');
  };

  const handleInsertImagePrompt = () => {
    if (!input.toLowerCase().startsWith('generate an image of')) {
      setInput('Generate an image of ');
    }
    textareaRef.current?.focus();
  };

  const handleFileProcess = async (file: File) => {
    if (!file || !onAddAttachment) return;
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/files/upload', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        onAddAttachment({
          id: data.file.id,
          name: data.file.name,
          size: data.file.size,
          type: data.file.type,
          content: data.file.content,
          previewUrl: data.file.previewUrl,
          isImage: data.file.isImage,
          base64Data: data.file.base64Data,
          summary: data.file.summary,
        });
      } else {
        const errorData = await res.json();
        alert(errorData.error || 'Failed to process file');
      }
    } catch {
      alert('Error connecting to upload service');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (imageInputRef.current) imageInputRef.current.value = '';
      if (docInputRef.current) docInputRef.current.value = '';
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const renderBadge = (badgeType: ModelOption['badgeType']) => {
    switch (badgeType) {
      case 'gemini':
        return (
          <div className="w-4 h-4 rounded-[4px] bg-gradient-to-tr from-[#1A73E8] via-[#8AB4F8] to-[#4285F4] flex items-center justify-center shrink-0 shadow-sm">
            <span className="text-[9px] font-bold text-white leading-none">G</span>
          </div>
        );
      case 'claude':
        return (
          <div className="w-4 h-4 rounded-[4px] bg-gradient-to-br from-[#D97757] to-[#C15C3D] flex items-center justify-center shrink-0 shadow-sm">
            <span className="text-[9px] font-bold text-white leading-none">C</span>
          </div>
        );
      case 'gpt':
        return (
          <div className="w-4 h-4 rounded-[4px] bg-[#10A37F] flex items-center justify-center shrink-0 shadow-sm">
            <span className="text-[8px] font-bold text-white leading-none">AI</span>
          </div>
        );
      case 'llama':
        return (
          <div className="w-4 h-4 rounded-[4px] bg-gradient-to-br from-[#0668E1] to-[#0081FB] flex items-center justify-center shrink-0 shadow-sm text-white">
            <span className="text-[10px] font-bold">∞</span>
          </div>
        );
      case 'aureli':
      default:
        return (
          <div className="w-4 h-4 rounded-[4px] bg-gradient-to-br from-[#783BFF] to-[#8E4BFF] flex items-center justify-center shrink-0">
            <AureliLogo className="w-3 h-3" />
          </div>
        );
    }
  };

  return (
    <div className="relative w-full space-y-1.5">
      {/* Hidden File Inputs */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => e.target.files?.[0] && handleFileProcess(e.target.files[0])}
        accept=".pdf,.docx,.txt,.csv,.xlsx,.json,.js,.ts,.py,.md"
        className="hidden"
      />
      <input
        type="file"
        ref={imageInputRef}
        onChange={(e) => e.target.files?.[0] && handleFileProcess(e.target.files[0])}
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
      />
      <input
        type="file"
        ref={docInputRef}
        onChange={(e) => e.target.files?.[0] && handleFileProcess(e.target.files[0])}
        accept=".pdf,.docx,.txt,.csv,.json"
        className="hidden"
      />

      {/* Voice notice / status badge */}
      {voiceNotice && (
        <div className="text-[11px] text-amber-300 bg-amber-950/70 border border-amber-800/70 px-3 py-1 rounded-full w-max mx-auto shadow-sm animate-in fade-in">
          {voiceNotice}
        </div>
      )}

      {/* Attachment Preview Chips */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 px-3">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#171E37] border border-[#783BFF]/50 text-white text-[11px] shadow-sm animate-in fade-in"
            >
              {att.isImage ? (
                <ImageIcon size={12} className="text-[#C4A3FF]" />
              ) : att.name.endsWith('.csv') || att.name.endsWith('.xlsx') ? (
                <FileSpreadsheet size={12} className="text-[#10D99A]" />
              ) : att.name.endsWith('.js') || att.name.endsWith('.ts') || att.name.endsWith('.py') ? (
                <FileCode size={12} className="text-amber-400" />
              ) : (
                <File size={12} className="text-[#C4A3FF]" />
              )}
              <span className="max-w-[150px] truncate font-medium">{att.name}</span>
              <span className="text-[9px] text-[#77809C]">({formatSize(att.size)})</span>
              {onRemoveAttachment && (
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(att.id)}
                  className="p-0.5 rounded-full hover:bg-white/[0.1] text-[#77809C] hover:text-white transition-colors"
                >
                  <X size={11} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Rounded Chat Composer Container (auto-expands for multiline) */}
      <div
        className={`flex items-end glass-card-elevated px-3.5 py-1.5 shadow-composer transition-all duration-200 ${
          input.includes('\n') || input.length > 80 ? 'rounded-2xl' : 'rounded-full'
        } ${
          isListening
            ? 'border-[#783BFF] ring-2 ring-[#783BFF]/50 bg-[#1A193E] shadow-[0_0_20px_rgba(120,59,255,0.25)]'
            : 'border-[#303858] focus-within:border-[#783BFF]/60'
        }`}
      >
        {/* LEFT SIDE: Attachment & Multimodal Tools */}
        <div className="flex items-center gap-1 sm:gap-1.5 text-[#A6ADC5] shrink-0 mr-1.5 pb-1">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading || isListening}
            className="p-1 rounded-full hover:text-white hover:bg-white/[0.06] transition-colors disabled:opacity-40"
            title="Attach file (PDF, DOCX, CSV, Excel, Code, etc.)"
          >
            <Paperclip size={16} />
          </button>

          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            disabled={isUploading || isListening}
            className="p-1 rounded-full hover:text-white hover:bg-white/[0.06] transition-colors disabled:opacity-40"
            title="Upload image (JPG, PNG, WebP)"
          >
            <ImageIcon size={16} />
          </button>

          <button
            type="button"
            onClick={() => docInputRef.current?.click()}
            disabled={isUploading || isListening}
            className="p-1 rounded-full hover:text-white hover:bg-white/[0.06] transition-colors disabled:opacity-40"
            title="Upload document (PDF, Word, Spreadsheet)"
          >
            <FileText size={16} />
          </button>

          <button
            type="button"
            onClick={onToggleWebSearch}
            className={`p-1 rounded-full transition-colors ${
              isWebSearchActive ? 'text-[#783BFF] bg-[#783BFF]/10' : 'hover:text-white hover:bg-white/[0.06]'
            }`}
            title="Web search (auto-triggers if spoken request is a search)"
          >
            <Globe size={16} />
          </button>

          {/* AI Image Generation Trigger */}
          <button
            type="button"
            onClick={onOpenImageStudio || handleInsertImagePrompt}
            disabled={isListening}
            className="p-1 rounded-full hover:text-[#C4A3FF] hover:bg-[#783BFF]/10 transition-colors disabled:opacity-40"
            title="Open AI Image Studio (Ultra HD 4K)"
          >
            <Sparkles size={16} className="text-[#C4A3FF]" />
          </button>

          {isUploading && (
            <span className="text-[10px] text-[#C4A3FF] animate-pulse font-medium ml-1">
              Extracting...
            </span>
          )}

          {/* Vertical Separator */}
          <div className="w-[1px] h-4 bg-[#303858] mx-0.5 hidden sm:block self-center mb-1" />
        </div>

        {/* CENTER: Textarea (Multiline-capable with Shift+Enter) or Live Audio Waves */}
        <div className="flex-1 flex items-center min-w-0 px-2 py-0.5">
          {isListening ? (
            <div className="flex items-center gap-2 w-full py-1">
              {/* Responsive Audio Waveform Animation Driven by Real-Time VAD Level */}
              <div className="flex items-center gap-1 shrink-0 px-1">
                <span
                  style={{ height: `${Math.max(8, Math.min(24, 8 + audioLevel * 36))}px` }}
                  className="w-1 bg-[#C4A3FF] rounded-full transition-all duration-75"
                />
                <span
                  style={{ height: `${Math.max(12, Math.min(30, 12 + audioLevel * 48))}px` }}
                  className="w-1 bg-[#783BFF] rounded-full transition-all duration-75"
                />
                <span
                  style={{ height: `${Math.max(16, Math.min(36, 16 + audioLevel * 56))}px` }}
                  className="w-1 bg-[#9250FF] rounded-full transition-all duration-75"
                />
                <span
                  style={{ height: `${Math.max(10, Math.min(26, 10 + audioLevel * 40))}px` }}
                  className="w-1 bg-[#C4A3FF] rounded-full transition-all duration-75"
                />
              </div>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Listening... Speak your query, pause to auto-search"
                className="w-full bg-transparent text-xs sm:text-sm text-[#F8F7FF] placeholder:text-[#C4A3FF] outline-none"
              />

              {/* Status pill inside composer */}
              <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#783BFF]/20 text-[10px] text-[#C4A3FF] shrink-0 font-mono">
                {voiceStatus === 'speaking' ? 'User speaking' : 'Listening (auto-submits)'}
              </span>

              {/* Cancel Button */}
              <button
                type="button"
                onClick={handleCancelVoice}
                className="p-1 rounded-full text-[#A6ADC5] hover:text-white hover:bg-white/[0.08] transition-colors shrink-0"
                title="Cancel voice input"
              >
                <X size={14} />
              </button>

              {/* Done / Submit Now Checkmark */}
              {input.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    const text = speechRecognizer.stopListening();
                    handleVoiceSubmit(text || input);
                  }}
                  className="p-1 rounded-full text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/20 transition-colors shrink-0"
                  title="Submit now without waiting for silence"
                >
                  <CheckCircle2 size={16} />
                </button>
              )}
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  if ((e.nativeEvent as any).isComposing) return;
                  e.preventDefault();
                  if ((input.trim() || attachments.length > 0) && !isGenerating) {
                    onSend();
                  }
                }
              }}
              placeholder="Ask NEXUS anything or say 'Search for latest AI news' (Shift+Enter for new line)..."
              className="w-full bg-transparent border-0 text-xs sm:text-sm text-[#F8F7FF] placeholder:text-[#77809C] outline-none focus:outline-none focus-visible:outline-none focus:ring-0 resize-none overflow-y-auto scrollbar-thin py-1 leading-5"
            />
          )}
        </div>

        {/* RIGHT SIDE:
            1. Microphone button (Live STT with silence auto-submit)
            2. Real-Time Conversational Voice Mode button
            3. Selected AI Model Dropdown
            4. Send / Stop Button */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-1.5 pb-1" ref={dropdownRef}>
          {/* Microphone Button (Speech to Text with Dynamic Ripple Halo) */}
          <div className="relative flex items-center justify-center">
            {isListening && (
              <span
                style={{
                  transform: `scale(${1.15 + audioLevel * 1.5})`,
                  opacity: Math.max(0.35, Math.min(0.9, 0.35 + audioLevel * 0.8)),
                }}
                className="absolute inset-0 rounded-full bg-rose-500/35 animate-ping pointer-events-none transition-transform duration-75"
              />
            )}
            <button
              type="button"
              onClick={handleToggleVoiceInput}
              className={`relative z-10 p-1.5 rounded-full transition-all ${
                isListening
                  ? 'bg-rose-500 text-white animate-pulse shadow-[0_0_16px_rgba(244,63,94,0.8)]'
                  : 'text-[#A6ADC5] hover:text-white hover:bg-white/[0.06]'
              }`}
              title={
                isListening
                  ? 'Listening to speech... click to finish early'
                  : 'Activate hands-free voice input (auto-submits on silence)'
              }
            >
              {isListening ? <MicOff size={16} /> : <Mic size={16} />}
            </button>
          </div>

          {/* Real-Time Voice Conversation Mode (Orb overlay) */}
          {onOpenVoiceMode && (
            <button
              type="button"
              onClick={onOpenVoiceMode}
              className="p-1.5 rounded-full text-[#C4A3FF] hover:text-white hover:bg-[#783BFF]/20 border border-[#783BFF]/30 transition-all shadow-sm"
              title="Full-Screen Conversational Voice Assistant"
            >
              <Headphones size={15} />
            </button>
          )}

          {/* NEXUS v1.0.0 Single Agent Identity Badge */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#783BFF]/15 border border-[#783BFF]/35 text-[11px] text-[#F8F7FF] shadow-sm select-none">
            <Sparkles size={12} className="text-[#C4A3FF]" />
            <span className="font-semibold text-white tracking-wide">NEXUS</span>
            <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-[#783BFF]/30 font-bold text-[#C4A3FF] border border-[#783BFF]/40">
              v1.0.0
            </span>
          </div>

          {/* Send / Stop Button */}
          {isGenerating ? (
            <button
              type="button"
              onClick={onStop}
              className="w-8 h-8 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center transition-all shadow-[0_0_12px_rgba(225,29,72,0.4)]"
              title="Stop generation"
            >
              <Square size={13} fill="currentColor" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSend}
              disabled={!input.trim() && attachments.length === 0}
              className="w-8 h-8 rounded-full bg-[#783BFF] hover:bg-[#9250FF] text-white flex items-center justify-center transition-all disabled:opacity-40 disabled:hover:bg-[#783BFF] shadow-[0_0_12px_rgba(120,59,255,0.4)]"
              title="Send message"
            >
              <Send size={14} className="ml-0.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
