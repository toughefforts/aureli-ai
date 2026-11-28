'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  X,
  Sparkles,
  StopCircle,
  RefreshCw,
  Image as ImageIcon,
  Globe,
  Radio,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { speechRecognizer } from '@/lib/voice/speech-recognizer';
import { speechSynthesizer } from '@/lib/voice/speech-synthesizer';
import { detectUserIntent } from '@/lib/ai/router/intent-detector';
import { GeneratedImageData } from './GeneratedImageCard';

export type VoiceAssistantStatus =
  | 'idle'
  | 'listening'
  | 'user_speaking'
  | 'processing'
  | 'searching'
  | 'ai_thinking'
  | 'speaking'
  | 'error';

interface VoiceModeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendMessage: (text: string) => Promise<string | void>;
  onExecuteVoiceCommand?: (action: string) => void;
  selectedModelName: string;
  activeImage?: GeneratedImageData | null;
}

export function VoiceModeModal({
  isOpen,
  onClose,
  onSendMessage,
  onExecuteVoiceCommand,
  selectedModelName,
  activeImage,
}: VoiceModeModalProps) {
  const [status, setStatus] = useState<VoiceAssistantStatus>('idle');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [aiSpokenText, setAiSpokenText] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [language, setLanguage] = useState<'en-US' | 'hi-IN'>('en-US');
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0); // 0.0 to 1.0 from VAD
  const [searchTopic, setSearchTopic] = useState<string | null>(null);

  const isComponentActiveRef = useRef(false);
  const hasSpokenTurnInFlight = useRef(false);

  useEffect(() => {
    isComponentActiveRef.current = isOpen;
    if (isOpen) {
      setErrorNotice(null);
      setSearchTopic(null);
      startTurnListening();
    } else {
      cleanupAll();
    }

    return () => {
      isComponentActiveRef.current = false;
      cleanupAll();
    };
  }, [isOpen]);

  const cleanupAll = () => {
    speechSynthesizer.stop();
    speechRecognizer.cancelListening();
    setStatus('idle');
    setAudioLevel(0);
    hasSpokenTurnInFlight.current = false;
  };

  const startTurnListening = () => {
    if (!isComponentActiveRef.current || isMuted) return;

    speechSynthesizer.stop();
    hasSpokenTurnInFlight.current = false;
    setStatus('listening');
    setLiveTranscript('');
    setSearchTopic(null);
    setErrorNotice(null);

    speechRecognizer.setLanguage(language);

    const started = speechRecognizer.startListening(
      {
        onStart: () => {
          if (!isComponentActiveRef.current) return;
          setStatus('listening');
        },
        onSpeechStart: () => {
          if (!isComponentActiveRef.current) return;
          setStatus('user_speaking');
        },
        onInterimResult: (text) => {
          if (!isComponentActiveRef.current) return;
          setLiveTranscript(text);
          if (status !== 'user_speaking') {
            setStatus('user_speaking');
          }
        },
        onFinalResult: (finalText) => {
          if (!isComponentActiveRef.current) return;
          setLiveTranscript(finalText);
        },
        onSpeechEnd: (finalTranscript) => {
          if (!isComponentActiveRef.current) return;
          if (finalTranscript.trim() && !hasSpokenTurnInFlight.current) {
            hasSpokenTurnInFlight.current = true;
            handleUserSpokenTurn(finalTranscript.trim());
          }
        },
        onAudioLevel: (lvl) => {
          if (!isComponentActiveRef.current) return;
          setAudioLevel(lvl);
        },
        onError: (err) => {
          if (!isComponentActiveRef.current) return;
          setErrorNotice(err);
          setStatus('error');
        },
        onEnd: () => {
          if (!isComponentActiveRef.current) return;
          if (!hasSpokenTurnInFlight.current && status === 'listening') {
            // Restart listening if ended naturally without submission
            setTimeout(() => {
              if (isComponentActiveRef.current && (status === 'listening' || status === 'user_speaking')) {
                startTurnListening();
              }
            }, 500);
          }
        },
      },
      {
        shortPauseMinMs: 600,
        silenceEndpointMs: 1300,
        maxDurationMs: 60000,
        language,
      }
    );

    if (!started) {
      setStatus('error');
      setErrorNotice('Could not start microphone.');
    }
  };

  const handleUserSpokenTurn = async (spokenText: string) => {
    if (!spokenText.trim()) {
      startTurnListening();
      return;
    }

    speechRecognizer.stopListening();
    setErrorNotice(null);

    // Detect user intent with active image awareness
    const intent = detectUserIntent(spokenText, false, !!activeImage);

    // 1. Direct Voice Actions
    if (intent.type === 'VOICE_ACTION') {
      if (intent.action === 'STOP_SPEAKING' || intent.action === 'STOP_GENERATION') {
        speechSynthesizer.stop();
        startTurnListening();
        return;
      }

      if (intent.action === 'DOWNLOAD_IMAGE' && activeImage) {
        if (onExecuteVoiceCommand) onExecuteVoiceCommand('DOWNLOAD_IMAGE');
        const speakText = 'Downloading your high-resolution Aureli-branded image now.';
        setAiSpokenText(speakText);
        setStatus('speaking');
        speechSynthesizer.speak(speakText, undefined, () => {
          if (isComponentActiveRef.current) startTurnListening();
        });
        return;
      }

      if (onExecuteVoiceCommand) {
        onExecuteVoiceCommand(intent.action);
        setAiSpokenText(intent.feedback);
        setStatus('speaking');
        speechSynthesizer.speak(intent.feedback, undefined, () => {
          if (
            intent.action === 'NEW_CHAT' ||
            intent.action === 'OPEN_SETTINGS' ||
            intent.action === 'OPEN_IMAGE_GENERATION' ||
            intent.action === 'OPEN_PROFILE' ||
            intent.action === 'OPEN_HISTORY'
          ) {
            onClose();
          } else if (isComponentActiveRef.current) {
            startTurnListening();
          }
        });
        return;
      }
    }

    // 2. Web Search Intent vs AI Thinking
    if (intent.type === 'WEB_SEARCH') {
      setStatus('searching');
      setSearchTopic(intent.query || spokenText);
    } else {
      setStatus('ai_thinking');
      setSearchTopic(null);
    }

    try {
      const response = await onSendMessage(spokenText);
      const textToSpeak = typeof response === 'string' && response.trim()
        ? response
        : 'I have processed your request.';

      setAiSpokenText(textToSpeak);

      if (!isComponentActiveRef.current) return;

      setStatus('speaking');
      speechSynthesizer.speak(
        textToSpeak,
        () => {
          if (isComponentActiveRef.current) setStatus('speaking');
        },
        () => {
          // Automatic hands-free continuous interaction: listen for follow-up!
          if (isComponentActiveRef.current) {
            startTurnListening();
          }
        },
        () => {
          if (isComponentActiveRef.current) {
            startTurnListening();
          }
        }
      );
    } catch (err: any) {
      setErrorNotice(err.message || 'Failed to process voice request');
      setStatus('error');
      setTimeout(() => {
        if (isComponentActiveRef.current) startTurnListening();
      }, 3000);
    }
  };

  const handleInterrupt = () => {
    speechSynthesizer.stop();
    speechRecognizer.cancelListening();
    startTurnListening();
  };

  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      startTurnListening();
    } else {
      setIsMuted(true);
      speechRecognizer.cancelListening();
      speechSynthesizer.stop();
      setStatus('idle');
    }
  };

  const handleManualDone = () => {
    const text = speechRecognizer.stopListening();
    if (text) {
      handleUserSpokenTurn(text);
    }
  };

  if (!isOpen) return null;

  // Waveform heights based on real-time audioLevel
  const barHeights = [
    Math.max(12, Math.min(48, 14 + audioLevel * 70)),
    Math.max(16, Math.min(64, 20 + audioLevel * 100)),
    Math.max(22, Math.min(80, 26 + audioLevel * 120)),
    Math.max(14, Math.min(56, 18 + audioLevel * 85)),
    Math.max(10, Math.min(40, 12 + audioLevel * 60)),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090D1C]/92 backdrop-blur-2xl animate-in fade-in duration-200 p-4">
      {/* Background ambient lighting */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-gradient-to-tr from-[#783BFF]/25 via-[#9250FF]/15 to-transparent rounded-full blur-[110px] transition-all duration-700"
          style={{
            transform: `translate(-50%, -50%) scale(${1 + audioLevel * 0.4})`,
            opacity: status === 'user_speaking' || status === 'listening' ? 0.9 : 0.4,
          }}
        />
      </div>

      {/* Main Container */}
      <div className="relative w-full max-w-xl h-[85vh] max-h-[680px] flex flex-col justify-between items-center p-6 sm:p-8 bg-[#10162B]/90 border border-[#303858] rounded-3xl shadow-2xl backdrop-blur-md">
        {/* Top Header */}
        <div className="w-full flex items-center justify-between z-10 gap-2">
          <div className="flex items-center gap-2">
            <div
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                status === 'user_speaking'
                  ? 'bg-rose-400 animate-ping'
                  : status === 'searching'
                  ? 'bg-sky-400 animate-pulse'
                  : status === 'ai_thinking'
                  ? 'bg-[#C4A3FF] animate-pulse'
                  : status === 'speaking'
                  ? 'bg-emerald-400 animate-pulse'
                  : 'bg-emerald-500'
              }`}
            />
            <span className="text-xs sm:text-sm font-semibold text-white tracking-wide truncate">
              Aureli Hands-Free Voice
            </span>
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-[#783BFF]/20 border border-[#783BFF]/40 text-[10px] font-mono text-[#C4A3FF]">
              {selectedModelName}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Active Image Indicator Pill if contextual */}
            {activeImage && (
              <span className="hidden sm:flex px-2 py-0.5 rounded-full bg-[#171E37] border border-[#783BFF]/40 text-[10px] text-[#C4A3FF] items-center gap-1">
                <ImageIcon size={10} /> Image Context
              </span>
            )}

            {/* Language Selector */}
            <select
              value={language}
              onChange={(e) => {
                const lang = e.target.value as 'en-US' | 'hi-IN';
                setLanguage(lang);
                speechRecognizer.setLanguage(lang);
                if (status === 'listening' || status === 'user_speaking') {
                  startTurnListening();
                }
              }}
              className="bg-[#171E37] border border-[#303858] rounded-lg px-2.5 py-1 text-xs text-[#C4A3FF] outline-none hover:border-[#783BFF]/50 transition-colors"
            >
              <option value="en-US">English (US)</option>
              <option value="hi-IN">Hindi / Hinglish</option>
            </select>

            <button
              onClick={() => {
                cleanupAll();
                onClose();
              }}
              className="p-1.5 rounded-full hover:bg-white/[0.08] text-[#A6ADC5] hover:text-white transition-colors"
              title="Close voice mode"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Center: Holographic Soundwave Orb */}
        <div className="relative flex flex-col items-center justify-center my-auto w-full">
          {/* Outer Pulsing Rings responding to audio level & status */}
          <div
            className={`absolute w-64 h-64 rounded-full border transition-all duration-300 ${
              status === 'user_speaking'
                ? 'scale-125 border-[#9250FF]/60 animate-ping'
                : status === 'listening'
                ? 'scale-110 border-[#783BFF]/40 animate-pulse'
                : status === 'searching'
                ? 'scale-115 border-sky-400/50 animate-pulse'
                : status === 'speaking'
                ? 'scale-110 border-indigo-400/50 animate-pulse'
                : 'scale-90 opacity-30 border-[#303858]'
            }`}
          />
          <div
            className={`absolute w-52 h-52 rounded-full bg-gradient-to-tr from-[#783BFF]/20 to-[#9250FF]/30 blur-md transition-transform duration-300 ${
              status === 'user_speaking'
                ? 'scale-115'
                : status === 'listening'
                ? 'scale-105'
                : 'scale-95'
            }`}
          />

          {/* Central Glowing Orb */}
          <div
            onClick={status === 'speaking' ? handleInterrupt : undefined}
            className={`relative w-36 h-36 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 ${
              status === 'speaking' ? 'cursor-pointer' : ''
            } ${
              status === 'user_speaking'
                ? 'bg-gradient-to-br from-[#783BFF] via-[#9250FF] to-[#6020E0] shadow-[0_0_60px_rgba(120,59,255,0.8)] scale-105'
                : status === 'listening'
                ? 'bg-gradient-to-br from-[#4E22A8] via-[#783BFF] to-[#3B1578] shadow-[0_0_40px_rgba(120,59,255,0.4)]'
                : status === 'searching'
                ? 'bg-gradient-to-br from-[#0284C7] via-[#38BDF8] to-[#1E40AF] shadow-[0_0_50px_rgba(56,189,248,0.6)] animate-pulse'
                : status === 'ai_thinking'
                ? 'bg-gradient-to-br from-[#4E22A8] via-[#783BFF] to-[#1E1442] shadow-[0_0_40px_rgba(120,59,255,0.4)] animate-spin duration-3000'
                : status === 'speaking'
                ? 'bg-gradient-to-br from-[#9250FF] via-[#783BFF] to-[#3B82F6] shadow-[0_0_50px_rgba(146,80,255,0.6)]'
                : 'bg-gradient-to-br from-[#1C2548] to-[#171D36] border border-[#303858]'
            }`}
          >
            {/* Live Audio Level Waveform when user is speaking */}
            {status === 'user_speaking' && (
              <div className="flex items-center gap-1.5 h-16">
                {barHeights.map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${h}px` }}
                    className="w-1.5 bg-white rounded-full transition-all duration-100 shadow-sm"
                  />
                ))}
              </div>
            )}

            {/* Waiting for voice */}
            {status === 'listening' && (
              <div className="flex flex-col items-center justify-center">
                <Radio size={36} className="text-white animate-pulse" />
              </div>
            )}

            {/* Live Search Active */}
            {status === 'searching' && (
              <div className="flex flex-col items-center justify-center">
                <Globe size={40} className="text-white animate-spin duration-3000" />
              </div>
            )}

            {/* AI Reasoning */}
            {status === 'ai_thinking' && (
              <Sparkles size={36} className="text-white animate-pulse" />
            )}

            {/* Aureli Speaking */}
            {status === 'speaking' && (
              <Volume2 size={40} className="text-white animate-pulse" />
            )}

            {/* Idle or Error */}
            {(status === 'idle' || status === 'error') && (
              <Mic size={36} className="text-[#A6ADC5]" />
            )}
          </div>

          {/* Status Label */}
          <div className="mt-8 text-center px-4">
            <div className="text-xs uppercase tracking-widest font-mono text-[#C4A3FF] font-semibold flex items-center justify-center gap-2">
              {status === 'listening' && (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  Listening... Speak naturally
                </>
              )}
              {status === 'user_speaking' && (
                <>
                  <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping" />
                  Speech detected... pause to auto-search
                </>
              )}
              {status === 'searching' && (
                <>
                  <Globe size={14} className="text-sky-400 animate-spin" />
                  Searching web for results...
                </>
              )}
              {status === 'ai_thinking' && 'Aureli is reasoning...'}
              {status === 'speaking' && 'Speaking (Tap orb to interrupt)'}
              {status === 'idle' && (isMuted ? 'Microphone Muted' : 'Ready')}
              {status === 'error' && 'Microphone issue encountered'}
            </div>

            {searchTopic && status === 'searching' && (
              <div className="mt-2 text-xs text-sky-300 font-mono bg-sky-950/50 border border-sky-800/60 px-3 py-1 rounded-full inline-block truncate max-w-sm">
                Query: &quot;{searchTopic}&quot;
              </div>
            )}
          </div>

          {errorNotice && (
            <div className="mt-3 text-xs text-rose-300 bg-rose-950/60 border border-rose-800/60 px-3 py-1.5 rounded-lg max-w-sm text-center flex items-center gap-2">
              <AlertTriangle size={14} className="shrink-0 text-rose-400" />
              <span>{errorNotice}</span>
            </div>
          )}
        </div>

        {/* Live Subtitle Transcript Display */}
        <div className="w-full bg-[#171E37]/75 border border-[#303858]/80 rounded-2xl p-4 min-h-[96px] max-h-[140px] overflow-y-auto mb-4">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#77809C] mb-1 flex items-center justify-between">
            <span>{status === 'speaking' ? 'Aureli' : 'You (Live Transcription)'}</span>
            {(status === 'user_speaking' || status === 'listening') && liveTranscript && (
              <span className="text-[10px] text-[#C4A3FF] font-sans lowercase">
                • auto-submits on silence
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#F8F7FF] leading-relaxed">
            {status === 'speaking'
              ? aiSpokenText || 'Speaking response...'
              : liveTranscript || (status === 'listening' ? 'Listening for your voice... Say "Search for the latest AI news"' : 'Press un-mute or speak')}
          </p>
        </div>

        {/* Bottom Control Bar */}
        <div className="w-full flex items-center justify-center gap-4 z-10">
          <button
            onClick={toggleMute}
            className={`p-3.5 rounded-full transition-all border ${
              isMuted
                ? 'bg-rose-500/20 border-rose-500/50 text-rose-400'
                : 'bg-[#171E37] border-[#303858] text-white hover:border-[#783BFF]'
            }`}
            title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
          >
            {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
          </button>

          {/* Manual Done / Submit Now button if user doesn't want to wait for 1.3s silence */}
          {(status === 'listening' || status === 'user_speaking') && liveTranscript && (
            <button
              onClick={handleManualDone}
              className="px-4 py-2.5 rounded-full bg-[#783BFF] hover:bg-[#9250FF] text-white text-xs font-medium flex items-center gap-2 transition-all shadow-md shadow-[#783BFF]/30"
              title="Submit transcript immediately without waiting for silence"
            >
              <CheckCircle2 size={16} />
              <span>Submit Now</span>
            </button>
          )}

          {status === 'speaking' && (
            <button
              onClick={handleInterrupt}
              className="px-4 py-2.5 rounded-full bg-indigo-600/30 border border-indigo-500 text-indigo-200 text-xs font-medium flex items-center gap-2 hover:bg-indigo-600/50 transition-all shadow-md"
            >
              <StopCircle size={16} />
              <span>Interrupt & Speak</span>
            </button>
          )}

          <button
            onClick={() => {
              speechSynthesizer.stop();
              startTurnListening();
            }}
            className="p-3.5 rounded-full bg-[#171E37] border border-[#303858] text-[#A6ADC5] hover:text-white hover:border-[#783BFF] transition-all"
            title="Reset turn / restart listening"
          >
            <RefreshCw size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
