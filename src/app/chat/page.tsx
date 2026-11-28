'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  Search, Bell, Sparkles, MessageSquare, Compass, Folder, LayoutGrid, Clock, Settings,
  Crown, ChevronRight, Globe, Plus, Code2, ArrowRight,
  ExternalLink, Play, Volume2, VolumeX, Headphones, Menu, X, AlertCircle, RefreshCw,
  Check, LayoutDashboard, ThumbsUp, ThumbsDown, ArrowDown
} from 'lucide-react';
import { AureliLogo } from '@/components/AureliLogo';
import { Mascot } from '@/components/Mascot';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import { BottomComposer, COMPOSER_MODELS, ModelOption, AttachmentItem } from '@/components/BottomComposer';
import type { SavedSnippet } from '@/components/LibraryView';
import type { ChatSession } from '@/components/HistoryDrawer';
import { GeneratedImageCard, GeneratedImageData } from '@/components/GeneratedImageCard';
import { speechSynthesizer } from '@/lib/voice/speech-synthesizer';
import { detectUserIntent } from '@/lib/ai/router/intent-detector';
import { generateDynamicNextSteps } from '@/lib/ai/knowledge/follow-up-engine';
import { ImageAspectRatio, ImageResolutionLevel, ImageStylePreset } from '@/lib/ai/images/image-generator';
import { animateMessageBubble } from '@/lib/animations/gsap-utils';

// Lazy-load heavy secondary views & modals so /chat mounts instantly
const ExploreView = dynamic(() => import('@/components/ExploreView').then((m) => m.ExploreView), { ssr: false });
const LibraryView = dynamic(() => import('@/components/LibraryView').then((m) => m.LibraryView), { ssr: false });
const ToolsView = dynamic(() => import('@/components/ToolsView').then((m) => m.ToolsView), { ssr: false });
const HistoryDrawer = dynamic(() => import('@/components/HistoryDrawer').then((m) => m.HistoryDrawer), { ssr: false });
const SettingsModal = dynamic(() => import('@/components/SettingsModal').then((m) => m.SettingsModal), { ssr: false });
const ImageGenerationModal = dynamic(() => import('@/components/ImageGenerationModal').then((m) => m.ImageGenerationModal), { ssr: false });
const VoiceModeModal = dynamic(() => import('@/components/VoiceModeModal').then((m) => m.VoiceModeModal), { ssr: false });

interface MessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  modelUsed?: string;
  isCodeSolution?: boolean;
  codeSnippet?: string;
  codeLanguage?: string;
  isWebSearch?: boolean;
  searchProvider?: string;
  searchSources?: Array<{ title: string; url: string; source: string; snippet?: string }>;
  isIncomplete?: boolean;
  generatedImage?: GeneratedImageData;
  isImageGenerating?: boolean;
  imageGenerationState?: 'initializing' | 'generating' | 'processing' | 'saving' | 'ready' | 'failed';
  imagePrompt?: string;
  imageOptions?: {
    style?: string;
    aspectRatio?: string;
    resolution?: string;
  };
  imageError?: string;
}

