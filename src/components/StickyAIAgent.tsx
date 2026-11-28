'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  Trash2,
  Maximize2,
  Copy,
  Check,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { speechSynthesizer } from '@/lib/voice/speech-synthesizer';
import { selectUniqueFollowUps, markQuestionSeen } from '@/lib/ai/knowledge/follow-up-engine';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: Date;
}

const STARTER_PROMPTS = [
  { label: '✨ What is Aureli Platform?', prompt: 'What is Aureli Platform and what core capabilities does it offer?' },
  { label: '⚡ Meaning & Acronym of NEXUS', prompt: 'What does the NEXUS acronym stand for and what is its core architecture?' },
  { label: '👑 Who is Sachin Sharma?', prompt: 'Who is Sachin Sharma and why did he create Aureli and NEXUS?' },
  { label: '🧠 DeepSeek-R1 GRPO Reasoning', prompt: 'How does DeepSeek-R1 GRPO eliminate the Critic model in reinforcement learning?' },
  { label: '🔐 Post-Quantum ML-KEM Standard', prompt: 'Explain NIST post-quantum ML-KEM lattice key encapsulation and its resistance to Shor algorithm.' },
  { label: '💻 Next.js 15 API Route with Zod', prompt: 'Write a complete Next.js 15 App Router API route with Zod validation and streaming.' },
];

/**
 * Strips raw markdown double-asterisks (**) and formats bullet points and numbered points cleanly.
 */
function formatCleanMessage(text: string): React.ReactNode {
  if (!text) return null;
  const parts = text.split(/(```[\s\S]*?```)/g);

  return parts.map((part, index) => {
    if (part.startsWith('```')) {
      const codeLines = part.replace(/^```[a-zA-Z0-9_-]*\n?/, '').replace(/\n?```$/, '');
      return (
        <div
          key={index}
          className="my-2 p-2.5 rounded-xl bg-[#090D1C] border border-white/[0.08] font-mono text-[11px] text-[#A5B4FC] overflow-x-auto whitespace-pre"
        >
          {codeLines}
        </div>
      );
    }

    // Clean text part: strip ** asterisks and clean up list markers
    const cleaned = part
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/^(\s*)[*-]\s+/gm, '$1• ')
      .replace(/^###+\s+(.*$)/gm, '$1');

    return (
      <span key={index} className="whitespace-pre-wrap break-words">
        {cleaned}
      </span>
    );
  });
}

