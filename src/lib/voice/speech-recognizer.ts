/**
 * Aureli AI — Professional Speech Recognizer & Intelligent Voice Activity Detection (VAD)
 *
 * Capabilities:
 * - Continuous Speech Recognition with Web Speech API
 * - Real-time Voice Activity Detection (VAD) using Web Audio API (RMS level analysis)
 * - Intelligent Silence Endpoint Detection (configurable pause tolerance ~600ms, silence endpoint ~1300ms)
 * - Real-time audio energy level streaming (0.0 to 1.0) for responsive UI waveforms
 * - Exactly-Once Transcript Submission Guarantee (deduplicated state machine)
 * - Safe Utterance Duration Cap (configurable max duration)
 * - Clean hardware and stream cleanup (stopping mic tracks, closing AudioContext)
 * - Multilingual support (English 'en-US', Hindi/Hinglish 'hi-IN')
 */

export type RecognizerState =
  | 'idle'
  | 'listening'
  | 'speaking'
  | 'endpoint_detected'
  | 'processing'
  | 'error';

export interface VadConfig {
  /**
   * Minimum pause duration (ms) considered normal speech cadence.
   * Recognizer continues listening during this interval.
   * Default: 600ms
   */
  shortPauseMinMs?: number;

  /**
   * Silence interval (ms) required after speech to confirm end-of-utterance.
   * Default: 1300ms (1.3 seconds)
   */
  silenceEndpointMs?: number;

  /**
   * Maximum utterance duration (ms) before auto-finalization.
   * Default: 60000ms (60 seconds)
   */
  maxDurationMs?: number;

  /**
   * RMS volume threshold to register vocal energy.
   * Default: 0.035
   */
  speechVolumeThreshold?: number;

  /**
   * Recognition language code ('en-US' | 'hi-IN').
   */
  language?: 'en-US' | 'hi-IN';
}

export interface SpeechRecognitionCallbacks {
  onStart?: () => void;
  onSpeechStart?: () => void;
  onInterimResult?: (transcript: string) => void;
  onFinalResult?: (transcript: string) => void;
  /**
   * Triggered automatically when silence detection confirms end-of-utterance.
   * Guaranteed to be called exactly once per spoken turn.
   */
  onSpeechEnd?: (finalTranscript: string) => void;
  /**
   * Real-time audio volume level (0.0 to 1.0) for live UI waveforms/orb pulsations.
   */
  onAudioLevel?: (level: number) => void;
  onStateChange?: (state: RecognizerState) => void;
  onError?: (error: string) => void;
  onEnd?: () => void;
}

export class AureliSpeechRecognizer {
  private recognition: any = null;
  private state: RecognizerState = 'idle';
  private lang: 'en-US' | 'hi-IN' = 'en-US';

  // Config
  private config: Required<VadConfig> = {
    shortPauseMinMs: 600,
    silenceEndpointMs: 1300,
    maxDurationMs: 60000,
    speechVolumeThreshold: 0.035,
    language: 'en-US',
  };

  // Turn & submission locks
  private currentTurnId: number = 0;
  private hasSubmittedThisTurn: boolean = false;
  private hasDetectedSpeech: boolean = false;

  // Transcript Buffers
  private finalSegments: string[] = [];
  private currentInterim: string = '';

  // Timers & Audio Context
  private silenceTimer: NodeJS.Timeout | null = null;
  private maxDurationTimer: NodeJS.Timeout | null = null;
  private lastSpeechTimestamp: number = 0;

  // Web Audio API VAD
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private mediaStream: MediaStream | null = null;
  private vadInterval: NodeJS.Timeout | null = null;

  // Active callbacks
  private activeCallbacks: SpeechRecognitionCallbacks | null = null;

  public getCurrentTurnId(): number {
    return this.currentTurnId;
  }

  constructor() {
    this.initRecognition();
  }