export default function AureliApp() {
  const [activeNav, setActiveNav] = useState<'Chat' | 'Explore' | 'Library' | 'Tools' | 'History' | 'Settings'>('Chat');
  const [selectedModel, setSelectedModel] = useState<ModelOption>(COMPOSER_MODELS[0]); // Gemini 3.1 default
  const [inputPrompt, setInputPrompt] = useState('');
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [voiceModeOpen, setVoiceModeOpen] = useState(false);
  const [imageStudioOpen, setImageStudioOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lastGeneratedImage, setLastGeneratedImage] = useState<GeneratedImageData | null>(null);
  const [currentlySpeakingMsgId, setCurrentlySpeakingMsgId] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [webSearchActive, setWebSearchActive] = useState(false);
  const [userName, setUserName] = useState<string>('Sarah Chen');
  const [userEmail, setUserEmail] = useState<string>('sarah.chen@aureli.ai');
  const [userAvatar, setUserAvatar] = useState<string>('/images/profiles/default-avatar.webp');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [feedbackState, setFeedbackState] = useState<Record<string, 'thumbs_up' | 'thumbs_down'>>({});

  // Persistence
  const [history, setHistory] = useState<ChatSession[]>([]);
  const [library, setLibrary] = useState<SavedSnippet[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>(`session-${Date.now()}`);

  const chatScrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [isUserScrolledUp, setIsUserScrolledUp] = useState(false);
  const scrollRafRef = useRef<number | null>(null);
  const seenNextStepsRef = useRef<Set<string>>(new Set());
  const [nextStepsByMsgId, setNextStepsByMsgId] = useState<Record<string, string[]>>({});

  // Generate unique, context-aware Next-Step Command chips when an AI response completes
  useEffect(() => {
    if (isGenerating || messages.length === 0) return;
    const lastMsg = messages[messages.length - 1];
    if (lastMsg.role !== 'assistant' || lastMsg.content.trim().length < 30) return;
    if (nextStepsByMsgId[lastMsg.id]) return;

    const prevUserMsg = [...messages].slice(0, -1).reverse().find((m) => m.role === 'user');
    const commands = generateDynamicNextSteps(
      prevUserMsg?.content || '',
      lastMsg.content,
      seenNextStepsRef.current,
      3
    );
    if (commands.length > 0) {
      setNextStepsByMsgId((prev) => ({ ...prev, [lastMsg.id]: commands }));
    }
  }, [messages, isGenerating, nextStepsByMsgId]);

  const handleChatScroll = () => {
    const el = chatScrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setIsUserScrolledUp(distanceFromBottom > 110);
  };

  const jumpToLatest = () => {
    const el = chatScrollRef.current;
    if (!el) return;
    setIsUserScrolledUp(false);
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  };

  // Intelligent rAF-throttled Auto-scroll: follows streamed tokens only when user hasn't scrolled up
  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el || isUserScrolledUp) return;

    if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
    scrollRafRef.current = requestAnimationFrame(() => {
      if (chatScrollRef.current) {
        chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
      }
    });

    return () => {
      if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
    };
  }, [messages, isGenerating, isUserScrolledUp]);

  // Load from DB and LocalStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedLib = localStorage.getItem('aureli_saved_library');
      if (savedLib) {
        try { setLibrary(JSON.parse(savedLib)); } catch {}
      }
      const savedAvatar = localStorage.getItem('aureli_user_avatar');
      if (savedAvatar) {
        setUserAvatar(savedAvatar);
      }
      const savedName = localStorage.getItem('aureli_user_name');
      if (savedName) {
        setUserName(savedName);
      }
      const savedEmail = localStorage.getItem('aureli_user_email');
      if (savedEmail) {
        setUserEmail(savedEmail);
      }
    }

    // Fetch user profile from MySQL backend
    const fetchProfile = async () => {
      try {
        const res = await fetch('/api/profile');
        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            if (data.user.name) {
              setUserName(data.user.name);
              localStorage.setItem('aureli_user_name', data.user.name);
            }
            if (data.user.email) {
              setUserEmail(data.user.email);
              localStorage.setItem('aureli_user_email', data.user.email);
            }
            if (data.user.avatar) {
              setUserAvatar(data.user.avatar);
              localStorage.setItem('aureli_user_avatar', data.user.avatar);
            }
          }
        }
      } catch {}
    };

    fetchProfile();

    // Fetch persistent conversation history from MySQL backend
    const fetchHistory = async () => {
      try {
        const res = await fetch('/api/conversations');
        if (res.ok) {
          const data = await res.json();
          if (data.conversations && data.conversations.length > 0) {
            const formatted: ChatSession[] = data.conversations.map((c: any) => ({
              id: c.id,
              title: c.title,
              preview: c.lastMessage || 'Conversation archive',
              model: c.model || 'Gemini 3.1',
              date: new Date(c.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' }),
              rawDate: c.updatedAt,
              messagesCount: 2,
            }));
            setHistory(formatted);
            return;
          }
        }
      } catch {}

      // Fallback to localStorage if MySQL offline
      if (typeof window !== 'undefined') {
        const savedHistory = localStorage.getItem('aureli_chat_sessions');
        if (savedHistory) {
          try { setHistory(JSON.parse(savedHistory)); } catch {}
        }
      }
    };

    fetchHistory();
  }, []);

  const handleAvatarUpdated = (newAvatarUrl: string) => {
    setUserAvatar(newAvatarUrl);
    if (typeof window !== 'undefined') {
      localStorage.setItem('aureli_user_avatar', newAvatarUrl);
    }
  };

  const handleProfileUpdated = (updated: { name: string; email: string; avatar?: string }) => {
    if (updated.name) {
      setUserName(updated.name);
      if (typeof window !== 'undefined') {
        localStorage.setItem('aureli_user_name', updated.name);
      }
    }
    if (updated.email) {
      setUserEmail(updated.email);
      if (typeof window !== 'undefined') {
        localStorage.setItem('aureli_user_email', updated.email);
      }
    }
    if (updated.avatar) {
      setUserAvatar(updated.avatar);
      if (typeof window !== 'undefined') {
        localStorage.setItem('aureli_user_avatar', updated.avatar);
      }
    }
  };

  const handleToggleReadAloud = (msg: MessageItem) => {
    if (currentlySpeakingMsgId === msg.id) {
      speechSynthesizer.stop();
      setCurrentlySpeakingMsgId(null);
      return;
    }

    speechSynthesizer.stop();
    setCurrentlySpeakingMsgId(msg.id);
    speechSynthesizer.speak(
      msg.content,
      () => setCurrentlySpeakingMsgId(msg.id),
      () => setCurrentlySpeakingMsgId(null),
      () => setCurrentlySpeakingMsgId(null)
    );
  };

  const handleExecuteVoiceCommand = (action: string) => {
    switch (action) {
      case 'NEW_CHAT':
        handleResetChat();
        break;
      case 'OPEN_HISTORY':
        setActiveNav('History');
        break;
      case 'OPEN_SETTINGS':
        setSettingsOpen(true);
        break;
      case 'OPEN_IMAGE_GENERATION':
        setImageStudioOpen(true);
        break;
      case 'OPEN_PROFILE':
        setSettingsOpen(true);
        break;
      case 'REGENERATE_ANSWER': {
        const lastUser = [...messages].reverse().find(m => m.role === 'user');
        if (lastUser) {
          handleSendMessage(lastUser.content);
        }
        break;
      }
      case 'STOP_GENERATION':
        handleStop();
        break;
      case 'CLEAR_INPUT':
        setInputPrompt('');
        break;
      case 'DOWNLOAD_IMAGE':
        if (lastGeneratedImage) {
          const link = document.createElement('a');
          link.href = lastGeneratedImage.url;
          link.download = `aureli-ai-${lastGeneratedImage.id}-branded.jpg`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
        break;
      case 'READ_LAST_ANSWER': {
        const lastAssistant = [...messages].reverse().find(m => m.role === 'assistant');
        if (lastAssistant) {
          handleToggleReadAloud(lastAssistant);
        }
        break;
      }
      case 'STOP_SPEAKING':
        speechSynthesizer.stop();
        setCurrentlySpeakingMsgId(null);
        break;
      case 'PAUSE_SPEAKING':
        speechSynthesizer.pause();
        break;
      case 'RESUME_SPEAKING':
        speechSynthesizer.resume();
        break;
      case 'SPEAK_SLOWER':
        speechSynthesizer.setRate(0.85);
        break;
      case 'SPEAK_FASTER':
        speechSynthesizer.setRate(1.25);
        break;
      default:
        break;
    }
  };

  /**
   * Unified Image Generation Handler with genuine resolution scaling & watermarking
   */
  const handleGenerateImage = async (
    prompt: string,
    style: ImageStylePreset = 'cinematic',
    aspectRatio: ImageAspectRatio = '16:9',
    resolution: ImageResolutionLevel = '4K',
    originalUserText?: string
  ): Promise<string> => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const userMsg: MessageItem = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: originalUserText || prompt,
      timestamp: time,
    };

    const assistantMsgId = `msg-${Date.now() + 1}`;
    const assistantMsg: MessageItem = {
      id: assistantMsgId,
      role: 'assistant',
      content: `Synthesizing ${resolution} ${style} image for: **"${prompt}"** with official Aureli AI watermark...`,
      timestamp: time,
      modelUsed: `Aureli Studio (${resolution})`,
      isImageGenerating: true,
      imageGenerationState: 'generating',
      imagePrompt: prompt,
      imageOptions: { style, aspectRatio, resolution },
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInputPrompt('');
    setIsGenerating(true);

    try {
      setTimeout(() => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId && m.isImageGenerating
              ? { ...m, imageGenerationState: 'processing' }
              : m
          )
        );
      }, 2500);

      const res = await fetch('/api/images/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          style,
          aspectRatio,
          resolution,
          conversationId: activeSessionId,
          watermark: {
            enabled: true,
            position: 'bottom-right',
            opacity: 0.85,
          },
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Image generation failed');
      }

      const data = await res.json();
      const generatedImage: GeneratedImageData = data.image;
      setLastGeneratedImage(generatedImage);

      const finalContent = `Here is your generated image for: **"${prompt}"**\n\n- **Output Resolution:** ${generatedImage.width} × ${generatedImage.height} (${generatedImage.resolutionLabel || resolution})\n- **Style Preset:** ${generatedImage.style}\n- **Aspect Ratio:** ${generatedImage.aspectRatio}\n- **Watermark:** Official Aureli AI Brand applied via post-processing.\n\n*You can ask for edits ("Make it brighter", "Change background"), variations, or download in lossless PNG / high-res JPG.*`;

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                content: finalContent,
                generatedImage,
                isImageGenerating: false,
                imageGenerationState: 'ready',
                imageError: undefined,
              }
            : m
        )
      );

      // Persist to MySQL
      try {
        await fetch('/api/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: activeSessionId,
            title: `Image: ${prompt.slice(0, 30)}`,
            model: `Aureli ${resolution}`,
            messages: [
              ...messages,
              userMsg,
              { ...assistantMsg, content: finalContent, generatedImage, isImageGenerating: false },
            ],
          }),
        });
      } catch {}

      setIsGenerating(false);
      return `I have generated your ${generatedImage.resolutionLabel || '4K'} image for: ${prompt} with official Aureli AI branding. You can download it or ask for variations.`;
    } catch (err: any) {
      const errorMsg = err.message || 'Image generation failed. Please try another prompt.';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                content: `**Error generating image:** ${errorMsg}`,
                isImageGenerating: false,
                imageGenerationState: 'failed',
                imageError: errorMsg,
              }
            : m
        )
      );
      setIsGenerating(false);
      return `Image generation failed: ${err.message}`;
    }
  };

  const handleSendMessage = async (
    overrideText?: string,
    overrideSearch?: boolean,
    customPrevMessages?: MessageItem[]
  ): Promise<string> => {
    if (isGenerating && !overrideText) return '';
    const rawText = (overrideText !== undefined ? overrideText : inputPrompt).trim();
    if (!rawText && attachments.length === 0) return '';

    // Detect Intent with Multimodal Router & Image Context
    const intent = detectUserIntent(rawText, attachments.length > 0, !!lastGeneratedImage, lastGeneratedImage?.prompt);

    // Automatic Search Intent Detection — triggers genuine web search if user asks to search
    const isSearchIntent = intent.type === 'WEB_SEARCH';
    const useSearch = overrideSearch !== undefined ? overrideSearch : (isSearchIntent || webSearchActive);

    // 1. Direct Voice Actions
    if (intent.type === 'VOICE_ACTION') {
      handleExecuteVoiceCommand(intent.action);
      setInputPrompt('');
      return intent.feedback;
    }

    // 2. Contextual Image Variations ("create another variation")
    if (intent.type === 'IMAGE_VARIATION' && lastGeneratedImage) {
      return await handleGenerateImage(
        `A distinct creative variation of: ${lastGeneratedImage.prompt}, different composition and dynamic lighting`,
        lastGeneratedImage.style as any,
        lastGeneratedImage.aspectRatio as any,
        lastGeneratedImage.resolutionLabel?.includes('4K') ? '4K' : 'HD',
        rawText
      );
    }

    // 3. Contextual Image Edits ("make it red", "make the background darker", "change background")
    if (intent.type === 'IMAGE_EDIT' && lastGeneratedImage) {
      return await handleGenerateImage(
        intent.resolvedPrompt || `${lastGeneratedImage.prompt}, modified to ${intent.editInstruction}`,
        intent.editInstruction.toLowerCase().includes('realistic') ? 'photorealistic' : (lastGeneratedImage.style as any),
        lastGeneratedImage.aspectRatio as any,
        lastGeneratedImage.resolutionLabel?.includes('4K') ? '4K' : 'HD',
        rawText
      );
    }

    // 4. Image Generation Intent
    if (intent.type === 'IMAGE_GENERATION') {
      return await handleGenerateImage(
        intent.imagePrompt,
        intent.style || 'cinematic',
        intent.aspectRatio || '1:1',
        intent.resolution || 'HD',
        rawText
      );
    }

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // 5. Conversational AI & Web Search
    let textToSend = rawText;
    if (attachments.length > 0) {
      const summaries = attachments
        .map((a) => {
          let str = `--- FILE ATTACHMENT: ${a.name} (${a.type}) ---`;
          if (a.summary) str += `\nSUMMARY: ${a.summary}`;
          if (a.content) str += `\nCONTENT:\n${a.content.slice(0, 15000)}`;
          return str;
        })
        .join('\n\n');

      textToSend = `${summaries}\n\nUSER PROMPT: ${rawText || 'Please inspect and analyze the attached document(s) thoroughly.'}`;
    }

    const baseMessages = customPrevMessages !== undefined ? customPrevMessages : messages;

    const userMsg: MessageItem = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: rawText || (attachments.length > 0 ? `Uploaded: ${attachments.map(a => a.name).join(', ')}` : ''),
      timestamp: time,
    };

    const nextMessages = [...baseMessages, userMsg];
    setMessages(nextMessages);
    setInputPrompt('');
    setAttachments([]);
    setIsGenerating(true);

    const assistantMsgId = `msg-${Date.now() + 1}`;
    const assistantMsg: MessageItem = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: time,
      modelUsed: selectedModel.name,
      isWebSearch: useSearch,
    };

    setMessages([...nextMessages, assistantMsg]);

    const controller = new AbortController();
    abortRef.current = controller;

    let accumulated = '';

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            ...baseMessages.map((m) => ({ role: m.role, content: m.content })),
            { role: 'user', content: textToSend },
          ],
          model: selectedModel.id,
          webSearch: useSearch,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Request failed.');
      }

      if (!response.body) throw new Error('No streaming body.');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6).trim();
          if (payload === '[DONE]') continue;

          try {
            const parsed = JSON.parse(payload);

            if (parsed.type === 'search_start') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? {
                        ...m,
                        isWebSearch: true,
                        searchProvider: parsed.isDeepResearch ? 'Conducting Deep Research...' : 'Searching Google & Web...',
                      }
                    : m
                )
              );
              continue;
            }

            if (parsed.type === 'search_metadata') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? {
                        ...m,
                        isWebSearch: true,
                        searchProvider: parsed.providerLabel || 'Web Search',
                        searchSources: parsed.sources || [],
                      }
                    : m
                )
              );
              continue;
            }

            if (parsed.type === 'image_result') {
              const genImage = parsed.image;
              setLastGeneratedImage(genImage);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? {
                        ...m,
                        generatedImage: genImage,
                        isImageGenerating: false,
                        imageGenerationState: 'ready',
                      }
                    : m
                )
              );
              continue;
            }

            const delta = parsed.choices?.[0]?.delta?.content || '';
            accumulated += delta;
            const hasMaxTokensNotice = accumulated.includes('reached max output tokens');

            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: accumulated,
                      isWebSearch: m.isWebSearch || useSearch || accumulated.includes('Web Verification'),
                      isIncomplete: hasMaxTokensNotice || parsed.isIncomplete,
                    }
                  : m
              )
            );
          } catch {}
        }
      }

      // Flush remaining stream buffer to prevent missing final tokens
      buffer += decoder.decode();
      if (buffer.trim()) {
        const remainingLines = buffer.split('\n');
        for (const line of remainingLines) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6).trim();
          if (payload === '[DONE]') continue;
          try {
            const parsed = JSON.parse(payload);
            const delta = parsed.choices?.[0]?.delta?.content || '';
            accumulated += delta;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, content: accumulated } : m
              )
            );
          } catch {}
        }
      }

      // Persist conversation and messages to MySQL backend
      const currentConvoId = activeSessionId;
      const conversationTitle = nextMessages[0]?.content?.slice(0, 36) || 'Aureli Conversation';
      const updatedMessages = [
        ...nextMessages,
        { ...assistantMsg, content: accumulated },
      ];

      try {
        await fetch('/api/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: currentConvoId,
            title: conversationTitle,
            model: selectedModel.name,
            messages: updatedMessages,
          }),
        });

        // Update local history and move active session to top
        setHistory((prev) => {
          const newSession: ChatSession = {
            id: currentConvoId,
            title: conversationTitle,
            preview: accumulated.slice(0, 75) + '...',
            model: selectedModel.name,
            date: 'Today',
            rawDate: new Date().toISOString(),
            messagesCount: updatedMessages.length,
          };
          return [newSession, ...prev.filter((s) => s.id !== currentConvoId)];
        });
      } catch {}

      // Auto-read response if user enabled auto-read in Settings
      try {
        const vSettings = speechSynthesizer.getSettings();
        if (vSettings.voiceEnabled && vSettings.autoReadResponses && accumulated.trim()) {
          setCurrentlySpeakingMsgId(assistantMsgId);
          speechSynthesizer.speak(
            accumulated,
            () => setCurrentlySpeakingMsgId(assistantMsgId),
            () => setCurrentlySpeakingMsgId(null),
            () => setCurrentlySpeakingMsgId(null)
          );
        }
      } catch {}

      return accumulated;
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== 'AbortError') {
        const errorMsg = `**Error:** ${err.message}`;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, content: errorMsg }
              : m
          )
        );
        return errorMsg;
      }
      return '';
    } finally {
      setIsGenerating(false);
      abortRef.current = null;
    }
  };

  const handleImageVariation = (originalPrompt: string, style?: string) => {
    handleGenerateImage(
      `A distinct creative variation of: ${originalPrompt}, different camera angle and lighting`,
      (style as any) || 'cinematic',
      '16:9',
      '4K'
    );
  };

  const handleStop = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      setIsGenerating(false);
    }
    speechSynthesizer.stop();
    setCurrentlySpeakingMsgId(null);
  };

  const handleResetChat = () => {
    speechSynthesizer.stop();
    setCurrentlySpeakingMsgId(null);
    setMessages([]);
    setInputPrompt('');
    setLastGeneratedImage(null);
    setActiveNav('Chat');
    setActiveSessionId(`session-${Date.now()}`);
  };

  const handleRegenerate = () => {
    if (isGenerating) return;
    const lastUserIdx = [...messages].map(m => m.role).lastIndexOf('user');
    if (lastUserIdx === -1) return;
    const lastUserMsg = messages[lastUserIdx];
    const trimmed = messages.slice(0, lastUserIdx);
    setMessages(trimmed);
    handleSendMessage(lastUserMsg.content, undefined, trimmed);
  };

  const handleEditUserMessage = (msg: MessageItem) => {
    setInputPrompt(msg.content);
    const msgIdx = messages.findIndex(m => m.id === msg.id);
    if (msgIdx !== -1) {
      setMessages(messages.slice(0, msgIdx));
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    const next = messages.filter(m => m.id !== msgId);
    setMessages(next);
    try {
      await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: activeSessionId,
          title: next[0]?.content?.slice(0, 36) || 'Aureli Conversation',
          model: selectedModel.name,
          messages: next,
        }),
      });
    } catch {}
  };

  const handleExplainCode = (snippet: string) => {
    handleSendMessage(`Explain this code step-by-step:\n\`\`\`typescript\n${snippet}\n\`\`\``);
  };

  const handleOptimizeCode = (snippet: string) => {
    handleSendMessage(`Optimize this code for lower memory and maximum execution speed:\n\`\`\`typescript\n${snippet}\n\`\`\``);
  };

  const handleSelectSession = async (id: string) => {
    setActiveSessionId(id);
    setActiveNav('Chat');
    try {
      const res = await fetch(`/api/conversations/${id}`);
      if (res.ok) {
        const data = await res.json();
        if (data.conversation?.messages) {
          setMessages(data.conversation.messages);
          // Restore active visual canvas context from loaded conversation messages
          const lastImgMsg = [...data.conversation.messages].reverse().find((m: any) => m.generatedImage);
          if (lastImgMsg && lastImgMsg.generatedImage) {
            setLastGeneratedImage(lastImgMsg.generatedImage);
          } else {
            setLastGeneratedImage(null);
          }
        }
      }
    } catch {}
  };

  const handleDeleteSession = async (id: string) => {
    try {
      await fetch(`/api/conversations/${id}`, { method: 'DELETE' });
    } catch {}
    setHistory((prev) => prev.filter((s) => s.id !== id));
    if (activeSessionId === id) {
      // Clear active conversation data cleanly without hijacking the user's active view
      speechSynthesizer.stop();
      setCurrentlySpeakingMsgId(null);
      setMessages([]);
      setInputPrompt('');
      setLastGeneratedImage(null);
      setActiveSessionId(`session-${Date.now()}`);
      // If the user was in Chat view, keep them in Chat. If they were in History, KEEP THEM IN HISTORY!
      if (activeNav !== 'History') {
        setActiveNav('Chat');
      }
    }
  };

  const handleRenameSession = async (id: string, newTitle: string) => {
    try {
      await fetch(`/api/conversations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle }),
      });
    } catch {}
    setHistory((prev) => prev.map((s) => (s.id === id ? { ...s, title: newTitle } : s)));
  };

  const handleCopyMessage = (msgId: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMsgId(msgId);
    setTimeout(() => setCopiedMsgId(null), 2000);
  };

  const handleFeedback = async (msgId: string, rating: 'thumbs_up' | 'thumbs_down') => {
    setFeedbackState((prev) => ({ ...prev, [msgId]: rating }));
    try {
      await fetch('/api/nexus/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messageId: msgId,
          conversationId: activeSessionId,
          rating,
        }),
      });
    } catch (e) {
      console.warn('Feedback submit error:', e);
    }
  };

  const handleSaveToLibrary = (msg: MessageItem) => {
    const newSnippet: SavedSnippet = {
      id: `snip-${Date.now()}`,
      title: msg.content.slice(0, 30) || 'Saved Insight',
      content: msg.content,
      type: 'code',
      createdAt: new Date().toLocaleDateString(),
    };
    const nextLib = [newSnippet, ...library];
    setLibrary(nextLib);
    if (typeof window !== 'undefined') {
      localStorage.setItem('aureli_saved_library', JSON.stringify(nextLib));
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#090D1C] text-[#F8F7FF] font-sans antialiased overflow-hidden">

      {/* ==================================================
          TOP NAVIGATION BAR
          ================================================== */}
      <header className="h-12 w-full flex items-center justify-between px-3 sm:px-4 bg-[#10162B] border-b border-[#303858] shrink-0 z-30 shadow-nav">
        {/* LEFT: Official Aureli Logo & Pro Suite Pill */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Mobile Menu Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="sm:hidden p-1.5 rounded-lg bg-[#171D36] border border-[#303858] text-[#A6ADC5] hover:text-white"
            title="Toggle Menu"
          >
            <Menu size={16} />
          </button>

          <Link href="/" className="flex items-center gap-2 cursor-pointer hover:opacity-90 transition-opacity">
            <AureliLogo className="w-5 h-5" />
            <span className="font-bold text-sm tracking-tight text-white drop-shadow-sm">Aureli</span>
          </Link>

          <Link
            href="/pricing"
            className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#171D36] border border-[#303858] hover:border-[#783BFF]/50 text-[10px] font-semibold text-[#C4A3FF] shadow-inner transition-colors"
            title="View Subscription Packages"
          >
            <Crown size={11} className="text-[#C4A3FF]" />
            <span>PRO SUITE</span>
          </Link>

          <Link
            href="/dashboard"
            className="hidden xl:flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] text-[10px] text-[#A6ADC5] hover:text-white transition-colors"
          >
            <LayoutDashboard size={11} className="text-[#783BFF]" />
            <span>Dashboard</span>
          </Link>
        </div>

        {/* CENTER: Search Bar */}
        <div className="relative w-72 md:w-80 hidden sm:flex items-center">
          <Search size={13} className="absolute left-3 text-[#77809C]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchQuery.trim()) {
                handleSendMessage(`Search Google for: ${searchQuery}`, true);
                setSearchQuery('');
              }
            }}
            placeholder="Search anything..."
            className="w-full h-8 rounded-full bg-[#171D36] border border-[#303858] focus:border-[#783BFF]/60 pl-9 pr-12 text-xs text-[#F8F7FF] placeholder:text-[#77809C] outline-none transition-all shadow-inner"
          />
          <div className="absolute right-2.5 px-1.5 py-0.5 rounded bg-[#10162B] border border-[#303858] text-[9px] font-mono text-[#77809C]">
            ⌘ K
          </div>
        </div>

        {/* RIGHT: Image Studio, Voice Mode, Web Search, AI Action, User Avatar */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* AI Image Studio Button */}
          <button
            onClick={() => setImageStudioOpen(true)}
            className="px-2.5 py-1 rounded-full bg-[#171D36] hover:bg-[#1C2548] border border-[#783BFF]/40 text-[10px] font-medium text-[#C4A3FF] flex items-center gap-1.5 transition-all shadow-sm"
            title="Open Aureli AI Image Studio (Ultra HD 4K)"
          >
            <Sparkles size={12} className="text-[#783BFF]" />
            <span className="hidden lg:inline">Image Studio (4K)</span>
          </button>

          {/* Real-Time Conversational Voice Mode Button */}
          <button
            onClick={() => setVoiceModeOpen(true)}
            className="px-2.5 py-1 rounded-full bg-[#783BFF]/20 hover:bg-[#783BFF]/35 border border-[#783BFF]/50 text-[10px] font-medium text-[#C4A3FF] flex items-center gap-1.5 transition-all shadow-glowSubtle"
            title="Open Real-Time Voice Conversation Mode"
          >
            <Headphones size={12} className="text-[#C4A3FF]" />
            <span className="hidden md:inline">Voice Mode</span>
          </button>

          {/* Live Web Search Quick Toggle */}
          <button
            onClick={() => setWebSearchActive(!webSearchActive)}
            className={`px-2.5 py-1 rounded-full border text-[10px] font-medium flex items-center gap-1.5 transition-all ${
              webSearchActive
                ? 'bg-[#783BFF]/20 border-[#783BFF] text-[#C4A3FF] shadow-glowSubtle'
                : 'bg-[#171D36] border-[#303858] text-[#A6ADC5] hover:text-white'
            }`}
            title="Toggle Live Web & Google Intelligence"
          >
            <Globe size={12} className={webSearchActive ? 'text-[#C4A3FF]' : ''} />
            <span className="hidden sm:inline">{webSearchActive ? 'Live Web ON' : 'Web Search'}</span>
          </button>

          <button
            onClick={() => handleSendMessage('Summarize latest artificial intelligence breakthroughs across Google, Anthropic, and OpenAI', true)}
            className="w-7 h-7 rounded-full bg-[#171D36] hover:bg-[#1C2548] border border-[#303858] flex items-center justify-center text-[#C4A3FF] hover:text-white transition-all shadow-sm"
            title="AI Quick Actions"
          >
            <Sparkles size={13} />
          </button>

          <button
            className="relative w-7 h-7 rounded-full bg-[#171D36] hover:bg-[#1C2548] border border-[#303858] flex items-center justify-center text-[#A6ADC5] hover:text-white transition-all shadow-sm"
            title="Notifications"
          >
            <Bell size={13} />
            <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#783BFF] ring-1 ring-[#0D1326]" />
          </button>

          <div
            className="flex items-center gap-2 cursor-pointer p-1 rounded-full hover:bg-white/[0.04] transition-colors"
            onClick={() => setSettingsOpen(true)}
            title={`Signed in as ${userName} (${userEmail})`}
          >
            <div className="w-7 h-7 rounded-full overflow-hidden border border-[#303858] bg-[#171E37] relative shadow-sm">
              <Image
                src={userAvatar}
                alt={userName}
                width={28}
                height={28}
                unoptimized
                className="w-full h-full object-cover"
              />
            </div>
            <span className="hidden xl:inline text-xs font-medium text-[#C4A3FF] hover:text-white transition-colors">{userName}</span>
          </div>
        </div>
      </header>

      {/* ==================================================
          MAIN APPLICATION SHELL — SINGLE SCREEN
          ================================================== */}
      <div className="flex-1 min-h-0 w-full flex overflow-hidden p-3 gap-3">

        {/* ==================================================
            SIDEBAR NAVIGATION (ORDER REQUIRED):
            1. New Chat button & Primary Nav (Chat, Explore, Library, Tools)
            2. Settings
            3. View All History (MUST be immediately below Settings)
            4. Divider & Recent History Heading
            5. 3-4 Most Recent Conversations (click to load)
            6. Robot Mascot
            ================================================== */}
        <aside className="hidden sm:flex w-[215px] md:w-[225px] shrink-0 h-full flex-col justify-between bg-[#10162B] border border-[#303858] rounded-[22px] p-2.5 shadow-cardDeep overflow-hidden">
          
          <div className="flex-1 min-h-0 flex flex-col overflow-y-auto custom-scrollbar pr-0.5 space-y-2">
            {/* 1. New Chat Button */}
            <button
              onClick={handleResetChat}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#783BFF] to-[#9250FF] text-white shadow-glowPurple border border-[#C4A3FF]/40 hover:brightness-110 active:scale-[0.98] transition-all"
            >
              <Plus size={14} />
              <span>New Chat</span>
            </button>

            {/* Primary Navigation Actions */}
            <nav className="space-y-0.5 pt-0.5">
              {/* Chat */}
              <button
                onClick={() => setActiveNav('Chat')}
                className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeNav === 'Chat'
                    ? 'bg-gradient-to-r from-[#783BFF] to-[#9250FF] text-white shadow-glowPurple border border-[#C4A3FF]/40'
                    : 'text-[#A6ADC5] hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <MessageSquare size={14} />
                <span>Chat</span>
              </button>

              {/* Explore */}
              <button
                onClick={() => setActiveNav('Explore')}
                className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  activeNav === 'Explore'
                    ? 'bg-gradient-to-r from-[#783BFF] to-[#9250FF] text-white shadow-glowPurple'
                    : 'text-[#A6ADC5] hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Compass size={14} />
                <span>Explore</span>
              </button>

              {/* Library */}
              <button
                onClick={() => setActiveNav('Library')}
                className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  activeNav === 'Library'
                    ? 'bg-gradient-to-r from-[#783BFF] to-[#9250FF] text-white shadow-glowPurple'
                    : 'text-[#A6ADC5] hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Folder size={14} />
                <span>Library</span>
              </button>

              {/* Tools */}
              <button
                onClick={() => setActiveNav('Tools')}
                className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  activeNav === 'Tools'
                    ? 'bg-gradient-to-r from-[#783BFF] to-[#9250FF] text-white shadow-glowPurple'
                    : 'text-[#A6ADC5] hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <LayoutGrid size={14} />
                  <span>Tools</span>
                </div>
                <ChevronRight size={12} className="text-[#77809C]" />
              </button>

              {/* 2. Settings */}
              <button
                onClick={() => setSettingsOpen(true)}
                className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-xs font-medium text-[#A6ADC5] hover:text-white hover:bg-white/[0.04] transition-all"
              >
                <Settings size={14} />
                <span>Settings</span>
              </button>

              {/* 3. View All History — POSITIONED DIRECTLY BELOW SETTINGS */}
              <button
                onClick={() => setActiveNav('History')}
                className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  activeNav === 'History'
                    ? 'bg-gradient-to-r from-[#783BFF] to-[#9250FF] text-white shadow-glowPurple'
                    : 'text-[#A6ADC5] hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Clock size={14} />
                  <span>View All History</span>
                </div>
                <ArrowRight size={12} className="text-[#77809C]" />
              </button>
            </nav>

            {/* Separator */}
            <div className="my-1 border-t border-[#303858]/60" />

            {/* 4 & 5. Recent History Section (3-4 most recent conversations) */}
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="flex items-center justify-between px-2.5 py-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#77809C]">Recent History</span>
                <Clock size={11} className="text-[#77809C]" />
              </div>

              <div className="space-y-1 mt-1">
                {history.length === 0 ? (
                  <p className="px-2.5 py-2 text-[11px] text-[#77809C] italic">No conversations yet</p>
                ) : (
                  history.slice(0, 4).map((session) => {
                    const isActive = activeSessionId === session.id && activeNav === 'Chat';
                    return (
                      <button
                        key={session.id}
                        onClick={() => handleSelectSession(session.id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs transition-all group flex items-center justify-between ${
                          isActive
                            ? 'bg-gradient-to-r from-[#783BFF]/25 to-[#9250FF]/20 text-white border border-[#783BFF]/50 shadow-sm'
                            : 'text-[#A6ADC5] hover:text-white hover:bg-white/[0.04]'
                        }`}
                        title={session.title}
                      >
                        <div className="min-w-0 flex-1 pr-1.5">
                          <p className={`text-xs truncate ${isActive ? 'font-semibold text-white' : 'font-normal'}`}>
                            {session.title || 'Conversation'}
                          </p>
                          <span className="text-[9px] text-[#77809C]">
                            {session.date || 'Recent'}
                          </span>
                        </div>
                        <ChevronRight size={11} className={`shrink-0 transition-opacity ${isActive ? 'text-[#C4A3FF] opacity-100' : 'text-[#77809C] opacity-0 group-hover:opacity-100'}`} />
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Bottom section: Robot Mascot cleanly centered */}
          <div className="flex justify-center items-center shrink-0 pt-2 pb-1 border-t border-[#303858]/40 mt-1 min-h-[96px]">
            <Mascot size={90} isDraggable={true} />
          </div>
        </aside>

        {/* MOBILE SLIDE-OUT DRAWER */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 flex sm:hidden bg-black/70 backdrop-blur-sm animate-in fade-in"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div
              className="w-[245px] h-full bg-[#10162B] border-r border-[#303858] p-3 shadow-2xl flex flex-col justify-between"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex-1 min-h-0 flex flex-col overflow-y-auto space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-[#303858]">
                  <div className="flex items-center gap-2">
                    <AureliLogo className="w-5 h-5" />
                    <span className="font-bold text-sm text-white">Aureli AI</span>
                  </div>
                  <button onClick={() => setMobileMenuOpen(false)} className="p-1 text-[#A6ADC5] hover:text-white">
                    <X size={16} />
                  </button>
                </div>

                {/* New Chat */}
                <button
                  onClick={() => {
                    handleResetChat();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#783BFF] to-[#9250FF] text-white shadow-glowPurple border border-[#C4A3FF]/40"
                >
                  <Plus size={14} />
                  <span>New Chat</span>
                </button>

                <nav className="space-y-1 pt-1">
                  {[
                    { id: 'Chat', icon: MessageSquare, label: 'Chat' },
                    { id: 'Explore', icon: Compass, label: 'Explore' },
                    { id: 'Library', icon: Folder, label: 'Library' },
                    { id: 'Tools', icon: LayoutGrid, label: 'Tools' },
                  ].map((nav) => {
                    const Icon = nav.icon;
                    const isActive = activeNav === nav.id;
                    return (
                      <button
                        key={nav.id}
                        onClick={() => {
                          setActiveNav(nav.id as any);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                          isActive
                            ? 'bg-gradient-to-r from-[#783BFF] to-[#9250FF] text-white shadow-glowPurple'
                            : 'text-[#A6ADC5] hover:text-white hover:bg-white/[0.04]'
                        }`}
                      >
                        <Icon size={15} />
                        <span>{nav.label}</span>
                      </button>
                    );
                  })}

                  {/* Settings */}
                  <button
                    onClick={() => {
                      setSettingsOpen(true);
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#A6ADC5] hover:text-white hover:bg-white/[0.04] transition-all"
                  >
                    <Settings size={15} />
                    <span>Settings</span>
                  </button>

                  {/* View All History — POSITIONED DIRECTLY BELOW SETTINGS */}
                  <button
                    onClick={() => {
                      setActiveNav('History');
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                      activeNav === 'History'
                        ? 'bg-gradient-to-r from-[#783BFF] to-[#9250FF] text-white shadow-glowPurple'
                        : 'text-[#A6ADC5] hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Clock size={15} />
                      <span>View All History</span>
                    </div>
                    <ArrowRight size={13} className="text-[#77809C]" />
                  </button>

                  {/* User Profile Pill in Mobile Drawer */}
                  <button
                    onClick={() => {
                      setSettingsOpen(true);
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#D6DAE8] hover:text-white hover:bg-white/[0.04] transition-all border border-[#303858]/60 mt-1"
                  >
                    <div className="relative w-6 h-6 rounded-full overflow-hidden border border-[#783BFF]/50 shrink-0">
                      <Image
                        src={userAvatar}
                        alt={userName || "User Avatar"}
                        width={24}
                        height={24}
                        unoptimized
                        className="object-cover w-full h-full"
                      />
                    </div>
                    <div className="text-left truncate">
                      <div className="font-semibold text-white truncate text-xs">{userName}</div>
                      <div className="text-[10px] text-[#77809C] truncate">{userEmail}</div>
                    </div>
                  </button>
                </nav>

                <div className="my-1 border-t border-[#303858]/60" />

                {/* Recent History in Mobile */}
                <div className="pt-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#77809C] px-2.5">Recent History</span>
                  <div className="space-y-1 mt-1">
                    {history.slice(0, 4).map((session) => (
                      <button
                        key={session.id}
                        onClick={() => {
                          handleSelectSession(session.id);
                          setMobileMenuOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-xl text-xs text-[#A6ADC5] hover:text-white hover:bg-white/[0.04] truncate block"
                      >
                        {session.title || 'Conversation'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-center items-center py-2 shrink-0 border-t border-[#303858]/40 mt-1">
                <Mascot size={80} isDraggable={false} />
              </div>
            </div>
          </div>
        )}

        {/* ==================================================
            MAIN CHAT WORKSPACE — 100% SINGLE-SCREEN CONTAINER
            ================================================== */}
        <main className="flex-1 min-h-0 h-full flex flex-col bg-[#12182E] border border-[#303858] rounded-[22px] p-3.5 pb-2.5 shadow-cardDeep overflow-hidden relative">

          {/* Top-Right Action Controls (New Chat + Profile) */}
          <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
            {messages.length > 0 && (
              <button
                onClick={handleResetChat}
                className="px-2.5 py-1 rounded-full bg-[#171E37] hover:bg-[#1C2548] border border-[#303858] text-[10px] text-[#A6ADC5] hover:text-white flex items-center gap-1 transition-all shadow-sm"
                title="Start a new chat"
              >
                <Plus size={11} />
                <span>New Chat</span>
              </button>
            )}

            <div
              className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#171E37] border border-[#303858] cursor-pointer hover:border-[#783BFF]/50 transition-colors shadow-sm"
              onClick={() => setSettingsOpen(true)}
              title={`${userName} • ${userEmail}`}
            >
              <div className="w-4 h-4 rounded-full overflow-hidden relative">
                <Image
                  src={userAvatar}
                  alt={userName}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
              <span className="text-[11px] text-[#A6ADC5] font-medium max-w-[90px] truncate">{userName}</span>
            </div>
          </div>

          {/* WORKSPACE CONTENT */}
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {activeNav === 'Explore' ? (
              <div className="flex-1 min-h-0 overflow-y-auto pr-1 scrollbar-thin">
                <ExploreView onSelectPrompt={(p) => { setActiveNav('Chat'); handleSendMessage(p); }} />
              </div>
            ) : activeNav === 'Library' ? (
              <div className="flex-1 min-h-0 overflow-y-auto pr-1 scrollbar-thin">
                <LibraryView
                  snippets={library}
                  onDeleteSnippet={(id) => {
                    const next = library.filter(s => s.id !== id);
                    setLibrary(next);
                    localStorage.setItem('aureli_saved_library', JSON.stringify(next));
                  }}
                  onLoadSnippet={(s) => { setActiveNav('Chat'); handleSendMessage(`Explain:\n${s.content}`); }}
                />
              </div>
            ) : activeNav === 'Tools' ? (
              <div className="flex-1 min-h-0 overflow-y-auto pr-1 scrollbar-thin">
                <ToolsView onExecuteTool={(p) => { setActiveNav('Chat'); handleSendMessage(p); }} />
              </div>
            ) : activeNav === 'History' ? (
              <div className="flex-1 min-h-0 overflow-hidden">
                <HistoryDrawer
                  history={history}
                  activeSessionId={activeSessionId}
                  onSelectSession={handleSelectSession}
                  onNewChat={handleResetChat}
                  onDeleteSession={handleDeleteSession}
                  onRenameSession={handleRenameSession}
                />
              </div>
            ) : messages.length === 0 ? (
              /* ==================================================
                 START CHAT STATE — HERO WITH ROBOT MASCOT
                 ================================================== */
              <div className="flex-1 flex flex-col items-center justify-center text-center p-3 sm:p-4 max-w-lg mx-auto">
                {/* Robot Mascot in Designated Hero Selected Area */}
                <div className="relative mb-2 flex items-center justify-center">
                  <Mascot size={68} isDraggable={false} />
                </div>

                <div className="flex items-center gap-2 mb-1">
                  <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    Start Chat with NEXUS
                  </h1>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#783BFF]/20 text-[#C4A3FF] font-bold border border-[#783BFF]/40">
                    v2.0.0
                  </span>
                </div>
                <p className="text-xs text-[#A6ADC5] max-w-sm mb-3.5 leading-relaxed">
                  "Hello! I'm NEXUS. Your intelligent AI companion inside Aureli." Ask complex questions, generate 4K visuals, and explore ideas with persistent memory and real-time search.
                </p>

                {/* Quick starter cards */}
                <div className="grid grid-cols-2 gap-2 w-full max-w-md">
                  {[
                    {
                      icon: Sparkles,
                      title: '4K Ultra HD Image',
                      prompt: 'Generate an ultra HD 4K image of a futuristic neon city at twilight in cyberpunk style',
                    },
                    {
                      icon: Code2,
                      title: 'Code Architecture',
                      prompt: 'Write a high-performance Next.js API route with rate-limiting and redis caching in TypeScript.',
                    },
                    {
                      icon: Headphones,
                      title: 'Voice Conversation',
                      prompt: 'Explain quantum computing simply like I am twelve years old in English and Hindi',
                    },
                    {
                      icon: Globe,
                      title: 'Live Web Research',
                      prompt: 'What are the biggest AI releases and research papers published this month?',
                    },
                  ].map((card, idx) => {
                    const Icon = card.icon;
                    return (
                      <button
                        key={idx}
                        onClick={() => handleSendMessage(card.prompt)}
                        className="p-2.5 rounded-xl bg-[#171E37] hover:bg-[#1C2548] border border-[#303858] hover:border-[#783BFF]/50 text-left transition-all group flex items-start justify-between shadow-sm"
                      >
                        <div className="flex items-start gap-2">
                          <div className="p-1.5 rounded-lg bg-[#783BFF]/10 text-[#C4A3FF] group-hover:text-white shrink-0 mt-0.5">
                            <Icon size={13} />
                          </div>
                          <div>
                            <div className="text-[11px] font-semibold text-white group-hover:text-[#C4A3FF] transition-colors">
                              {card.title}
                            </div>
                            <div className="text-[9px] text-[#77809C] line-clamp-1 mt-0.5">
                              {card.prompt}
                            </div>
                          </div>
                        </div>
                        <ArrowRight size={11} className="text-[#77809C] group-hover:text-white shrink-0 mt-1 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* ==================================================
                 ACTIVE CONVERSATION MESSAGES — PROFESSIONAL RENDERER
                 ================================================== */
              <div
                ref={chatScrollRef}
                onScroll={handleChatScroll}
                className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-2 scrollbar-thin pb-1"
              >
                {messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  const isSpeakingThis = currentlySpeakingMsgId === msg.id;

                  if (isUser) {
                    /* USER MESSAGE: Right side with User Avatar, Purple gradient, Copy, Edit, Delete */
                    return (
                      <div
                        key={msg.id}
                        ref={(el) => {
                          if (el && !el.dataset.animated) {
                            el.dataset.animated = 'true';
                            animateMessageBubble(el);
                          }
                        }}
                        className="flex items-start justify-end gap-2.5 group"
                      >
                        <div className="flex flex-col items-end max-w-[82%]">
                          <div className="rounded-[18px] rounded-tr-[4px] bg-gradient-to-r from-[#783BFF] to-[#9250FF] p-3 text-white shadow-glowSubtle">
                            <p className="text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap">
                              {msg.content}
                            </p>
                          </div>
                          <div className="text-[9px] text-[#77809C] mt-1 mr-2 flex items-center gap-2 font-mono">
                            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 mr-1 text-[10px]">
                              <button
                                onClick={() => handleCopyMessage(msg.id, msg.content)}
                                className="hover:text-white transition-colors"
                                title="Copy prompt"
                              >
                                {copiedMsgId === msg.id ? <span className="text-emerald-400">Copied</span> : <span>Copy</span>}
                              </button>
                              <span>•</span>
                              <button
                                onClick={() => handleEditUserMessage(msg)}
                                className="hover:text-white transition-colors"
                                title="Edit prompt and re-send"
                              >
                                Edit
                              </button>
                              <span>•</span>
                              <button
                                onClick={() => handleDeleteMessage(msg.id)}
                                className="hover:text-rose-400 transition-colors"
                                title="Delete message"
                              >
                                Delete
                              </button>
                            </div>
                            <span>{msg.timestamp}</span>
                            <span className="text-[#38BDF8]">✓✓</span>
                          </div>
                        </div>

                        {/* Right User Avatar */}
                        <div className="w-7 h-7 rounded-lg overflow-hidden border border-[#783BFF]/40 shrink-0 mt-1 shadow-sm bg-[#171E37]">
                          <Image
                            src={userAvatar}
                            alt={userName || "User"}
                            width={28}
                            height={28}
                            unoptimized
                            className="object-cover w-full h-full"
                          />
                        </div>
                      </div>
                    );
                  }

                  /* AI MESSAGE: Response Card with Markdown, Generated Image & Speech */
                  return (
                    <div
                      key={msg.id}
                      ref={(el) => {
                        if (el && !el.dataset.animated) {
                          el.dataset.animated = 'true';
                          animateMessageBubble(el);
                        }
                      }}
                      className="flex items-start gap-2.5 max-w-[96%]"
                    >
                      
                      {/* Left Aureli Logo Avatar */}
                      <div className="w-7 h-7 rounded-lg bg-[#171E37] border border-[#303858] flex items-center justify-center shrink-0 mt-1 shadow-sm">
                        <AureliLogo className="w-4 h-4" />
                      </div>

                      {/* Response Card */}
                      <div className="flex-1 rounded-[18px] bg-[#171E37] border border-[#303858] p-3.5 shadow-cardDeep space-y-2">
                        
                        {/* Title + Model Badge + Search indicator */}
                        <div className="flex items-center justify-between pb-1 border-b border-[#262E4A]/80">
                          <div className="flex items-center gap-2">
                            <h3 className="text-xs font-semibold text-white tracking-wide flex items-center gap-1.5">
                              <span>NEXUS</span>
                              <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-[#783BFF]/20 text-[#C4A3FF] border border-[#783BFF]/30 font-bold">
                                v1.0.0
                              </span>
                            </h3>
                            {msg.isWebSearch && (
                              <span className="px-2 py-0.5 rounded-full bg-[#783BFF]/20 border border-[#783BFF]/40 text-[9px] font-semibold text-[#C4A3FF] flex items-center gap-1">
                                <Globe size={10} /> {msg.searchProvider || 'Live Web Grounded'}
                              </span>
                            )}
                            {msg.generatedImage && (
                              <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-[#783BFF]/30 to-[#9250FF]/30 border border-[#783BFF]/50 text-[9px] font-semibold text-[#C4A3FF] flex items-center gap-1">
                                <Sparkles size={10} /> {msg.generatedImage.resolutionLabel || 'Ultra HD'}
                              </span>
                            )}
                          </div>

                          {/* Model Identifier Badge */}
                          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#10162B] border border-[#303858] text-[9px] font-medium text-[#C4A3FF]">
                            <Sparkles size={10} className="text-[#C4A3FF]" />
                            <span>{msg.modelUsed || selectedModel.name}</span>
                          </div>
                        </div>

                        {/* Verified Search Sources Chips */}
                        {msg.searchSources && msg.searchSources.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 py-1">
                            <span className="text-[10px] text-[#77809C] font-medium mr-1 flex items-center gap-1">
                              <Globe size={11} className="text-[#C4A3FF]" /> Sources:
                            </span>
                            {msg.searchSources.slice(0, 8).map((src, i) => (
                              <a
                                key={i}
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2 py-0.5 rounded-md bg-[#10162B] border border-[#303858] hover:border-[#783BFF]/60 text-[10px] text-[#A6ADC5] hover:text-white flex items-center gap-1 transition-all max-w-[200px] truncate"
                                title={`${src.title}\n${src.url}`}
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-[#783BFF]" />
                                <span className="truncate">{src.source || src.title}</span>
                                <ExternalLink size={9} className="shrink-0 text-[#77809C]" />
                              </a>
                            ))}
                          </div>
                        )}

                        {/* Render Professional Image Generation Loading State */}
                        {msg.isImageGenerating && (
                          <div className="relative my-3.5 rounded-2xl overflow-hidden border border-[#783BFF]/50 bg-gradient-to-br from-[#12182E] to-[#10162B] p-5 shadow-2xl space-y-4 max-w-xl animate-pulse">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-[#783BFF] animate-ping" />
                                <span className="text-xs font-semibold text-white tracking-wide flex items-center gap-1.5">
                                  <Sparkles size={14} className="text-[#C4A3FF]" />
                                  <span>Generating High-Fidelity Image</span>
                                </span>
                              </div>
                              <span className="px-2 py-0.5 rounded-md bg-[#171E37] border border-[#783BFF]/40 text-[10px] font-mono text-[#C4A3FF]">
                                {msg.imageOptions?.resolution || 'HD'}
                              </span>
                            </div>

                            {/* Animated skeleton with gradient shimmer */}
                            <div className="relative w-full aspect-video rounded-xl bg-[#090D1C] overflow-hidden flex flex-col items-center justify-center border border-[#303858]/60">
                              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#783BFF] to-[#9250FF] flex items-center justify-center shadow-glowPurple animate-bounce">
                                <Sparkles size={24} className="text-white" />
                              </div>
                              <p className="mt-3 text-xs text-[#C4A3FF] font-medium tracking-wide">
                                {msg.imageGenerationState === 'initializing' && 'Initializing AI Studio engine...'}
                                {msg.imageGenerationState === 'generating' && 'Synthesizing diffusion latents & lighting...'}
                                {msg.imageGenerationState === 'processing' && 'Upscaling & applying official Aureli AI watermark...'}
                                {(!msg.imageGenerationState || msg.imageGenerationState === 'saving') && 'Finalizing image generation...'}
                              </p>
                              <span className="text-[10px] text-[#77809C] mt-1 font-mono">
                                {msg.imageOptions?.style ? `Style: ${msg.imageOptions.style}` : ''} • {msg.imageOptions?.aspectRatio || '1:1'}
                              </span>
                            </div>

                            {msg.imagePrompt && (
                              <p className="text-xs text-[#A6ADC5] italic border-l-2 border-[#783BFF] pl-2 line-clamp-2">
                                "{msg.imagePrompt}"
                              </p>
                            )}
                          </div>
                        )}

                        {/* Render Image Generation Failed Error Card with Retry Button */}
                        {msg.imageError && (
                          <div className="relative my-3 rounded-2xl border border-rose-500/40 bg-rose-950/20 p-4 space-y-2.5 max-w-xl">
                            <div className="flex items-center justify-between text-xs font-semibold text-rose-300">
                              <span className="flex items-center gap-1.5">
                                <AlertCircle size={14} className="text-rose-400" />
                                Image Generation Failed
                              </span>
                            </div>
                            <p className="text-xs text-rose-200/90 leading-relaxed">
                              {msg.imageError}
                            </p>
                            {msg.imagePrompt && (
                              <div className="flex items-center justify-between pt-1 border-t border-rose-500/20">
                                <span className="text-[11px] text-slate-400 truncate max-w-[280px]">
                                  "{msg.imagePrompt}"
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleGenerateImage(
                                    msg.imagePrompt!,
                                    (msg.imageOptions?.style as any) || 'cinematic',
                                    (msg.imageOptions?.aspectRatio as any) || '1:1',
                                    (msg.imageOptions?.resolution as any) || 'HD'
                                  )}
                                  className="px-3 py-1 rounded-lg bg-gradient-to-r from-[#783BFF] to-[#9250FF] hover:brightness-110 text-white text-xs font-medium flex items-center gap-1.5 transition-all shadow-sm"
                                >
                                  <RefreshCw size={12} />
                                  <span>Retry Generation</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Render Generated AI Image with Watermark & Resolution Controls */}
                        {msg.generatedImage && (
                          <GeneratedImageCard
                            image={msg.generatedImage}
                            onVariation={handleImageVariation}
                            onEditPrompt={(newPrompt) => handleSendMessage(newPrompt)}
                          />
                        )}

                        {/* Professional Markdown & Code Content */}
                        {(!msg.isImageGenerating || msg.content.length > 0) && (
                          <MarkdownRenderer
                            content={msg.content}
                            onExplainCode={handleExplainCode}
                            onOptimizeCode={handleOptimizeCode}
                          />
                        )}

                        {/* Action Bar (Read Aloud, Copy, Save, Regenerate, Continue) */}
                        <div className="pt-2 flex items-center justify-between border-t border-[#262E4A]/60 text-[10px] text-[#77809C]">
                          <div className="flex items-center gap-2">
                            {/* Voice TTS Read Aloud Button */}
                            <button
                              onClick={() => handleToggleReadAloud(msg)}
                              className={`transition-colors flex items-center gap-1 ${
                                isSpeakingThis
                                  ? 'text-indigo-300 font-medium'
                                  : 'hover:text-white'
                              }`}
                              title={isSpeakingThis ? 'Stop voice playback' : 'Read aloud with AI voice'}
                            >
                              {isSpeakingThis ? (
                                <>
                                  <VolumeX size={12} className="text-rose-400" />
                                  <span className="text-rose-400">Stop</span>
                                  <span className="flex items-center gap-0.5 ml-0.5">
                                    <span className="w-0.5 h-2.5 bg-[#C4A3FF] rounded-full animate-bounce [animation-delay:-0.2s]" />
                                    <span className="w-0.5 h-3 bg-[#783BFF] rounded-full animate-bounce" />
                                    <span className="w-0.5 h-2 bg-[#C4A3FF] rounded-full animate-bounce [animation-delay:0.2s]" />
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Volume2 size={12} />
                                  <span>Speak</span>
                                </>
                              )}
                            </button>

                            <span>•</span>

                            <button
                              onClick={() => handleCopyMessage(msg.id, msg.content)}
                              className="hover:text-white transition-colors flex items-center gap-1"
                              title="Copy response"
                            >
                              {copiedMsgId === msg.id ? (
                                <span className="text-emerald-400 flex items-center gap-0.5">
                                  <Check size={10} /> Copied!
                                </span>
                              ) : (
                                <span>Copy</span>
                              )}
                            </button>

                            <span>•</span>

                            <button
                              onClick={() => handleSaveToLibrary(msg)}
                              className="hover:text-white transition-colors"
                              title="Save to Library"
                            >
                              Save
                            </button>

                            <span>•</span>

                            <button
                              onClick={handleRegenerate}
                              disabled={isGenerating}
                              className="hover:text-white transition-colors disabled:opacity-40"
                              title="Regenerate answer"
                            >
                              Regenerate
                            </button>

                            <span>•</span>

                            <button
                              onClick={() => handleDeleteMessage(msg.id)}
                              className="hover:text-rose-400 transition-colors"
                              title="Delete response"
                            >
                              Delete
                            </button>

                            <span>•</span>

                            {/* Thumbs Up / Down Feedback */}
                            <div className="flex items-center gap-1.5 ml-0.5">
                              <button
                                onClick={() => handleFeedback(msg.id, 'thumbs_up')}
                                className={`p-1 rounded hover:bg-white/[0.06] transition-colors ${
                                  feedbackState[msg.id] === 'thumbs_up'
                                    ? 'text-emerald-400'
                                    : 'hover:text-emerald-400'
                                }`}
                                title="Helpful response"
                              >
                                <ThumbsUp size={11} className={feedbackState[msg.id] === 'thumbs_up' ? 'fill-current' : ''} />
                              </button>
                              <button
                                onClick={() => handleFeedback(msg.id, 'thumbs_down')}
                                className={`p-1 rounded hover:bg-white/[0.06] transition-colors ${
                                  feedbackState[msg.id] === 'thumbs_down'
                                    ? 'text-rose-400'
                                    : 'hover:text-rose-400'
                                }`}
                                title="Needs improvement"
                              >
                                <ThumbsDown size={11} className={feedbackState[msg.id] === 'thumbs_down' ? 'fill-current' : ''} />
                              </button>
                            </div>

                            {msg.isIncomplete && (
                              <>
                                <span>•</span>
                                <button
                                  onClick={() => handleSendMessage('Please continue generating from the last point without repeating what was already written.')}
                                  className="text-[#C4A3FF] hover:text-white transition-colors font-medium flex items-center gap-1 animate-pulse"
                                  title="Continue generating from the last point"
                                >
                                  <Play size={10} className="fill-current" />
                                  Continue Generating
                                </button>
                              </>
                            )}
                          </div>
                          <div className="font-mono text-[9px]">
                            {msg.timestamp}
                          </div>
                        </div>

                        {/* Dynamic Context-Aware Next-Step Command Chips */}
                        {!isGenerating && nextStepsByMsgId[msg.id] && nextStepsByMsgId[msg.id].length > 0 && (
                          <div className="pt-2 flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-mono text-[#77809C] mr-1 flex items-center gap-1">
                              <Sparkles size={10} className="text-[#C4A3FF]" />
                              Next steps:
                            </span>
                            {nextStepsByMsgId[msg.id].map((cmd, cmdIdx) => (
                              <button
                                key={cmdIdx}
                                type="button"
                                onClick={() => handleSendMessage(cmd)}
                                className="px-2.5 py-1 rounded-lg bg-[#171E37]/90 hover:bg-[#783BFF]/25 border border-[#303858] hover:border-[#783BFF]/60 text-[11px] text-[#C4CADF] hover:text-white transition-all flex items-center gap-1.5 cursor-pointer"
                              >
                                <span>{cmd}</span>
                                <ArrowRight size={10} className="text-[#C4A3FF]" />
                              </button>
                            ))}
                          </div>
                        )}

                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ==================================================
                BOTTOM COMPOSER — PINNED INSIDE CHAT WORKSPACE
                ================================================== */}
            <div className="shrink-0 pt-1.5 relative">
              {isUserScrolledUp && messages.length > 0 && (
                <div className="absolute -top-11 left-1/2 -translate-x-1/2 z-20">
                  <button
                    type="button"
                    onClick={jumpToLatest}
                    className="px-3.5 py-1.5 rounded-full bg-[#171E37]/95 hover:bg-[#783BFF] text-white text-xs font-medium border border-[#783BFF]/50 shadow-lg shadow-black/40 backdrop-blur-md flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <ArrowDown size={13} className="animate-bounce" />
                    <span>Jump to latest</span>
                  </button>
                </div>
              )}
              <BottomComposer
                input={inputPrompt}
                setInput={setInputPrompt}
                onSend={() => handleSendMessage()}
                onSendVoice={(text) => handleSendMessage(text)}
                onStop={handleStop}
                isGenerating={isGenerating}
                selectedModel={selectedModel}
                onSelectModel={setSelectedModel}
                onToggleWebSearch={() => setWebSearchActive(!webSearchActive)}
                isWebSearchActive={webSearchActive}
                attachments={attachments}
                onAddAttachment={(att) => setAttachments((prev) => [...prev, att])}
                onRemoveAttachment={(id) => setAttachments((prev) => prev.filter((a) => a.id !== id))}
                onOpenVoiceMode={() => setVoiceModeOpen(true)}
                onOpenImageStudio={() => setImageStudioOpen(true)}
              />
            </div>

          </div>
        </main>

      </div>

      {/* Image Generation Studio Modal (4K UHD & Watermark Controls) */}
      <ImageGenerationModal
        isOpen={imageStudioOpen}
        onClose={() => setImageStudioOpen(false)}
        initialPrompt={inputPrompt}
        onImageGeneratedToChat={(generated) => {
          setLastGeneratedImage(generated);
          const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const userMsg: MessageItem = {
            id: `msg-${Date.now()}`,
            role: 'user',
            content: `Generated 4K image: "${generated.prompt}" (${generated.style})`,
            timestamp: time,
          };
          const assistantMsg: MessageItem = {
            id: `msg-${Date.now() + 1}`,
            role: 'assistant',
            content: `Here is your generated image for: **"${generated.prompt}"**\n\n- **Output Resolution:** ${generated.width} × ${generated.height} (${generated.resolutionLabel || 'Ultra HD'})\n- **Style:** ${generated.style}\n- **Watermark:** Official Aureli AI Brand applied via post-processing.`,
            timestamp: time,
            modelUsed: 'Aureli Studio (4K)',
            generatedImage: generated,
          };
          setMessages((prev) => [...prev, userMsg, assistantMsg]);
        }}
      />

      {/* Real-Time Voice Conversation Mode Modal */}
      <VoiceModeModal
        isOpen={voiceModeOpen}
        onClose={() => setVoiceModeOpen(false)}
        onSendMessage={async (spokenText) => {
          return await handleSendMessage(spokenText);
        }}
        onExecuteVoiceCommand={handleExecuteVoiceCommand}
        selectedModelName={selectedModel.name}
        activeImage={lastGeneratedImage}
      />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        currentAvatar={userAvatar}
        currentName={userName}
        currentEmail={userEmail}
        onAvatarUpdated={handleAvatarUpdated}
        onProfileUpdated={handleProfileUpdated}
      />
    </div>
  );
}