export function StickyAIAgent() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am NEXUS (v1.0.0), your central autonomous AI companion inside Aureli, created by Sachin Sharma.\n\nAsk me anything about code, architecture, science, or how to build on Aureli!',
      createdAt: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<string[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const seenQuestionsRef = useRef<Set<string>>(new Set());

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      inputRef.current?.focus();
    }
  }, [isOpen, messages]);

  // Clean up speech on close
  useEffect(() => {
    if (!isOpen) {
      speechSynthesizer.stop();
      setSpeakingMsgId(null);
    }
  }, [isOpen]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMsgId(id);
    setTimeout(() => setCopiedMsgId(null), 2000);
  };

  const handleSpeak = (id: string, text: string) => {
    if (speakingMsgId === id) {
      speechSynthesizer.stop();
      setSpeakingMsgId(null);
      return;
    }
    speechSynthesizer.stop();
    setSpeakingMsgId(id);
    speechSynthesizer.speak(
      text,
      () => setSpeakingMsgId(id),
      () => setSpeakingMsgId(null),
      () => setSpeakingMsgId(null)
    );
  };

  const handleClearChat = () => {
    speechSynthesizer.stop();
    setSpeakingMsgId(null);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        content: 'Conversation cleared. How can I help you right now?',
        createdAt: new Date(),
      },
    ]);
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || isGenerating) return;

    markQuestionSeen(seenQuestionsRef.current, query);
    setFollowUps([]);
    setInput('');

    const userMsgId = `user-${Date.now()}`;
    const assistantMsgId = `asst-${Date.now()}`;

    const newMessages: Message[] = [
      ...messages,
      { id: userMsgId, role: 'user', content: query, createdAt: new Date() },
      { id: assistantMsgId, role: 'assistant', content: '', createdAt: new Date() },
    ];

    setMessages(newMessages);
    setIsGenerating(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages
            .filter((m) => m.id !== assistantMsgId)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Chat service returned ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('data: ')) {
              const dataStr = trimmed.slice(6);
              if (dataStr === '[DONE]') break;
              try {
                const parsed = JSON.parse(dataStr);
                const delta = parsed.choices?.[0]?.delta?.content || '';
                accumulated += delta;
                setMessages((prev) =>
                  prev.map((m) => (m.id === assistantMsgId ? { ...m, content: accumulated } : m))
                );
              } catch {}
            }
          }
        }
      }

      // Generate fresh, non-repeating related follow-up questions for this reply
      const nextFollowUps = selectUniqueFollowUps(
        `${query} ${accumulated}`,
        seenQuestionsRef.current,
        3
      );
      setFollowUps(nextFollowUps);

      // If speech is enabled and response is brief/conversational, auto speak
      if (voiceEnabled && accumulated.length > 0 && accumulated.length < 350) {
        handleSpeak(assistantMsgId, accumulated);
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        const errorText = 'I encountered a brief connection issue. Please ask again or launch the full workspace.';
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMsgId ? { ...m, content: errorText } : m))
        );
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  // Do not render floating widget on the full /chat workspace page to avoid UI collisions
  if (pathname === '/chat') {
    return null;
  }

  return (
    <>
      {/* 1. Global Floating Sticky Launcher Orb (Displayed only when chat is closed) */}
      {!isOpen && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center">
          {/* Floating Orb Button with Official Mascot */}
          <button
            onClick={() => setIsOpen(true)}
            aria-label="Open AI Assistant"
            className="relative w-14 h-14 rounded-2xl p-[1.5px] bg-gradient-to-tr from-[#783BFF] via-[#9333EA] to-[#38BDF8] hover:scale-110 active:scale-95 shadow-glowSubtle shadow-[#783BFF]/40 cursor-pointer flex items-center justify-center transition-all duration-300"
          >
            <div className="w-full h-full rounded-2xl bg-[#0B0F22] flex items-center justify-center relative overflow-hidden group">
              {/* Ambient inner glow */}
              <div className="absolute inset-0 bg-gradient-to-tr from-[#783BFF]/30 to-[#38BDF8]/20 opacity-0 group-hover:opacity-100 transition-opacity" />

              <div className="relative w-full h-full flex items-center justify-center p-1">
                <Image
                  src="/images/mascot/aureli-mascot.webp"
                  alt="NEXUS Robot Mascot"
                  width={44}
                  height={44}
                  priority
                  className="object-contain drop-shadow-[0_4px_12px_rgba(120,59,255,0.45)] group-hover:scale-110 group-hover:-rotate-3 transition-all duration-300 pointer-events-none select-none"
                />
                {/* Status Indicator Dot */}
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0B0F22] z-20 shadow-sm shadow-emerald-400/50 animate-pulse" />
              </div>
            </div>
          </button>
        </div>
      )}

      {/* 2. Floating In-Place AI Chat Window (Strictly bounded below the Navbar with top-20 and z-50) */}
      {isOpen && (
        <div
          className="fixed top-20 bottom-6 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[410px] max-h-[calc(100vh-6.5rem)] h-[560px] flex flex-col rounded-3xl bg-[#090D1F]/95 border border-white/[0.14] shadow-[0_25px_70px_-15px_rgba(120,59,255,0.4)] backdrop-blur-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-3.5 px-4 bg-[#10162F]/80 border-b border-white/[0.08] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#783BFF] to-[#38BDF8] p-[1.5px] shadow-sm overflow-hidden">
                <div className="w-full h-full rounded-xl bg-[#090D1C] flex items-center justify-center p-0.5">
                  <Image
                    src="/images/mascot/aureli-mascot.webp"
                    alt="NEXUS"
                    width={26}
                    height={26}
                    className="object-contain"
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-bold text-white tracking-tight">NEXUS v1.0.0</h3>
                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[9px] font-bold border border-emerald-500/25">
                    Live
                  </span>
                </div>
                <p className="text-[10px] text-[#A6ADC5]">By Sachin Sharma • Founder & CEO</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {/* Voice toggle */}
              <button
                type="button"
                onClick={() => setVoiceEnabled(!voiceEnabled)}
                title={voiceEnabled ? 'Mute AI Voice' : 'Enable AI Voice'}
                className={`p-1.5 rounded-lg text-xs transition-colors ${
                  voiceEnabled ? 'text-[#C4A3FF] hover:bg-white/[0.08]' : 'text-[#77809C] hover:bg-white/[0.08]'
                }`}
              >
                {voiceEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              </button>

              {/* Clear chat */}
              <button
                type="button"
                onClick={handleClearChat}
                title="Clear conversation"
                className="p-1.5 rounded-lg text-[#77809C] hover:text-white hover:bg-white/[0.08] transition-colors"
              >
                <Trash2 size={14} />
              </button>

              {/* Full workspace link */}
              <Link
                href="/chat"
                title="Open full workspace"
                className="p-1.5 rounded-lg text-[#77809C] hover:text-[#C4A3FF] hover:bg-white/[0.08] transition-colors"
              >
                <Maximize2 size={13} />
              </Link>

              {/* Close */}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Minimize assistant"
                className="p-1.5 rounded-lg text-[#77809C] hover:text-white hover:bg-white/[0.08] transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Conversation Body */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-6 h-6 rounded-lg bg-[#12182E] border border-[#783BFF]/40 flex items-center justify-center shrink-0 mt-0.5 overflow-hidden p-0.5 shadow-sm">
                    <Image
                      src="/images/mascot/aureli-mascot.webp"
                      alt="NEXUS"
                      width={20}
                      height={20}
                      className="object-contain"
                    />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed relative group ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-[#783BFF] to-[#9250FF] text-white shadow-md rounded-br-sm'
                      : 'bg-[#151C36] text-[#E2D4FF] border border-white/[0.08] rounded-bl-sm shadow-sm'
                  }`}
                >
                  <div className="leading-relaxed">{msg.content ? formatCleanMessage(msg.content) : isGenerating ? 'Thinking...' : null}</div>

                  {/* Message Action Strip for Assistant */}
                  {msg.role === 'assistant' && msg.content && (
                    <div className="flex items-center gap-1.5 mt-2 pt-1 border-t border-white/[0.06] text-[#77809C]">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="p-1 rounded hover:text-white hover:bg-white/[0.05] transition-colors"
                        title="Copy text"
                      >
                        {copiedMsgId === msg.id ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSpeak(msg.id, msg.content)}
                        className={`p-1 rounded transition-colors ${
                          speakingMsgId === msg.id ? 'text-[#C4A3FF] animate-pulse' : 'hover:text-white hover:bg-white/[0.05]'
                        }`}
                        title="Read aloud"
                      >
                        <Volume2 size={11} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Quick Prompt Suggestions when chat has 1 message */}
            {messages.length === 1 && (
              <div className="pt-2 space-y-1.5">
                <p className="text-[10px] font-semibold text-[#77809C] uppercase tracking-wider px-1">Quick Inquiries</p>
                <div className="grid grid-cols-1 gap-1.5">
                  {STARTER_PROMPTS.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSendMessage(item.prompt)}
                      className="w-full text-left p-2 rounded-xl bg-[#11172E] hover:bg-[#18203E] border border-white/[0.06] hover:border-[#783BFF]/40 text-[11px] text-[#C4CADF] transition-all flex items-center justify-between group"
                    >
                      <span>{item.label}</span>
                      <ArrowRight size={11} className="text-[#77809C] group-hover:text-[#C4A3FF] transition-colors" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Dynamic Non-Repeating Follow-up Inquiries after assistant replies */}
            {!isGenerating && messages.length > 1 && messages[messages.length - 1].role === 'assistant' && followUps.length > 0 && (
              <div className="pt-2 space-y-1.5 animate-in fade-in duration-200">
                <p className="text-[10px] font-semibold text-[#77809C] uppercase tracking-wider px-1 flex items-center gap-1">
                  <Sparkles size={10} className="text-[#C4A3FF]" />
                  <span>Related Inquiries</span>
                </p>
                <div className="flex flex-col gap-1.5">
                  {followUps.map((followUp, fIdx) => (
                    <button
                      key={`${followUp}-${fIdx}`}
                      type="button"
                      onClick={() => handleSendMessage(followUp)}
                      className="text-left p-2 rounded-xl bg-[#11172E] hover:bg-[#18203E] border border-white/[0.06] hover:border-[#783BFF]/40 text-[11px] text-[#C4CADF] hover:text-white transition-all flex items-center justify-between group cursor-pointer"
                    >
                      <span>{followUp}</span>
                      <ArrowRight size={10} className="text-[#77809C] group-hover:text-[#C4A3FF] transition-colors" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Footer Input */}
          <div className="p-3 bg-[#10162F]/90 border-t border-white/[0.08] shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="relative flex items-center w-full"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask NEXUS anything in English or हिंदी..."
                disabled={isGenerating}
                className="w-full bg-[#090D1C] border border-[#303858] focus:border-[#783BFF] text-white text-xs pl-3.5 pr-11 py-2.5 rounded-xl outline-none placeholder:text-[#525B7F] transition-all disabled:opacity-60 shadow-inner"
              />

              <button
                type="submit"
                disabled={!input.trim() || isGenerating}
                className={`absolute right-1.5 w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                  input.trim() && !isGenerating
                    ? 'bg-gradient-to-tr from-[#783BFF] to-[#9333EA] hover:from-[#6B2FE6] hover:to-[#7E22CE] text-white shadow-md shadow-[#783BFF]/40 hover:scale-105 active:scale-95 cursor-pointer'
                    : 'bg-white/[0.05] border border-white/[0.08] text-[#8E97B8] hover:text-white cursor-default'
                }`}
                title="Send message"
              >
                {isGenerating ? (
                  <RefreshCw size={13} className="animate-spin text-[#C4A3FF]" />
                ) : (
                  <Send size={14} className={`${input.trim() ? 'text-white' : 'text-[#8E97B8]'}`} />
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