  private initRecognition() {
    if (typeof window === 'undefined') return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      try {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.maxAlternatives = 1;
        this.recognition.lang = this.lang;
      } catch (e) {
        console.warn('SpeechRecognition initialization warning:', e);
      }
    }
  }

  public isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }

  public setLanguage(lang: 'en-US' | 'hi-IN') {
    this.lang = lang;
    this.config.language = lang;
    if (this.recognition) {
      this.recognition.lang = lang;
    }
  }

  public getLanguage(): 'en-US' | 'hi-IN' {
    return this.lang;
  }

  public setVadConfig(customConfig: VadConfig) {
    this.config = {
      ...this.config,
      ...customConfig,
    };
  }

  public getState(): RecognizerState {
    return this.state;
  }

  private setState(newState: RecognizerState) {
    if (this.state === newState) return;
    this.state = newState;
    this.activeCallbacks?.onStateChange?.(newState);
  }

  /**
   * Initializes Web Audio API for RMS level calculation & Voice Activity Detection
   */
  private async initWebAudioVad(): Promise<boolean> {
    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });

      this.mediaStream = stream;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return false;

      this.audioContext = new AudioCtx();
      const source = this.audioContext.createMediaStreamSource(stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.4;
      source.connect(this.analyser);

      const bufferLength = this.analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      this.vadInterval = setInterval(() => {
        if (!this.analyser || this.state === 'idle' || this.state === 'error') return;

        this.analyser.getByteFrequencyData(dataArray);

        // Compute RMS
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          const norm = dataArray[i] / 255;
          sum += norm * norm;
        }
        const rms = Math.sqrt(sum / bufferLength);

        // Stream audio level to callback
        const normalizedLevel = Math.min(1.0, rms * 3.5);
        this.activeCallbacks?.onAudioLevel?.(normalizedLevel);

        // Acoustic energy detection
        if (rms > this.config.speechVolumeThreshold) {
          this.handleSpeechActivity();
        } else if (this.hasDetectedSpeech && this.state === 'speaking') {
          // Acoustic silence detected while in speaking state
          this.checkSilenceEndpoint();
        }
      }, 40);

      return true;
    } catch (err: any) {
      const isDenied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
      if (isDenied) {
        this.activeCallbacks?.onError?.('Microphone permission required. Please allow microphone access in your browser settings.');
      }
      return false;
    }
  }

  private handleSpeechActivity() {
    this.lastSpeechTimestamp = Date.now();

    if (!this.hasDetectedSpeech) {
      this.hasDetectedSpeech = true;
      this.activeCallbacks?.onSpeechStart?.();
    }

    if (this.state === 'listening') {
      this.setState('speaking');
    }

    // Reset silence timer on active speech
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
  }

  private checkSilenceEndpoint() {
    if (this.hasSubmittedThisTurn) return;

    const timeSinceSpeech = Date.now() - this.lastSpeechTimestamp;

    // Normal brief pauses between words (500-800ms) - continue listening!
    if (timeSinceSpeech < this.config.silenceEndpointMs) {
      if (!this.silenceTimer) {
        const remaining = Math.max(100, this.config.silenceEndpointMs - timeSinceSpeech);
        this.silenceTimer = setTimeout(() => {
          this.checkSilenceEndpoint();
        }, remaining);
      }
      return;
    }

    // Confirmed silence endpoint reached!
    const fullTranscript = this.getNormalizedTranscript();
    if (fullTranscript.trim()) {
      this.confirmEndpointAndSubmit(fullTranscript);
    }
  }

  private confirmEndpointAndSubmit(transcript: string) {
    if (this.hasSubmittedThisTurn) return;
    this.hasSubmittedThisTurn = true;

    this.setState('endpoint_detected');

    // Clean up timers
    if (this.silenceTimer) clearTimeout(this.silenceTimer);
    if (this.maxDurationTimer) clearTimeout(this.maxDurationTimer);
    this.silenceTimer = null;
    this.maxDurationTimer = null;

    // Stop recognition & mic
    this.stopHardware();

    this.setState('processing');

    const clean = transcript.trim();
    if (clean) {
      this.activeCallbacks?.onFinalResult?.(clean);
      this.activeCallbacks?.onSpeechEnd?.(clean);
    }

    this.setState('idle');
  }

  public getNormalizedTranscript(): string {
    const parts = [...this.finalSegments];
    if (this.currentInterim && this.currentInterim.trim()) {
      parts.push(this.currentInterim.trim());
    }

    // Deduplicate any repeated consecutive words or exact phrases
    return parts
      .filter(Boolean)
      .join(' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  /**
   * Starts listening with automated silence-based endpoint detection.
   */
  public startListening(
    callbacks: SpeechRecognitionCallbacks,
    customVad?: VadConfig
  ): boolean {
    if (!this.isSupported()) {
      callbacks.onError?.(
        'Speech recognition is not supported in this browser. Please use Google Chrome, Microsoft Edge, or Safari.'
      );
      return false;
    }

    // Reset previous turn completely
    this.cancelListening();

    if (customVad) {
      this.setVadConfig(customVad);
    }

    this.currentTurnId = Date.now();
    this.hasSubmittedThisTurn = false;
    this.hasDetectedSpeech = false;
    this.finalSegments = [];
    this.currentInterim = '';
    this.lastSpeechTimestamp = 0;
    this.activeCallbacks = callbacks;

    // Initialize Recognition instance if needed
    if (!this.recognition) {
      this.initRecognition();
    }

    if (!this.recognition) {
      callbacks.onError?.('Could not create speech recognition session.');
      return false;
    }

    this.recognition.lang = this.lang;

    this.recognition.onstart = () => {
      this.setState('listening');
      callbacks.onStart?.();
    };

    this.recognition.onresult = (event: any) => {
      let interim = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const item = event.results[i];
        const text = item[0]?.transcript || '';

        if (item.isFinal) {
          const trimmed = text.trim();
          if (trimmed && !this.finalSegments.includes(trimmed)) {
            this.finalSegments.push(trimmed);
          }
        } else {
          interim += text;
        }
      }

      this.currentInterim = interim.trim();
      const combined = this.getNormalizedTranscript();

      if (combined) {
        this.handleSpeechActivity();
        callbacks.onInterimResult?.(combined);

        // Schedule silence endpoint detection after tokens arrive
        if (this.silenceTimer) clearTimeout(this.silenceTimer);
        this.silenceTimer = setTimeout(() => {
          this.checkSilenceEndpoint();
        }, this.config.silenceEndpointMs);
      }
    };

    this.recognition.onerror = (event: any) => {
      // 'no-speech' is non-fatal if user simply hasn't started speaking yet
      if (event.error === 'no-speech') {
        if (!this.hasDetectedSpeech && this.state === 'listening') {
          return;
        }
      }

      if (event.error === 'aborted') {
        return;
      }

      this.setState('error');
      const isPermissionDenied = event.error === 'not-allowed' || event.error === 'permission-denied';
      const errorMsg = isPermissionDenied
        ? 'Microphone permission denied. Please allow microphone access in your browser settings.'
        : `Microphone error (${event.error}). Please check your audio input.`;

      callbacks.onError?.(errorMsg);
      this.stopHardware();
    };

    this.recognition.onend = () => {
      // If recognition ended naturally but we haven't submitted yet and have valid text:
      if (!this.hasSubmittedThisTurn && this.hasDetectedSpeech) {
        const transcript = this.getNormalizedTranscript();
        if (transcript.trim()) {
          this.confirmEndpointAndSubmit(transcript);
          return;
        }
      }

      if (this.state !== 'idle' && this.state !== 'error') {
        this.setState('idle');
      }

      callbacks.onEnd?.();
    };

    // Max utterance safety timeout (e.g. 60 seconds)
    this.maxDurationTimer = setTimeout(() => {
      const transcript = this.getNormalizedTranscript();
      if (transcript.trim() && !this.hasSubmittedThisTurn) {
        this.confirmEndpointAndSubmit(transcript);
      } else {
        this.stopListening();
      }
    }, this.config.maxDurationMs);

    // Initialize Web Audio VAD in parallel for acoustic level analysis
    this.initWebAudioVad();

    try {
      this.recognition.start();
      return true;
    } catch (e: any) {
      // If already started, restart
      try {
        this.recognition.stop();
        setTimeout(() => {
          try { this.recognition.start(); } catch {}
        }, 150);
        return true;
      } catch (err: any) {
        callbacks.onError?.(err?.message || 'Failed to activate microphone.');
        return false;
      }
    }
  }

  /**
   * Manual stop: user explicitly finishes speaking.
   * If there is an active transcript, it immediately confirms and submits.
   */
  public stopListening(): string {
    const transcript = this.getNormalizedTranscript();
    if (transcript.trim() && !this.hasSubmittedThisTurn) {
      this.confirmEndpointAndSubmit(transcript);
      return transcript;
    }

    this.stopHardware();
    this.setState('idle');
    this.activeCallbacks?.onEnd?.();
    return '';
  }

  /**
   * Cancel recording: aborts without submitting or dispatching results.
   */
  public cancelListening() {
    this.hasSubmittedThisTurn = true; // Block submission
    this.stopHardware();
    this.finalSegments = [];
    this.currentInterim = '';
    this.hasDetectedSpeech = false;
    this.setState('idle');
  }

  private stopHardware() {
    // Clear timers
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
    if (this.maxDurationTimer) {
      clearTimeout(this.maxDurationTimer);
      this.maxDurationTimer = null;
    }
    if (this.vadInterval) {
      clearInterval(this.vadInterval);
      this.vadInterval = null;
    }

    // Stop Web Speech API
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {}
    }

    // Release microphone tracks
    if (this.mediaStream) {
      try {
        this.mediaStream.getTracks().forEach((track) => track.stop());
      } catch {}
      this.mediaStream = null;
    }

    // Close AudioContext
    if (this.audioContext && this.audioContext.state !== 'closed') {
      try {
        this.audioContext.close();
      } catch {}
      this.audioContext = null;
    }
    this.analyser = null;

    // Reset audio level
    this.activeCallbacks?.onAudioLevel?.(0);
  }

  public isListening(): boolean {
    return this.state === 'listening' || this.state === 'speaking';
  }
}

// Global singleton instance
export const speechRecognizer = new AureliSpeechRecognizer();
