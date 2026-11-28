'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Settings,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Eye,
  EyeOff,
  Trash2,
  Upload,
  RefreshCw,
  User,
  CreditCard,
  ExternalLink,
  Cpu,
  Sliders,
  ShieldCheck,
  Check,
  Volume2,
  Play,
  Square,
  Sparkles,
  Edit3,
  Mail,
  AlertCircle,
} from 'lucide-react';
import { speechSynthesizer, VoiceSettings, DEFAULT_VOICE_SETTINGS } from '@/lib/voice/speech-synthesizer';

export interface ProviderItemState {
  provider: 'gemini' | 'openai' | 'anthropic' | 'groq';
  name: string;
  iconSrc: string;
  isConfigured: boolean;
  hasCustomKey: boolean;
  connectionStatus: 'CONNECTED' | 'FAILED' | 'UNTESTED';
  lastTestedAt: string | null;
  maskedKey: string;
}

export function SettingsModal({
  isOpen,
  onClose,
  currentAvatar = '/images/profiles/default-avatar.webp',
  currentName = 'Sarah Chen',
  currentEmail = 'sarah.chen@aureli.ai',
  onAvatarUpdated,
  onProfileUpdated,
}: {
  isOpen: boolean;
  onClose: () => void;
  currentAvatar?: string;
  currentName?: string;
  currentEmail?: string;
  onAvatarUpdated?: (url: string) => void;
  onProfileUpdated?: (profile: { name: string; email: string; avatar?: string }) => void;
}) {
  const [activeTab, setActiveTab] = useState<'providers' | 'profile' | 'voice' | 'preferences'>('providers');

  // Providers state - Central NEXUS v1.0.0 Engine
  const [providers, setProviders] = useState<ProviderItemState[]>([
    {
      provider: 'gemini',
      name: 'NEXUS v1.0.0 Central Engine',
      iconSrc: '/images/providers/gemini.svg',
      isConfigured: true,
      hasCustomKey: false,
      connectionStatus: 'CONNECTED',
      lastTestedAt: null,
      maskedKey: '',
    },
  ]);

  // Key inputs & visibility toggles
  const [inputKeys, setInputKeys] = useState<Record<string, string>>({
    gemini: '',
    openai: '',
    anthropic: '',
    groq: '',
  });
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [savingProvider, setSavingProvider] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<{ [key: string]: { text: string; success: boolean } }>({});

  // Profile state
  const [userName, setUserName] = useState<string>(currentName);
  const [userEmail, setUserEmail] = useState<string>(currentEmail);
  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(false);
  const [editName, setEditName] = useState<string>(currentName);
  const [editEmail, setEditEmail] = useState<string>(currentEmail);
  const [isSavingProfile, setIsSavingProfile] = useState<boolean>(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  // Profile avatar state
  const [avatarPreview, setAvatarPreview] = useState<string>(currentAvatar);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarMessage, setAvatarMessage] = useState<string | null>(null);
  const [avatarMessageType, setAvatarMessageType] = useState<'info' | 'success' | 'error'>('info');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Password change state
  const [showPasswordSection, setShowPasswordSection] = useState<boolean>(false);
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [isSavingPassword, setIsSavingPassword] = useState<boolean>(false);

  // General Preferences state
  const [preferredModel, setPreferredModel] = useState<string>('gemini-3.1-flash-lite');
  const [preferredTheme, setPreferredTheme] = useState<string>('dark');
  const [preferencesSavedMessage, setPreferencesSavedMessage] = useState<string | null>(null);

  // Voice Settings state
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>(DEFAULT_VOICE_SETTINGS);
  const [isPlayingTestVoice, setIsPlayingTestVoice] = useState(false);

  // Load status and profile on open
  useEffect(() => {
    if (isOpen) {
      fetchStatus();
      fetchProfile();
      setAvatarPreview(currentAvatar);
      setUserName(currentName);
      setUserEmail(currentEmail);
      setEditName(currentName);
      setEditEmail(currentEmail);
      setIsEditingProfile(false);
      setProfileError(null);
      setProfileSuccess(null);
      setSelectedFile(null);
      setZoomLevel(1);
      setAvatarMessage(null);
      setShowPasswordSection(false);
      setNewPassword('');
      setConfirmPassword('');
      setPasswordError(null);
      setPasswordSuccess(null);

      // Load voice settings from synthesizer
      setVoiceSettings(speechSynthesizer.getSettings());

      // Load preferences from localStorage
      if (typeof window !== 'undefined') {
        const savedModel = localStorage.getItem('aureli_preferred_model');
        if (savedModel) setPreferredModel(savedModel);
        const savedTheme = localStorage.getItem('aureli_preferred_theme');
        if (savedTheme) setPreferredTheme(savedTheme);
      }
    }
  }, [isOpen, currentAvatar, currentName, currentEmail]);

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/profile');
      if (res.ok) {
        const data = await res.json();
        if (data.profile) {
          setUserName(data.profile.name);
          setUserEmail(data.profile.email);
          setEditName(data.profile.name);
          setEditEmail(data.profile.email);
          if (data.profile.avatar) {
            setAvatarPreview(data.profile.avatar);
          }
        }
      }
    } catch {}
  };

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/providers/status');
      if (res.ok) {
        const data = await res.json();
        if (data.providers) {
          setProviders((prev) =>
            prev.map((item) => {
              const remote = data.providers.find((p: any) => p.provider === item.provider);
              return remote ? { ...item, ...remote } : item;
            })
          );
        }
      }
    } catch {}
  };

  const handleSaveProfile = async () => {
    setProfileError(null);
    setProfileSuccess(null);

    const trimmedName = editName.trim();
    const trimmedEmail = editEmail.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setProfileError('Name must be at least 2 characters long.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setProfileError('Please enter a valid email address (e.g. name@domain.com).');
      return;
    }

    setIsSavingProfile(true);

    try {
      const res = await fetch('/api/profile/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to update profile.');
      }

      setUserName(trimmedName);
      setUserEmail(trimmedEmail);
      setIsEditingProfile(false);
      setProfileSuccess('Profile updated successfully in MySQL database.');

      if (onProfileUpdated) {
        onProfileUpdated({
          name: trimmedName,
          email: trimmedEmail,
          avatar: avatarPreview,
        });
      }

      setTimeout(() => setProfileSuccess(null), 4000);
    } catch (err: any) {
      setProfileError(err.message || 'Error updating profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleVoiceSettingChange = (patch: Partial<VoiceSettings>) => {
    const updated = { ...voiceSettings, ...patch };
    setVoiceSettings(updated);
    speechSynthesizer.saveSettings(patch);
  };

  const handlePlayVoiceSample = () => {
    if (isPlayingTestVoice) {
      speechSynthesizer.stop();
      setIsPlayingTestVoice(false);
      return;
    }

    setIsPlayingTestVoice(true);
    const sampleText =
      voiceSettings.language === 'hi'
        ? 'नमस्ते! मैं ऑरेली एआई हूँ, आपकी बुद्धिमान और स्वाभाविक वॉयस असिस्टेंट।'
        : 'Hello! I am Aureli AI, your intelligent and natural conversational assistant. How can I assist you today?';

    speechSynthesizer.speak(
      sampleText,
      () => setIsPlayingTestVoice(true),
      () => setIsPlayingTestVoice(false),
      () => setIsPlayingTestVoice(false)
    );
  };

  const handleSaveKey = async (provider: 'gemini' | 'openai' | 'anthropic' | 'groq') => {
    const rawKey = inputKeys[provider]?.trim();
    if (!rawKey) return;

    setSavingProvider(provider);
    setStatusFeedback((prev) => ({ ...prev, [provider]: { text: 'Encrypting and saving...', success: true } }));

    try {
      const res = await fetch('/api/providers/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, apiKey: rawKey }),
      });

      if (res.ok) {
        setStatusFeedback((prev) => ({
          ...prev,
          [provider]: { text: 'Saved and encrypted in database.', success: true },
        }));
        setInputKeys((prev) => ({ ...prev, [provider]: '' }));
        fetchStatus();
      } else {
        const errorData = await res.json();
        setStatusFeedback((prev) => ({
          ...prev,
          [provider]: { text: errorData.error || 'Failed to save key.', success: false },
        }));
      }
    } catch {
      setStatusFeedback((prev) => ({
        ...prev,
        [provider]: { text: 'Network connection error.', success: false },
      }));
    } finally {
      setSavingProvider(null);
      setTimeout(() => {
        setStatusFeedback((prev) => {
          const next = { ...prev };
          delete next[provider];
          return next;
        });
      }, 5000);
    }
  };

  const handleTestKey = async (provider: string) => {
    setTestingProvider(provider);
    setStatusFeedback((prev) => ({ ...prev, [provider]: { text: 'Testing connection to provider API...', success: true } }));

    try {
      const res = await fetch('/api/providers/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setStatusFeedback((prev) => ({
          ...prev,
          [provider]: { text: data.message || 'Connection verified successfully.', success: true },
        }));
        fetchStatus();
      } else {
        setStatusFeedback((prev) => ({
          ...prev,
          [provider]: { text: data.message || 'Connection test failed.', success: false },
        }));
      }
    } catch {
      setStatusFeedback((prev) => ({
        ...prev,
        [provider]: { text: 'Error executing test request.', success: false },
      }));
    } finally {
      setTestingProvider(null);
      setTimeout(() => {
        setStatusFeedback((prev) => {
          const next = { ...prev };
          delete next[provider];
          return next;
        });
      }, 5000);
    }
  };

  const handleRemoveKey = async (provider: string) => {
    if (!confirm(`Are you sure you want to remove your custom key for ${provider}?`)) return;

    try {
      const res = await fetch('/api/providers/remove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider }),
      });

      if (res.ok) {
        fetchStatus();
      }
    } catch {}
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setAvatarMessage('Only JPG, PNG, and WebP image formats are supported.');
      setAvatarMessageType('error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setAvatarMessage('Avatar file size must be less than 5 MB.');
      setAvatarMessageType('error');
      return;
    }

    setSelectedFile(file);
    setAvatarMessage(null);
    setZoomLevel(1);

    const reader = new FileReader();
    reader.onload = () => {
      setAvatarPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleCancelAvatarSelect = () => {
    setSelectedFile(null);
    setAvatarPreview(currentAvatar);
    setZoomLevel(1);
    setAvatarMessage(null);
  };

  const handleUploadAvatar = async () => {
    if (!selectedFile) return;

    setIsUploadingAvatar(true);
    setAvatarMessage('Processing and saving profile photo...');
    setAvatarMessageType('info');

    try {
      const img = document.createElement('img');
      img.src = avatarPreview;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error('Failed to load image for canvas cropping.'));
      });

      const canvas = document.createElement('canvas');
      const size = 400;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        ctx.fillStyle = '#10162B';
        ctx.fillRect(0, 0, size, size);

        const scale = zoomLevel;
        const w = size * scale;
        const h = (img.height / (img.width || 1)) * w;
        const x = (size - w) / 2;
        const y = (size - h) / 2;

        ctx.drawImage(img, x, y, w, h);
      }

      const croppedBase64 = canvas.toDataURL('image/jpeg', 0.92);

      const formData = new FormData();
      formData.append('croppedImage', croppedBase64);
      formData.append('base64', croppedBase64);
      formData.append('file', selectedFile);
      formData.append('fileName', selectedFile.name);

      const res = await fetch('/api/profile/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to upload avatar');
      }

      const versionedUrl = `${data.avatarUrl}?v=${Date.now()}`;
      setAvatarPreview(versionedUrl);
      setSelectedFile(null);
      setAvatarMessage('Profile photo saved and synchronized successfully!');
      setAvatarMessageType('success');

      if (onAvatarUpdated) {
        onAvatarUpdated(data.avatarUrl);
      }
      if (onProfileUpdated) {
        onProfileUpdated({ name: userName, email: userEmail, avatar: data.avatarUrl });
      }
    } catch (err: any) {
      setAvatarMessage(err.message || 'Avatar upload failed.');
      setAvatarMessageType('error');
    } finally {
      setIsUploadingAvatar(false);
      setTimeout(() => setAvatarMessage(null), 5000);
    }
  };

  const handleRestoreDefaultAvatar = async () => {
    try {
      setIsUploadingAvatar(true);
      const res = await fetch('/api/profile/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'remove_photo' }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to restore default avatar');
      }

      const defaultPath = '/images/profiles/default-avatar.webp';
      setAvatarPreview(defaultPath);
      setSelectedFile(null);
      setAvatarMessage('Default avatar restored.');
      setAvatarMessageType('success');

      if (onAvatarUpdated) {
        onAvatarUpdated(defaultPath);
      }
      if (onProfileUpdated) {
        onProfileUpdated({ name: userName, email: userEmail, avatar: defaultPath });
      }
    } catch (err: any) {
      setAvatarMessage(err.message || 'Failed to restore default avatar.');
      setAvatarMessageType('error');
    } finally {
      setIsUploadingAvatar(false);
      setTimeout(() => setAvatarMessage(null), 4000);
    }
  };

  const handleSavePassword = async () => {
    if (!newPassword) {
      setPasswordError('Please enter a new password.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters in length.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match. Please verify.');
      return;
    }

    setIsSavingPassword(true);
    setPasswordError(null);
    setPasswordSuccess(null);

    try {
      const res = await fetch('/api/profile/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update password');
      }

      setPasswordSuccess('Password updated successfully.');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        setPasswordSuccess(null);
        setShowPasswordSection(false);
      }, 3000);
    } catch (err: any) {
      setPasswordError(err.message || 'Failed to update password.');
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleSavePreferences = (model?: string, theme?: string) => {
    const nextModel = model ?? preferredModel;
    const nextTheme = theme ?? preferredTheme;
    if (model) setPreferredModel(nextModel);
    if (theme) setPreferredTheme(nextTheme);

    try {
      localStorage.setItem('aureli_preferred_model', nextModel);
      localStorage.setItem('aureli_preferred_theme', nextTheme);
      setPreferencesSavedMessage('Preferences saved successfully.');
      setTimeout(() => setPreferencesSavedMessage(null), 3000);
    } catch {}
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-[#10162B] border border-[#303858] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#303858] bg-[#0D1224] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#783BFF] to-[#9250FF] flex items-center justify-center shadow-[0_0_15px_rgba(120,59,255,0.4)]">
              <Settings size={16} className="text-white" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white tracking-tight">Aureli AI Settings</h2>
              <p className="text-[11px] text-[#A6ADC5]">Profile details, natural voice synthesis & API configuration</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#A6ADC5] hover:text-white hover:bg-white/[0.06] transition-colors text-sm"
          >
            ✕
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#303858] px-3 sm:px-5 bg-[#0D1224] overflow-x-auto scrollbar-none shrink-0 gap-1">
          <button
            onClick={() => setActiveTab('providers')}
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-xs font-medium transition-all shrink-0 ${
              activeTab === 'providers'
                ? 'border-[#783BFF] text-white'
                : 'border-transparent text-[#77809C] hover:text-[#A6ADC5]'
            }`}
          >
            <Sparkles size={14} className="text-[#C4A3FF]" /> NEXUS v1.0.0 Engine
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-xs font-medium transition-all shrink-0 ${
              activeTab === 'profile'
                ? 'border-[#783BFF] text-white'
                : 'border-transparent text-[#77809C] hover:text-[#A6ADC5]'
            }`}
          >
            <User size={14} /> Profile & Account
          </button>

          <button
            onClick={() => setActiveTab('voice')}
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-xs font-medium transition-all shrink-0 ${
              activeTab === 'voice'
                ? 'border-[#783BFF] text-white'
                : 'border-transparent text-[#77809C] hover:text-[#A6ADC5]'
            }`}
          >
            <Volume2 size={14} /> Voice & Audio
          </button>

          <button
            onClick={() => setActiveTab('preferences')}
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-xs font-medium transition-all shrink-0 ${
              activeTab === 'preferences'
                ? 'border-[#783BFF] text-white'
                : 'border-transparent text-[#77809C] hover:text-[#A6ADC5]'
            }`}
          >
            <Sliders size={14} /> Preferences
          </button>

          <Link
            href="/settings"
            onClick={onClose}
            className="flex items-center gap-1.5 py-2.5 px-3 border-b-2 border-transparent text-xs font-semibold text-[#C4A3FF] hover:text-white transition-all shrink-0 ml-auto"
            title="Open Complete Settings & Billing Hub"
          >
            <CreditCard size={13} />
            <span>Billing & All Settings</span>
            <ExternalLink size={11} className="opacity-70" />
          </Link>
        </div>

        {/* Tab Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1 scrollbar-thin">
          {/* TAB 1: AI PROVIDERS */}
          {activeTab === 'providers' && (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-[#171E37] border border-[#303858] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck size={18} className="text-[#10D99A] shrink-0" />
                  <div>
                    <h4 className="text-xs font-semibold text-white">Encrypted Vault Storage</h4>
                    <p className="text-[10px] text-[#A6ADC5]">
                      Keys are encrypted on the server with AES-256-GCM before saving to MySQL. Plaintext keys are never returned to the browser.
                    </p>
                  </div>
                </div>
              </div>

              {/* Provider List */}
              <div className="space-y-3">
                {providers.map((p) => {
                  const isGemini = p.provider === 'gemini';
                  const feedback = statusFeedback[p.provider];
                  const hasMaskedKey = p.isConfigured;

                  return (
                    <div
                      key={p.provider}
                      className="p-3.5 rounded-2xl bg-[#12182E] border border-[#303858] space-y-3 transition-colors hover:border-[#783BFF]/40"
                    >
                      {/* Provider Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-[#171E37] border border-[#303858] flex items-center justify-center p-1 relative overflow-hidden">
                            <Image
                              src={p.iconSrc}
                              alt={p.name}
                              width={20}
                              height={20}
                              className="object-contain"
                            />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-white">{p.name}</span>
                              {isGemini && (
                                <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-[#783BFF]/20 text-[#C4A3FF] border border-[#783BFF]/40">
                                  Sole Central Intelligence Core
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              {p.connectionStatus === 'CONNECTED' ? (
                                <span className="text-[10px] text-[#10D99A] flex items-center gap-1 font-medium">
                                  <CheckCircle2 size={11} /> Connected
                                </span>
                              ) : p.connectionStatus === 'FAILED' ? (
                                <span className="text-[10px] text-rose-400 flex items-center gap-1 font-medium">
                                  <XCircle size={11} /> Connection Failed
                                </span>
                              ) : hasMaskedKey ? (
                                <span className="text-[10px] text-[#C4A3FF] flex items-center gap-1 font-medium">
                                  <Check size={11} /> Configured
                                </span>
                              ) : (
                                <span className="text-[10px] text-[#77809C] flex items-center gap-1">
                                  <HelpCircle size={11} /> Not Configured
                                </span>
                              )}
                              {p.lastTestedAt && (
                                <span className="text-[9px] text-[#77809C]">
                                  • Tested: {new Date(p.lastTestedAt).toLocaleTimeString()}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-2">
                          {p.hasCustomKey && (
                            <button
                              onClick={() => handleRemoveKey(p.provider)}
                              title="Delete user API key"
                              className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                          <button
                            onClick={() => handleTestKey(p.provider)}
                            disabled={testingProvider === p.provider}
                            className="px-2.5 py-1.5 rounded-xl bg-[#171E37] border border-[#303858] text-[11px] font-medium text-white hover:border-[#783BFF] hover:bg-[#783BFF]/10 transition-all flex items-center gap-1.5 disabled:opacity-50"
                          >
                            <RefreshCw size={11} className={testingProvider === p.provider ? 'animate-spin' : ''} />
                            {testingProvider === p.provider ? 'Testing...' : 'Test Connection'}
                          </button>
                        </div>
                      </div>

                      {/* API Key Input */}
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <input
                            type={showKeys[p.provider] ? 'text' : 'password'}
                            value={inputKeys[p.provider]}
                            onChange={(e) =>
                              setInputKeys((prev) => ({ ...prev, [p.provider]: e.target.value }))
                            }
                            placeholder={hasMaskedKey ? '•••••••••••••••• (Saved in Encrypted Vault)' : `Enter ${p.name} API Key...`}
                            className="w-full pl-3 pr-8 py-2 rounded-xl bg-[#0B0E1F] border border-[#303858] text-xs text-white placeholder:text-[#525B7F] outline-none focus:border-[#783BFF] transition-all"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setShowKeys((prev) => ({ ...prev, [p.provider]: !prev[p.provider] }))
                            }
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#77809C] hover:text-white"
                          >
                            {showKeys[p.provider] ? <EyeOff size={13} /> : <Eye size={13} />}
                          </button>
                        </div>

                        <button
                          onClick={() => handleSaveKey(p.provider)}
                          disabled={savingProvider === p.provider || !inputKeys[p.provider]?.trim()}
                          className="px-3.5 py-2 rounded-xl bg-[#783BFF] hover:bg-[#9250FF] text-white text-xs font-medium transition-all shadow-[0_0_12px_rgba(120,59,255,0.4)] disabled:opacity-40 disabled:hover:bg-[#783BFF]"
                        >
                          {savingProvider === p.provider ? 'Saving...' : 'Save Key'}
                        </button>
                      </div>

                      {/* Status Feedback */}
                      {feedback && (
                        <div
                          className={`text-[10px] px-2.5 py-1 rounded-lg ${
                            feedback.success
                              ? 'bg-[#10D99A]/10 text-[#10D99A] border border-[#10D99A]/20'
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}
                        >
                          {feedback.text}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: PROFILE & ACCOUNT (WITH EDITABLE NAME, EMAIL, AVATAR & PASSWORD) */}
          {activeTab === 'profile' && (
            <div className="space-y-4">
              {/* Profile Avatar Card */}
              <div className="p-4 rounded-2xl bg-[#12182E] border border-[#303858] flex flex-col sm:flex-row items-center gap-5">
                <div className="flex flex-col items-center gap-2">
                  <div className="relative w-24 h-24 rounded-2xl overflow-hidden border-2 border-[#783BFF] shadow-[0_0_20px_rgba(120,59,255,0.35)] shrink-0 bg-[#171E37]">
                    <Image
                      src={avatarPreview}
                      alt="User Profile Avatar"
                      fill
                      unoptimized
                      priority
                      className="object-cover transition-transform duration-150"
                      style={{ transform: `scale(${zoomLevel})` }}
                    />
                  </div>
                  {selectedFile && (
                    <div className="flex items-center gap-1.5 w-24">
                      <span className="text-[9px] text-[#77809C]">Zoom</span>
                      <input
                        type="range"
                        min="1"
                        max="2.5"
                        step="0.1"
                        value={zoomLevel}
                        onChange={(e) => setZoomLevel(parseFloat(e.target.value))}
                        className="w-full h-1 bg-[#10162B] rounded-lg accent-[#783BFF] cursor-pointer"
                      />
                    </div>
                  )}
                </div>

                {/* Upload controls */}
                <div className="space-y-2 text-center sm:text-left flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-white">Profile Photo</h3>
                    {selectedFile && (
                      <span className="px-2 py-0.5 rounded-full bg-[#783BFF]/20 text-[#C4A3FF] text-[9px] font-medium border border-[#783BFF]/40">
                        Preview (Unsaved)
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#A6ADC5]">
                    Upload a JPG, JPEG, PNG, or WebP photo (max 5 MB). This updates your avatar across the navigation bar, sidebar, and conversation history.
                  </p>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileSelect}
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                    />

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingAvatar}
                      className="px-3 py-1.5 rounded-xl bg-[#171E37] border border-[#303858] text-xs font-medium text-white hover:border-[#783BFF] transition-all flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Upload size={13} /> {selectedFile ? 'Change Photo' : 'Choose Photo'}
                    </button>

                    {selectedFile && (
                      <>
                        <button
                          type="button"
                          onClick={handleUploadAvatar}
                          disabled={isUploadingAvatar}
                          className="px-3.5 py-1.5 rounded-xl bg-[#783BFF] hover:bg-[#9250FF] text-xs font-semibold text-white shadow-glowSubtle transition-all flex items-center gap-1.5 disabled:opacity-50"
                        >
                          {isUploadingAvatar ? (
                            <>
                              <RefreshCw size={12} className="animate-spin" /> Saving...
                            </>
                          ) : (
                            <>
                              <Check size={13} /> Save Photo
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleCancelAvatarSelect}
                          disabled={isUploadingAvatar}
                          className="px-3 py-1.5 rounded-xl bg-[#171E37] border border-[#303858] text-xs font-medium text-[#A6ADC5] hover:text-white transition-all disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </>
                    )}

                    {!selectedFile && (
                      <button
                        type="button"
                        onClick={handleRestoreDefaultAvatar}
                        disabled={isUploadingAvatar}
                        className="px-3 py-1.5 rounded-xl text-xs font-medium text-[#77809C] hover:text-white hover:bg-white/[0.05] transition-all flex items-center gap-1"
                        title="Reset to default Aureli avatar"
                      >
                        <Trash2 size={12} /> Remove Photo
                      </button>
                    )}
                  </div>

                  {avatarMessage && (
                    <div
                      className={`text-[11px] pt-1 flex items-center gap-1.5 ${
                        avatarMessageType === 'error'
                          ? 'text-rose-400'
                          : avatarMessageType === 'success'
                          ? 'text-emerald-400'
                          : 'text-[#C4A3FF]'
                      }`}
                    >
                      {avatarMessageType === 'success' && <CheckCircle2 size={12} />}
                      {avatarMessageType === 'error' && <AlertCircle size={12} />}
                      {avatarMessageType === 'info' && <RefreshCw size={12} className="animate-spin" />}
                      <span>{avatarMessage}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Editable Name & Email Section */}
              <div className="p-4 rounded-2xl bg-[#12182E] border border-[#303858] space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User size={15} className="text-[#C4A3FF]" />
                    <span className="text-xs font-semibold text-white">Account Details</span>
                  </div>

                  {!isEditingProfile && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditName(userName);
                        setEditEmail(userEmail);
                        setIsEditingProfile(true);
                        setProfileError(null);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#171E37] border border-[#303858] text-[11px] font-medium text-[#C4A3FF] hover:text-white hover:border-[#783BFF] transition-all flex items-center gap-1.5"
                    >
                      <Edit3 size={11} /> Edit Profile
                    </button>
                  )}
                </div>

                {/* Validation Feedback Notices */}
                {profileError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle size={14} className="shrink-0 text-rose-400" />
                    <span>{profileError}</span>
                  </div>
                )}

                {profileSuccess && (
                  <div className="p-2.5 rounded-xl bg-[#10D99A]/15 border border-[#10D99A]/30 text-[#10D99A] text-xs flex items-center gap-2">
                    <CheckCircle2 size={14} className="shrink-0 text-[#10D99A]" />
                    <span>{profileSuccess}</span>
                  </div>
                )}

                {isEditingProfile ? (
                  /* EDITING FORM */
                  <div className="space-y-3 pt-1">
                    <div>
                      <label className="block text-[11px] text-[#A6ADC5] mb-1 font-medium">
                        Full Name <span className="text-rose-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Enter your full name..."
                        className="w-full px-3 py-2 rounded-xl bg-[#0B0E1F] border border-[#303858] text-xs text-white placeholder:text-[#525B7F] outline-none focus:border-[#783BFF] transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#A6ADC5] mb-1 font-medium">
                        Email Address <span className="text-rose-400">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="email"
                          value={editEmail}
                          onChange={(e) => setEditEmail(e.target.value)}
                          placeholder="Enter your email address..."
                          className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#0B0E1F] border border-[#303858] text-xs text-white placeholder:text-[#525B7F] outline-none focus:border-[#783BFF] transition-all"
                        />
                        <Mail size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#77809C]" />
                      </div>
                      <span className="text-[10px] text-[#77809C] mt-1 block">
                        Changes are saved directly to MySQL database and reflect throughout the sidebar and navbar immediately.
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#303858]/60">
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingProfile(false);
                          setProfileError(null);
                        }}
                        disabled={isSavingProfile}
                        className="px-3 py-1.5 rounded-xl text-xs font-medium text-[#A6ADC5] hover:text-white hover:bg-white/[0.05] transition-all"
                      >
                        Cancel
                      </button>

                      <button
                        type="button"
                        onClick={handleSaveProfile}
                        disabled={isSavingProfile || !editName.trim() || !editEmail.trim()}
                        className="px-4 py-1.5 rounded-xl bg-[#783BFF] hover:bg-[#9250FF] text-white text-xs font-semibold shadow-glowSubtle transition-all flex items-center gap-1.5 disabled:opacity-40"
                      >
                        {isSavingProfile ? (
                          <>
                            <RefreshCw size={12} className="animate-spin" /> Saving...
                          </>
                        ) : (
                          <>
                            <Check size={13} /> Save Changes
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  /* READ-ONLY DISPLAY */
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-2.5 rounded-xl bg-[#0B0E1F] border border-[#303858]/50">
                      <label className="text-[10px] text-[#77809C] block uppercase font-mono tracking-wider mb-0.5">
                        Full Name
                      </label>
                      <div className="text-white font-medium text-xs truncate">{userName}</div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-[#0B0E1F] border border-[#303858]/50">
                      <label className="text-[10px] text-[#77809C] block uppercase font-mono tracking-wider mb-0.5">
                        Email Address
                      </label>
                      <div className="text-white font-medium text-xs truncate">{userEmail}</div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-[#0B0E1F] border border-[#303858]/50">
                      <label className="text-[10px] text-[#77809C] block uppercase font-mono tracking-wider mb-0.5">
                        Plan Subscription
                      </label>
                      <div className="text-[#10D99A] font-medium text-xs flex items-center gap-1">
                        <CheckCircle2 size={11} /> Pro Suite Active
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-[#0B0E1F] border border-[#303858]/50">
                      <label className="text-[10px] text-[#77809C] block uppercase font-mono tracking-wider mb-0.5">
                        Storage Engine
                      </label>
                      <div className="text-[#C4A3FF] font-medium text-xs">MySQL via Prisma</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Account Security & Password Section */}
              <div className="p-4 rounded-2xl bg-[#12182E] border border-[#303858] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={15} className="text-[#C4A3FF]" />
                    <span className="text-xs font-semibold text-white">Password & Security</span>
                  </div>

                  {!showPasswordSection && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowPasswordSection(true);
                        setPasswordError(null);
                        setPasswordSuccess(null);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#171E37] border border-[#303858] text-[11px] font-medium text-[#C4A3FF] hover:text-white hover:border-[#783BFF] transition-all flex items-center gap-1.5"
                    >
                      Change Password
                    </button>
                  )}
                </div>

                {passwordError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle size={14} className="shrink-0 text-rose-400" />
                    <span>{passwordError}</span>
                  </div>
                )}

                {passwordSuccess && (
                  <div className="p-2.5 rounded-xl bg-[#10D99A]/15 border border-[#10D99A]/30 text-[#10D99A] text-xs flex items-center gap-2">
                    <CheckCircle2 size={14} className="shrink-0 text-[#10D99A]" />
                    <span>{passwordSuccess}</span>
                  </div>
                )}

                {showPasswordSection ? (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-[#A6ADC5] mb-1 font-medium">
                          New Password <span className="text-rose-400">*</span>
                        </label>
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="At least 6 characters..."
                          className="w-full px-3 py-2 rounded-xl bg-[#0B0E1F] border border-[#303858] text-xs text-white placeholder:text-[#525B7F] outline-none focus:border-[#783BFF] transition-all"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] text-[#A6ADC5] mb-1 font-medium">
                          Confirm New Password <span className="text-rose-400">*</span>
                        </label>
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter new password..."
                          className="w-full px-3 py-2 rounded-xl bg-[#0B0E1F] border border-[#303858] text-xs text-white placeholder:text-[#525B7F] outline-none focus:border-[#783BFF] transition-all"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#303858]/60">
                      <button
                        type="button"
                        onClick={() => {
                          setShowPasswordSection(false);
                          setNewPassword('');
                          setConfirmPassword('');
                          setPasswordError(null);
                        }}
                        disabled={isSavingPassword}
                        className="px-3 py-1.5 rounded-xl text-xs font-medium text-[#A6ADC5] hover:text-white hover:bg-white/[0.05] transition-all"
                      >
                        Cancel
                      </button>

                      <button
                        type="button"
                        onClick={handleSavePassword}
                        disabled={isSavingPassword || !newPassword}
                        className="px-4 py-1.5 rounded-xl bg-[#783BFF] hover:bg-[#9250FF] text-white text-xs font-semibold shadow-glowSubtle transition-all flex items-center gap-1.5 disabled:opacity-40"
                      >
                        {isSavingPassword ? (
                          <>
                            <RefreshCw size={12} className="animate-spin" /> Updating...
                          </>
                        ) : (
                          <>
                            <Check size={13} /> Update Password
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#77809C]">
                    Manage your account credentials. Passwords are securely hashed with SHA-256 before storing in MySQL.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: VOICE & AUDIO (NATURAL HUMAN QUALITY & PERSISTENCE) */}
          {activeTab === 'voice' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-[#12182E] border border-[#303858] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Sparkles size={18} className="text-[#C4A3FF] shrink-0" />
                  <div>
                    <h4 className="text-xs font-semibold text-white">Natural Human Speech Engine</h4>
                    <p className="text-[10px] text-[#A6ADC5]">
                      Dual neural architecture eliminating robotic, monotone speech. Includes sentence segmentation and breathing pauses.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handlePlayVoiceSample}
                  className="px-3 py-1.5 rounded-xl bg-[#783BFF] hover:bg-[#9250FF] text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-[0_0_12px_rgba(120,59,255,0.4)]"
                  title="Test voice audio sample"
                >
                  {isPlayingTestVoice ? <Square size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" />}
                  <span>{isPlayingTestVoice ? 'Stop' : 'Test Voice'}</span>
                </button>
              </div>

              {/* Voice Generation Mode */}
              <div className="p-3.5 rounded-2xl bg-[#12182E] border border-[#303858] space-y-2">
                <label className="font-semibold text-white text-xs block">TTS Synthesis Provider</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleVoiceSettingChange({ voiceMode: 'neural' })}
                    className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                      voiceSettings.voiceMode === 'neural'
                        ? 'bg-[#783BFF]/20 border-[#783BFF] text-white'
                        : 'bg-[#0B0E1F] border-[#303858] text-[#A6ADC5] hover:text-white'
                    }`}
                  >
                    <div className="font-semibold text-xs flex items-center gap-1.5">
                      <Sparkles size={12} className="text-[#C4A3FF]" /> Neural Studio Voice
                    </div>
                    <div className="text-[10px] text-[#77809C] mt-0.5">
                      High-fidelity human pronunciation with natural rhythm.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleVoiceSettingChange({ voiceMode: 'browser' })}
                    className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                      voiceSettings.voiceMode === 'browser'
                        ? 'bg-[#783BFF]/20 border-[#783BFF] text-white'
                        : 'bg-[#0B0E1F] border-[#303858] text-[#A6ADC5] hover:text-white'
                    }`}
                  >
                    <div className="font-semibold text-xs flex items-center gap-1.5">
                      <Volume2 size={12} className="text-[#10D99A]" /> Online Natural Neural
                    </div>
                    <div className="text-[10px] text-[#77809C] mt-0.5">
                      Microsoft & Google online natural voices (Zira/David filtered).
                    </div>
                  </button>
                </div>
              </div>

              {/* Spoken Language */}
              <div className="p-3.5 rounded-2xl bg-[#12182E] border border-[#303858] space-y-2">
                <label className="font-semibold text-white text-xs block">Spoken Language & Accent</label>
                <select
                  value={voiceSettings.language}
                  onChange={(e) => handleVoiceSettingChange({ language: e.target.value as 'en' | 'hi' })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0E1F] border border-[#303858] text-xs text-white outline-none focus:border-[#783BFF]"
                >
                  <option value="en">English (Natural US / Global)</option>
                  <option value="hi">Hindi & Hinglish (Natural Indian)</option>
                </select>
              </div>

              {/* Speed & Volume Controls */}
              <div className="p-3.5 rounded-2xl bg-[#12182E] border border-[#303858] grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-white">Speaking Speed</span>
                    <span className="text-[#C4A3FF] font-mono text-[11px]">{voiceSettings.speed.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.75"
                    max="1.4"
                    step="0.05"
                    value={voiceSettings.speed}
                    onChange={(e) => handleVoiceSettingChange({ speed: parseFloat(e.target.value) })}
                    className="w-full h-1.5 bg-[#0B0E1F] rounded-lg accent-[#783BFF] cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] text-[#77809C]">
                    <span>0.75x (Relaxed)</span>
                    <span>1.0x (Natural)</span>
                    <span>1.4x (Fast)</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-white">Voice Volume</span>
                    <span className="text-[#C4A3FF] font-mono text-[11px]">{Math.round(voiceSettings.volume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={voiceSettings.volume}
                    onChange={(e) => handleVoiceSettingChange({ volume: parseFloat(e.target.value) })}
                    className="w-full h-1.5 bg-[#0B0E1F] rounded-lg accent-[#783BFF] cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] text-[#77809C]">
                    <span>Mute</span>
                    <span>50%</span>
                    <span>100%</span>
                  </div>
                </div>
              </div>

              {/* Spoken Response Toggles */}
              <div className="p-3.5 rounded-2xl bg-[#12182E] border border-[#303858] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-white block">Enable Spoken Responses</span>
                    <span className="text-[10px] text-[#77809C]">Allow Aureli AI to speak answers aloud</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={voiceSettings.voiceEnabled}
                    onChange={(e) => handleVoiceSettingChange({ voiceEnabled: e.target.checked })}
                    className="w-4 h-4 accent-[#783BFF] rounded cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#303858]/60">
                  <div>
                    <span className="text-xs font-semibold text-white block">Auto-Read AI Answers</span>
                    <span className="text-[10px] text-[#77809C]">Automatically vocalize text replies in chat</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={voiceSettings.autoReadResponses}
                    onChange={(e) => handleVoiceSettingChange({ autoReadResponses: e.target.checked })}
                    className="w-4 h-4 accent-[#783BFF] rounded cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: GENERAL PREFERENCES */}
          {activeTab === 'preferences' && (
            <div className="space-y-3.5 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#12182E] border border-[#303858] space-y-2">
                <label className="font-semibold text-white">Default Model</label>
                <p className="text-[11px] text-[#A6ADC5]">
                  Select the primary AI engine loaded when starting a new session.
                </p>
                <select
                  value={preferredModel}
                  onChange={(e) => handleSavePreferences(e.target.value, undefined)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0E1F] border border-[#303858] text-white outline-none focus:border-[#783BFF]"
                >
                  <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash Lite (Fastest & Live)</option>
                  <option value="gemini-3.5-flash">Gemini 3.5 Flash (Multimodal Intelligence)</option>
                  <option value="gemini-3.7-flash">Gemini 3.7 Flash (Reasoning & Code)</option>
                  <option value="claude-3-5-sonnet">Claude 3.5 Sonnet</option>
                  <option value="gpt-4o">GPT-4o</option>
                </select>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#12182E] border border-[#303858] space-y-2">
                <label className="font-semibold text-white">Interface Theme</label>
                <p className="text-[11px] text-[#A6ADC5]">
                  Select your preferred interface color theme.
                </p>
                <select
                  value={preferredTheme}
                  onChange={(e) => handleSavePreferences(undefined, e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0E1F] border border-[#303858] text-white outline-none focus:border-[#783BFF]"
                >
                  <option value="dark">Aureli Deep Navy & Violet (Default)</option>
                  <option value="cyberpunk">Cyberpunk Neon</option>
                  <option value="slate">Obsidian Slate</option>
                </select>
              </div>

              {preferencesSavedMessage && (
                <div className="p-2.5 rounded-xl bg-[#10D99A]/15 border border-[#10D99A]/30 text-[#10D99A] text-xs flex items-center gap-2">
                  <CheckCircle2 size={13} />
                  <span>{preferencesSavedMessage}</span>
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-[#12182E] border border-[#303858] space-y-2">
                <label className="font-semibold text-white">Live Search Grounding</label>
                <p className="text-[11px] text-[#A6ADC5]">
                  Automatically retrieve real Google web search citations whenever live facts or breaking updates are queried.
                </p>
                <div className="flex items-center gap-2 text-xs text-[#10D99A]">
                  <CheckCircle2 size={13} /> Real Google & Web Extraction Active
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#303858] flex justify-end bg-[#0D1224]">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-[#783BFF] hover:bg-[#9250FF] text-white text-xs font-semibold transition-all shadow-glowSubtle"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
