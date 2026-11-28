/**
 * Aureli AI — High-Fidelity Human-Like Voice Synthesis Engine
 *
 * Capabilities:
 * - Dual-Engine Architecture:
 *   1. Neural Studio Voice (Google Neural Audio API with human cadence, emotion & natural pacing)
 *   2. Browser Online Natural Voice (Microsoft Natural Neural, Google Online, Apple Enhanced)
 * - Blacklists all legacy robotic desktop voices (Zira, David, Mark, eSpeak, etc.)
 * - Conversational Sentence Segmentation with natural breathing pauses (~200ms)
 * - Complete immunity to browser 15-second audio cutoff bugs
 * - Full Play / Pause / Resume / Stop playback controls
 * - Persistent Voice Preferences (stored in localStorage)
 * - Natural English, Hindi, and Hinglish pronunciation
 */

import { cleanTextForSpeech, splitIntoConversationalSentences } from './speech-cleaner';

export interface VoiceSettings {
  voiceMode: 'neural' | 'browser';
  selectedVoiceName: string;
  language: 'en' | 'hi';
  speed: number; // 0.75 to 1.5, default 1.0
  pitch: number; // 0.8 to 1.2, default 1.0
  volume: number; // 0.0 to 1.0, default 1.0
  autoReadResponses: boolean;
  voiceEnabled: boolean;
}

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  voiceMode: 'neural',
  selectedVoiceName: 'Aureli Natural Studio (Clara)',
  language: 'en',
  speed: 1.0,
  pitch: 1.0,
  volume: 1.0,
  autoReadResponses: false,
  voiceEnabled: true,
};

class AureliVoiceSynthesizer {
  private settings: VoiceSettings = { ...DEFAULT_VOICE_SETTINGS };
  private isSpeakingState = false;
  private isPausedState = false;

  // Audio Element for Neural Studio Playback
  private currentAudio: HTMLAudioElement | null = null;
  private audioAbortController: AbortController | null = null;

  // Browser SpeechSynthesis
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private availableBrowserVoices: SpeechSynthesisVoice[] = [];

  // Sentence Queue
  private sentenceQueue: string[] = [];
  private currentQueueIndex = 0;
  private onQueueEndCallback: (() => void) | null = null;
  private onQueueStartCallback: (() => void) | null = null;
  private isProcessingQueue = false;

  constructor() {
    this.loadSettings();
    if (typeof window !== 'undefined') {
      if ('speechSynthesis' in window) {
        this.loadBrowserVoices();
        window.speechSynthesis.onvoiceschanged = () => {
          this.loadBrowserVoices();
        };
      }
    }
  }

  private loadSettings() {
    if (typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem('aureli_voice_settings');
      if (saved) {
        this.settings = { ...this.settings, ...JSON.parse(saved) };
      }
    } catch {}
  }

