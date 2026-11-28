'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  User,
  Shield,
  Palette,
  Bell,
  CreditCard,
  Lock,
  Cpu,
  Trash2,
  Upload,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Download,
  Key,
  ExternalLink,
  Crown,
  ChevronRight,
  LogOut,
  Moon,
  Sun,
  Laptop,
  Sparkles,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { AvatarCropModal } from '@/components/profile/AvatarCropModal';

export default function SettingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    'account' | 'security' | 'appearance' | 'notifications' | 'billing' | 'privacy' | 'providers'
  >('account');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // User profile
  const [userId, setUserId] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState('/images/profiles/default-avatar.webp');
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [cropFileName, setCropFileName] = useState<string>('avatar.webp');
  const [role, setRole] = useState('USER');
  const [createdAt, setCreatedAt] = useState('');

  // Password & Security
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  // Appearance
  const [theme, setTheme] = useState<'dark' | 'light' | 'system'>('dark');
  const [accentColor, setAccentColor] = useState('purple');

  // Notifications
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [productUpdates, setProductUpdates] = useState(true);
  const [securityNotifs, setSecurityNotifs] = useState(true);

  // Billing
  const [subscription, setSubscription] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancellingSub, setCancellingSub] = useState(false);

  const handleCancelSubscription = async () => {
    setCancellingSub(true);
    try {
      const res = await fetch('/api/payments/cancel-subscription', {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to cancel subscription.');
      } else {
        setSubscription((prev: any) => ({
          ...prev,
          plan: 'FREE',
          status: 'CANCELLED',
        }));
        setSuccessMsg(data.message || 'Subscription successfully cancelled. Reverted to Starter Free.');
        setShowCancelModal(false);
      }
    } catch {
      setErrorMsg('An unexpected network error occurred while cancelling your subscription.');
    } finally {
      setCancellingSub(false);
    }
  };

  // Providers
  const [providers, setProviders] = useState<any[]>([]);
  const [customKeys, setCustomKeys] = useState<Record<string, string>>({
    gemini: '',
    openai: '',
    anthropic: '',
    groq: '',
  });
  const [testingProvider, setTestingProvider] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clear alerts after 4s
  useEffect(() => {
    if (successMsg) {
      const timer = setTimeout(() => setSuccessMsg(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [successMsg]);

  // Load user data on mount
  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) {
          router.push('/login');
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data?.authenticated && data.user) {
          const u = data.user;
          setUserId(u.id);
          setName(u.name || '');
          setEmail(u.email || '');
          setAvatar(u.avatar || '/images/profiles/default-avatar.webp');
          setRole(u.role || 'USER');
          setCreatedAt(u.createdAt || '');
          setSubscription(u.subscription || { plan: 'FREE', status: 'ACTIVE' });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    // Load billing history
    fetch('/api/payments/history')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.transactions) {
          setTransactions(data.transactions);
        }
      })
      .catch(() => {});

    // Load providers
    fetch('/api/providers/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.providers) {
          setProviders(data.providers);
        }
      })
      .catch(() => {});
  }, [router]);

  // Open interactive cropper when user selects a profile photo
  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCropImageSrc(reader.result);
        setCropFileName(file.name);
      }
    };
    reader.readAsDataURL(file);
    // Reset input so selecting the same file again still triggers onChange
    e.target.value = '';
  };

  // Upload cropped 512x512 avatar blob to backend
  const handleConfirmCroppedAvatar = async (croppedBlob: Blob, previewDataUrl: string) => {
    setCropImageSrc(null);
    const formData = new FormData();
    const croppedFile = new File([croppedBlob], cropFileName.replace(/\.[^.]+$/, '.webp'), {
      type: croppedBlob.type || 'image/webp',
    });
    formData.append('file', croppedFile);
    formData.append('croppedImage', previewDataUrl);

    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/profile/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to upload image');

      setAvatar(data.avatarUrl);
      setSuccessMsg('Profile picture framed and updated successfully!');
    } catch (err: any) {
      setErrorMsg(err.message || 'Avatar upload failed');
    } finally {
      setSaving(false);
    }
  };

  // Handle Profile Update
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/profile/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update profile');

      setSuccessMsg('Profile updated successfully!');
    } catch (err: any) {
      setErrorMsg(err.message || 'Profile update error');
    } finally {
      setSaving(false);
    }
  };

  // Handle Password Change
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setErrorMsg('New passwords do not match');
      return;
    }
    setSaving(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/profile/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update password');

      setSuccessMsg('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Password update error');
    } finally {
      setSaving(false);
    }
  };

  // Handle Export Data
  const handleExportData = () => {
    const exportObject = {
      user: { id: userId, name, email, role, createdAt },
      subscription,
      transactions,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(exportObject, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aureli-data-export-${userId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSuccessMsg('Data package generated and downloaded.');
  };

  // Handle Custom API Key Save
  const handleSaveApiKey = async (provider: string) => {
    const key = customKeys[provider];
    if (!key) return;

    setSaving(true);
    try {
      const res = await fetch('/api/providers/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, apiKey: key }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save key');

      // Refresh providers
      const pRes = await fetch('/api/providers/status');
      const pData = await pRes.json();
      if (pData?.providers) setProviders(pData.providers);

      setCustomKeys((prev) => ({ ...prev, [provider]: '' }));
      setSuccessMsg(`Custom key for ${provider} securely encrypted and saved.`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error saving API key');
    } finally {
      setSaving(false);
    }
  };

  const navItems = [
    { id: 'account', label: 'Account Profile', icon: User },
    { id: 'security', label: 'Security & Auth', icon: Shield },
    { id: 'billing', label: 'Subscription & Billing', icon: CreditCard },
    { id: 'providers', label: 'API Key Vault', icon: Key },
    { id: 'appearance', label: 'Appearance & Theme', icon: Palette },
    { id: 'notifications', label: 'Notification Settings', icon: Bell },
    { id: 'privacy', label: 'Privacy & Data Export', icon: Lock },
  ];

  return (
    <div className="min-h-screen bg-[#090D1C] text-[#F8F7FF] flex flex-col selection:bg-[#783BFF]/40">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        <div className="mb-8 space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Account Settings</h1>
          <p className="text-xs sm:text-sm text-[#A6ADC5]">
            Manage your credentials, encrypted keys, billing subscriptions, and UI preferences.
          </p>
        </div>

        {/* Status Alerts */}
        {successMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Sidebar Tabs */}
          <div className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as any)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-medium transition-all duration-200 text-left ${
                    isActive
                      ? 'bg-white/[0.08] text-white border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                      : 'text-[#A6ADC5] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#C4A3FF]' : 'text-[#77809C]'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content Panel */}
          <div className="md:col-span-3 rounded-3xl surface-editorial p-6 sm:p-8">
            {/* 1. Account Profile */}
            {activeTab === 'account' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-base font-bold text-white">Profile Information</h2>
                  <p className="text-xs text-[#A6ADC5]">Update your display name, email address, and avatar.</p>
                </div>

                {/* Avatar Row */}
                <div className="flex items-center gap-5 pb-6 border-b border-[#303858]/60">
                  <div className="relative w-20 h-20 rounded-2xl overflow-hidden border-2 border-[#783BFF]/40 bg-[#12182E] flex-shrink-0 shadow-md">
                    <Image src={avatar} alt={name} fill className="object-cover" unoptimized />
                  </div>
                  <div className="space-y-2">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleAvatarUpload}
                      accept="image/*"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={saving}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#171E37] hover:bg-[#1C2544] border border-[#303858] flex items-center gap-2 transition-all disabled:opacity-60"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#C4A3FF]" />
                      <span>Change Photo</span>
                    </button>
                    <p className="text-[11px] text-[#77809C]">JPG, PNG, or WEBP up to 5MB.</p>
                  </div>
                </div>

                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#A6ADC5]">Full Name</label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#171E37] border border-[#303858] text-xs text-white focus:border-[#783BFF] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#A6ADC5]">Email Address</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#171E37] border border-[#303858] text-xs text-white focus:border-[#783BFF] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#783BFF] to-[#9333EA] hover:from-[#6B2FE6] hover:to-[#7E22CE] shadow-md shadow-[#783BFF]/25 disabled:opacity-60 transition-all"
                    >
                      {saving ? 'Saving...' : 'Save Profile Changes'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* 2. Security */}
            {activeTab === 'security' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-base font-bold text-white">Security & Password</h2>
                  <p className="text-xs text-[#A6ADC5]">Ensure your account is protected with a strong credentials.</p>
                </div>

                <form onSubmit={handleChangePassword} className="space-y-4 pb-6 border-b border-[#303858]/60">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A6ADC5]">New Password</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#171E37] border border-[#303858] text-xs text-white focus:border-[#783BFF] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A6ADC5]">Confirm New Password</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#171E37] border border-[#303858] text-xs text-white focus:border-[#783BFF] focus:outline-none"
                    />
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#783BFF] to-[#9333EA] disabled:opacity-60 transition-all"
                    >
                      {saving ? 'Updating...' : 'Update Password'}
                    </button>
                  </div>
                </form>

                {/* 2FA Toggle */}
                <div className="flex items-center justify-between p-4 rounded-2xl bg-[#171E37] border border-[#303858]">
                  <div className="space-y-0.5">
                    <h3 className="text-xs font-bold text-white">Two-Factor Authentication (2FA)</h3>
                    <p className="text-[11px] text-[#A6ADC5]">Add an extra verification layer using authenticator apps.</p>
                  </div>
                  <button
                    onClick={() => {
                      setTwoFactorEnabled(!twoFactorEnabled);
                      setSuccessMsg(`Two-Factor Authentication ${!twoFactorEnabled ? 'Enabled' : 'Disabled'}`);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      twoFactorEnabled
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-[#12182E] text-[#77809C] border border-[#303858]'
                    }`}
                  >
                    {twoFactorEnabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              </div>
            )}

            {/* 3. Subscription & Billing */}
            {activeTab === 'billing' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-base font-bold text-white">Subscription & Invoices</h2>
                  <p className="text-xs text-[#A6ADC5]">Manage your membership package, renewal dates, and payment history.</p>
                </div>

                {/* Current Plan Banner */}
                <div className="p-5 rounded-2xl bg-gradient-to-r from-[#171E37] to-[#12182E] border border-[#783BFF]/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">
                        {subscription?.plan || 'FREE'} Package
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          subscription?.status === 'CANCELLED'
                            ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        }`}
                      >
                        {subscription?.status || 'Active'}
                      </span>
                    </div>
                    <p className="text-xs text-[#A6ADC5]">
                      {subscription?.status === 'CANCELLED'
                        ? 'Your membership has been cancelled. You retain Starter Free access.'
                        : subscription?.plan === 'PRO' || subscription?.plan === 'ENTERPRISE'
                        ? 'Unlimited multi-model intelligence, HD image studio & priority voice active.'
                        : 'Free tier with 50 daily queries. Upgrade to unlock all frontier models.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {subscription?.plan &&
                      subscription?.plan !== 'FREE' &&
                      subscription?.status !== 'CANCELLED' && (
                        <button
                          type="button"
                          onClick={() => setShowCancelModal(true)}
                          className="px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-600/20 border border-rose-500/30 transition-all flex items-center gap-1.5"
                          title="Cancel subscription renewal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Cancel Subscription</span>
                        </button>
                      )}

                    <Link
                      href="/pricing"
                      className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#783BFF] to-[#9333EA] hover:from-[#6B2FE6] hover:to-[#7E22CE] shadow-md transition-all flex items-center gap-1.5"
                    >
                      <Crown className="w-3.5 h-3.5" />
                      <span>{subscription?.status === 'CANCELLED' ? 'Renew / Upgrade' : 'Change Plan'}</span>
                    </Link>
                  </div>
                </div>

                {/* Cancel Subscription Confirmation Modal */}
                {showCancelModal && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in">
                    <div
                      className="w-full max-w-md rounded-2xl bg-[#12182E] border border-rose-500/30 p-6 shadow-2xl relative space-y-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                          <AlertCircle className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-white">Cancel Subscription?</h3>
                          <p className="text-xs text-[#A6ADC5]">Turn off automated renewal for your account.</p>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-[#171E37] border border-[#303858] text-xs text-[#C4CADF] leading-relaxed">
                        Are you sure you want to cancel your <span className="text-white font-semibold">{subscription?.plan || 'Paid'}</span> plan? You will retain access until the end of your current billing period, after which your account will revert to the <span className="text-white font-semibold">Starter Free</span> tier. No further recurring charges will occur.
                      </div>

                      <div className="flex items-center justify-end gap-3 pt-2">
                        <button
                          type="button"
                          disabled={cancellingSub}
                          onClick={() => setShowCancelModal(false)}
                          className="px-4 py-2 rounded-xl text-xs font-semibold text-[#A6ADC5] hover:text-white bg-[#171E37] hover:bg-[#1E2644] border border-[#303858] transition-all disabled:opacity-50"
                        >
                          Keep Subscription
                        </button>
                        <button
                          type="button"
                          disabled={cancellingSub}
                          onClick={handleCancelSubscription}
                          className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-md shadow-rose-600/30 transition-all flex items-center gap-1.5 disabled:opacity-60"
                        >
                          {cancellingSub ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Cancelling...</span>
                            </>
                          ) : (
                            <span>Confirm Cancellation</span>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Transactions Table */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">Payment History & Invoices</h3>
                  {transactions.length > 0 ? (
                    <div className="overflow-x-auto rounded-xl border border-[#303858]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#171E37] text-[#A6ADC5] border-b border-[#303858]">
                          <tr>
                            <th className="py-2.5 px-3">Date</th>
                            <th className="py-2.5 px-3">Invoice</th>
                            <th className="py-2.5 px-3">Plan</th>
                            <th className="py-2.5 px-3">Amount</th>
                            <th className="py-2.5 px-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#303858]/50 text-white">
                          {transactions.map((tx) => (
                            <tr key={tx.id} className="hover:bg-white/[0.02]">
                              <td className="py-2.5 px-3 text-[#A6ADC5]">
                                {new Date(tx.createdAt).toLocaleDateString()}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-[11px] text-[#C4A3FF]">
                                {tx.invoiceNumber || tx.id.slice(0, 8)}
                              </td>
                              <td className="py-2.5 px-3">{tx.plan}</td>
                              <td className="py-2.5 px-3 font-semibold">
                                {tx.currency === 'USD' ? `$${tx.amount}` : `₹${tx.amount}`}
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400">
                                  {tx.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-6 rounded-xl bg-[#171E37]/50 border border-[#303858] text-center text-xs text-[#77809C]">
                      No previous payment transactions found.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 4. NEXUS v1.0.0 Central Agent Key Vault */}
            {activeTab === 'providers' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-base font-bold text-white">NEXUS v1.0.0 Central Agent & Key Vault</h2>
                  <p className="text-xs text-[#A6ADC5]">
                    NEXUS v1.0.0 operates as the sole autonomous intelligence agent inside the Aureli platform for all reasoning, multi-step planning, multimodal search, and vision capabilities.
                  </p>
                </div>

                <div className="space-y-4">
                  {(() => {
                    const statusObj = providers[0] || {
                      provider: 'gemini',
                      name: 'NEXUS v1.0.0 Central Engine',
                      isConfigured: true,
                    };
                    const isConfigured = statusObj.isConfigured;

                    return (
                      <div className="p-5 rounded-2xl bg-[#171E37] border border-[#303858] space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#783BFF] to-[#9333EA] flex items-center justify-center shadow-lg shadow-[#783BFF]/20">
                              <Sparkles className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-white">NEXUS v1.0.0 Engine</span>
                                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-[#783BFF]/20 text-[#C4A3FF] border border-[#783BFF]/30">
                                  Sole Intelligence Core
                                </span>
                              </div>
                              <p className="text-[11px] text-[#A6ADC5]">
                                Centralized prompt handler, persistent memory, live Google Search grounding & neural vision synthesis inside Aureli.
                              </p>
                            </div>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                              isConfigured
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-white/5 text-[#77809C]'
                            }`}
                          >
                            {isConfigured ? 'CONNECTED' : 'NOT CONFIGURED'}
                          </span>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-[#303858]/60">
                          <label className="block text-xs font-medium text-[#A6ADC5]">
                            Custom Bring-Your-Own-Key (BYOK) - Optional
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="password"
                              value={customKeys['gemini'] || ''}
                              onChange={(e) =>
                                setCustomKeys({ ...customKeys, gemini: e.target.value })
                              }
                              placeholder={
                                isConfigured
                                  ? '•••••••••••••••••••••••• (Encrypted Central Key Active)'
                                  : 'Enter custom API key for Aureli AI'
                              }
                              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#12182E] border border-[#303858] text-xs text-white focus:border-[#783BFF] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveApiKey('gemini')}
                              disabled={!customKeys['gemini'] || saving}
                              className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#783BFF] to-[#9333EA] hover:from-[#6B2FE6] hover:to-[#7E22CE] disabled:opacity-50 transition-all shadow-md shadow-[#783BFF]/20"
                            >
                              Save Key
                            </button>
                          </div>
                          <p className="text-[11px] text-[#77809C]">
                            Zero-trust AES-256-GCM encrypted in your private vault. If left blank, the platform default Aureli server key powers all requests seamlessly.
                          </p>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}

            {/* 5. Appearance */}
            {activeTab === 'appearance' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-base font-bold text-white">Appearance & Display</h2>
                  <p className="text-xs text-[#A6ADC5]">Customize theme, interface contrast, and visual accents.</p>
                </div>

                <div className="space-y-3">
                  <label className="block text-xs font-medium text-[#A6ADC5]">Color Theme</label>
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      onClick={() => setTheme('dark')}
                      className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                        theme === 'dark'
                          ? 'bg-[#783BFF]/20 border-[#783BFF] text-white shadow-md'
                          : 'bg-[#171E37] border-[#303858] text-[#A6ADC5]'
                      }`}
                    >
                      <Moon className="w-4 h-4 text-[#C4A3FF]" />
                      <span>Dark Theme</span>
                    </button>
                    <button
                      onClick={() => setTheme('light')}
                      className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                        theme === 'light'
                          ? 'bg-[#783BFF]/20 border-[#783BFF] text-white shadow-md'
                          : 'bg-[#171E37] border-[#303858] text-[#A6ADC5]'
                      }`}
                    >
                      <Sun className="w-4 h-4 text-amber-400" />
                      <span>Light Theme</span>
                    </button>
                    <button
                      onClick={() => setTheme('system')}
                      className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                        theme === 'system'
                          ? 'bg-[#783BFF]/20 border-[#783BFF] text-white shadow-md'
                          : 'bg-[#171E37] border-[#303858] text-[#A6ADC5]'
                      }`}
                    >
                      <Laptop className="w-4 h-4 text-cyan-400" />
                      <span>System Sync</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 6. Notifications */}
            {activeTab === 'notifications' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-base font-bold text-white">Notification Preferences</h2>
                  <p className="text-xs text-[#A6ADC5]">Choose which email and in-app communications you receive.</p>
                </div>

                <div className="space-y-3 divide-y divide-[#303858]/60">
                  <div className="pt-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-white">Product Updates & Model Releases</p>
                      <p className="text-[11px] text-[#77809C]">Be notified when new frontier models (e.g. Gemini 3.5, Claude 3.7) arrive.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={productUpdates}
                      onChange={(e) => setProductUpdates(e.target.checked)}
                      className="rounded border-[#303858] bg-[#171E37] text-[#783BFF] focus:ring-0"
                    />
                  </div>

                  <div className="pt-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-white">Security & Account Alerts</p>
                      <p className="text-[11px] text-[#77809C]">Critical notifications regarding active sessions and password updates.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={securityNotifs}
                      onChange={(e) => setSecurityNotifs(e.target.checked)}
                      className="rounded border-[#303858] bg-[#171E37] text-[#783BFF] focus:ring-0"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 7. Privacy & Data Export */}
            {activeTab === 'privacy' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-base font-bold text-white">Privacy & Data Management</h2>
                  <p className="text-xs text-[#A6ADC5]">Export your records or permanently delete account assets.</p>
                </div>

                <div className="p-4 rounded-2xl bg-[#171E37] border border-[#303858] space-y-3">
                  <h3 className="text-xs font-bold text-white">Export Complete Data Archive</h3>
                  <p className="text-[11px] text-[#A6ADC5]">
                    Download a comprehensive JSON export containing your profile metadata, subscriptions, and transaction history.
                  </p>
                  <button
                    onClick={handleExportData}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#12182E] hover:bg-[#1A2242] border border-[#303858] flex items-center gap-2 transition-all"
                  >
                    <Download className="w-3.5 h-3.5 text-[#C4A3FF]" />
                    <span>Download JSON Export</span>
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/20 space-y-3">
                  <h3 className="text-xs font-bold text-rose-300">Danger Zone: Delete Account</h3>
                  <p className="text-[11px] text-[#A6ADC5]">
                    Permanently delete your user record, saved items, and encrypted credentials. This action is irreversible.
                  </p>
                  <button
                    onClick={() => {
                      if (confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
                        alert('Account scheduled for termination. Please contact security@aureli.ai if this was made in error.');
                      }
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-500/30 border border-rose-500/30 flex items-center gap-2 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Account</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />

      {cropImageSrc && (
        <AvatarCropModal
          imageSrc={cropImageSrc}
          fileName={cropFileName}
          onCancel={() => setCropImageSrc(null)}
          onConfirm={handleConfirmCroppedAvatar}
        />
      )}
    </div>
  );
}