  public saveSettings(newSettings: Partial<VoiceSettings>) {
    this.settings = { ...this.settings, ...newSettings };
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('aureli_voice_settings', JSON.stringify(this.settings));
      } catch {}
    }
  }

  public getSettings(): VoiceSettings {
    return { ...this.settings };
  }

  private loadBrowserVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();

    // Filter out known mechanical robotic desktop voices
    const roboticBlacklist = /zira|david|mark|george|hazel|susan|espeak|desktop/i;

    // Prioritize natural neural voices
    this.availableBrowserVoices = voices.filter((v) => !roboticBlacklist.test(v.name));
    if (this.availableBrowserVoices.length === 0) {
      this.availableBrowserVoices = voices;
    }
  }

  public getAvailableBrowserVoices(): SpeechSynthesisVoice[] {
    return this.availableBrowserVoices;
  }

  /**
   * Selects the highest quality natural human voice available in the browser.
   */
  private selectBestBrowserVoice(targetLang: 'en' | 'hi'): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;

    const voices = this.availableBrowserVoices.length > 0
      ? this.availableBrowserVoices
      : window.speechSynthesis.getVoices();

    if (voices.length === 0) return null;

    // 1. Check user configured voice
    if (this.settings.selectedVoiceName) {
      const match = voices.find((v) => v.name === this.settings.selectedVoiceName);
      if (match) return match;
    }

    if (targetLang === 'hi') {
      // Prioritize natural Hindi neural voices or Indian English natural voices for Hinglish
      const hindiVoice = voices.find(
        (v) =>
          (v.lang.startsWith('hi') || v.lang.startsWith('en-IN')) &&
          (v.name.includes('Natural') || v.name.includes('Neural') || v.name.includes('Google') || v.name.includes('Swara') || v.name.includes('Madhur') || v.name.includes('Neerja') || v.name.includes('Prabhat'))
      ) || voices.find((v) => v.lang.startsWith('hi')) || voices.find((v) => v.lang.startsWith('en-IN'));
      if (hindiVoice) return hindiVoice;
    }

    // English: Prioritize online neural natural voices
    const naturalVoice = voices.find(
      (v) =>
        (v.name.includes('Natural') || v.name.includes('Neural') || v.name.includes('Enhanced') || v.name.includes('Google US') || v.name.includes('Samantha') || v.name.includes('Jenny') || v.name.includes('Guy')) &&
        (v.lang.startsWith('en') || v.lang.startsWith('en-US'))
    );

    return naturalVoice || voices.find((v) => v.lang.startsWith('en')) || voices[0] || null;
  }

  /**
   * Speaks markdown text in a natural, pleasant, human-like voice.
   * Breaks long responses into natural breath chunks, preventing monotone delivery
   * and avoiding browser audio cutoffs.
   */
  public async speak(
    markdownText: string,
    onStart?: () => void,
    onEnd?: () => void,
    onError?: (err: any) => void
  ) {
    if (!this.settings.voiceEnabled) {
      onEnd?.();
      return;
    }

    // Stop previous playback cleanly
    this.stop();

    const sentences = splitIntoConversationalSentences(markdownText);
    if (sentences.length === 0) {
      onEnd?.();
      return;
    }

    this.sentenceQueue = sentences;
    this.currentQueueIndex = 0;
    this.onQueueStartCallback = onStart || null;
    this.onQueueEndCallback = onEnd || null;
    this.isSpeakingState = true;
    this.isPausedState = false;
    this.isProcessingQueue = true;

    this.playNextSentenceInQueue(onError);
  }

  private async playNextSentenceInQueue(onError?: (err: any) => void) {
    if (!this.isProcessingQueue || this.currentQueueIndex >= this.sentenceQueue.length) {
      this.finishPlayback();
      return;
    }

    const currentSentence = this.sentenceQueue[this.currentQueueIndex];
    const isFirst = this.currentQueueIndex === 0;

    if (isFirst) {
      this.onQueueStartCallback?.();
    }

    // Detect if sentence is Hindi (Devanagari) or conversational Hinglish (Romanized Hindi)
    const hasDevanagari = /[\u0900-\u097F]/.test(currentSentence);
    const hasHinglish = /\b(kya|kaise|karna|karein|karo|karte|karta|kartin|hai|hain|hoon|ho|aap|aapka|aapke|aapki|tum|hum|humara|mera|meri|mere|yeh|woh|isme|usme|kuch|kuchh|accha|achha|theek|thik|batao|batayein|sakte|sakta|sakti|nahi|nhi|mat|bhi|aur|lekin|magar|kyunki|isliye|shukriya|dhanyawaad|dhanyavad|namaste|pranam)\b/i.test(currentSentence);
    const isHindi = hasDevanagari || hasHinglish || this.settings.language === 'hi';
    const langCode: 'en' | 'hi' = isHindi ? 'hi' : 'en';

    // Engine 1: Neural Studio Voice API (Google Neural Audio)
    if (this.settings.voiceMode === 'neural') {
      try {
        await this.playNeuralAudioChunk(currentSentence, langCode);
        if (!this.isProcessingQueue) return;

        // Natural conversational breathing pause between thoughts (~220ms)
        this.currentQueueIndex++;
        setTimeout(() => {
          if (this.isProcessingQueue && !this.isPausedState) {
            this.playNextSentenceInQueue(onError);
          }
        }, 220);
        return;
      } catch (err) {
        console.warn('Neural audio playback fallback to browser voice:', err);
        // Fallback to browser neural voice
      }
    }

    // Engine 2: Browser Online Natural Voice
    this.playBrowserSpeechChunk(currentSentence, langCode, () => {
      if (!this.isProcessingQueue) return;
      this.currentQueueIndex++;
      // Natural breath pause between sentences
      setTimeout(() => {
        if (this.isProcessingQueue && !this.isPausedState) {
          this.playNextSentenceInQueue(onError);
        }
      }, 200);
    }, onError);
  }

  /**
   * Plays a sentence chunk using the Server Neural Audio API
   */
  private playNeuralAudioChunk(sentence: string, lang: 'en' | 'hi'): Promise<void> {
    return new Promise(async (resolve, reject) => {
      try {
        this.audioAbortController = new AbortController();

        const res = await fetch('/api/voice/synthesize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: sentence,
            language: lang,
            speed: this.settings.speed,
          }),
          signal: this.audioAbortController.signal,
        });

        if (!res.ok) {
          throw new Error(`Neural TTS returned HTTP ${res.status}`);
        }

        const blob = await res.blob();
        const audioUrl = URL.createObjectURL(blob);
        const audio = new Audio(audioUrl);
        audio.volume = Math.max(0, Math.min(1, this.settings.volume));
        audio.playbackRate = Math.max(0.75, Math.min(1.5, this.settings.speed));

        this.currentAudio = audio;

        audio.onended = () => {
          URL.revokeObjectURL(audioUrl);
          this.currentAudio = null;
          resolve();
        };

        audio.onerror = (e) => {
          URL.revokeObjectURL(audioUrl);
          this.currentAudio = null;
          reject(e);
        };

        await audio.play();
      } catch (err) {
        this.currentAudio = null;
        reject(err);
      }
    });
  }

  /**
   * Plays a sentence chunk using the Browser Speech Synthesis engine
   */
  private playBrowserSpeechChunk(
    sentence: string,
    lang: 'en' | 'hi',
    onDone: () => void,
    onError?: (err: any) => void
  ) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onDone();
      return;
    }

    const clean = cleanTextForSpeech(sentence);
    if (!clean) {
      onDone();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(clean);
    const voice = this.selectBestBrowserVoice(lang);
    if (voice) {
      utterance.voice = voice;
    }

    utterance.rate = Math.max(0.75, Math.min(1.4, this.settings.speed));
    utterance.pitch = Math.max(0.8, Math.min(1.2, this.settings.pitch));
    utterance.volume = Math.max(0, Math.min(1, this.settings.volume));

    utterance.onend = () => {
      this.currentUtterance = null;
      onDone();
    };

    utterance.onerror = (e) => {
      this.currentUtterance = null;
      if (e.error !== 'interrupted' && e.error !== 'canceled') {
        onError?.(e);
      }
      onDone();
    };

    this.currentUtterance = utterance;
    window.speechSynthesis.speak(utterance);
  }

  private finishPlayback() {
    this.isSpeakingState = false;
    this.isPausedState = false;
    this.isProcessingQueue = false;
    this.sentenceQueue = [];
    this.currentQueueIndex = 0;
    this.currentAudio = null;
    this.currentUtterance = null;
    this.onQueueEndCallback?.();
  }

  public pause() {
    this.isPausedState = true;
    if (this.currentAudio) {
      this.currentAudio.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
    }
  }

  public resume() {
    if (!this.isPausedState) return;
    this.isPausedState = false;

    if (this.currentAudio) {
      this.currentAudio.play().catch(() => {});
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
    } else if (this.isProcessingQueue) {
      this.playNextSentenceInQueue();
    }
  }

  public stop() {
    this.isProcessingQueue = false;
    this.isSpeakingState = false;
    this.isPausedState = false;

    // Abort active fetch
    if (this.audioAbortController) {
      try { this.audioAbortController.abort(); } catch {}
      this.audioAbortController = null;
    }

    // Stop HTMLAudioElement
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch {}
      this.currentAudio = null;
    }

    // Cancel Web Speech API
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
      this.currentUtterance = null;
    }

    this.sentenceQueue = [];
    this.currentQueueIndex = 0;
  }

  public getCurrentUtterance(): SpeechSynthesisUtterance | null {
    return this.currentUtterance;
  }

  public isSpeaking(): boolean {
    if (this.currentAudio && !this.currentAudio.paused) return true;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      return window.speechSynthesis.speaking;
    }
    return this.isSpeakingState;
  }

  public setRate(rate: number) {
    this.saveSettings({ speed: Math.max(0.7, Math.min(1.8, rate)) });
  }

  public setVolume(vol: number) {
    this.saveSettings({ volume: Math.max(0, Math.min(1, vol)) });
  }

  public setPitch(pitch: number) {
    this.saveSettings({ pitch: Math.max(0.7, Math.min(1.5, pitch)) });
  }

  public setVoiceMode(mode: 'neural' | 'browser') {
    this.saveSettings({ voiceMode: mode });
  }
}

export const speechSynthesizer = new AureliVoiceSynthesizer();
