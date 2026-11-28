export interface PlanFeature {
  text: string;
  included: boolean;
  highlight?: boolean;
}

export interface PricingPlan {
  id: 'FREE' | 'PRO' | 'ENTERPRISE';
  name: string;
  tagline: string;
  badge?: string;
  isPopular?: boolean;
  prices: {
    monthly: {
      inr: number;
      usd: number;
    };
    yearly: {
      inr: number;
      usd: number;
      monthlyEquivalentInr: number;
      monthlyEquivalentUsd: number;
      discountPercent: number;
    };
  };
  features: PlanFeature[];
  limits: {
    dailyPrompts: number | 'Unlimited';
    monthlyImages: number | 'Unlimited';
    maxFileSizeMb: number;
    models: string[];
    voiceSpeed: 'standard' | 'high' | 'ultra';
    apiVault: boolean;
  };
  ctaText: string;
}

export const PRICING_PLANS: Record<string, PricingPlan> = {
  FREE: {
    id: 'FREE',
    name: 'Starter',
    tagline: 'Ideal for individuals exploring Aureli AI for daily assistance and research.',
    prices: {
      monthly: { inr: 0, usd: 0 },
      yearly: { inr: 0, usd: 0, monthlyEquivalentInr: 0, monthlyEquivalentUsd: 0, discountPercent: 0 },
    },
    limits: {
      dailyPrompts: 50,
      monthlyImages: 5,
      maxFileSizeMb: 5,
      models: ['Aureli AI Standard'],
      voiceSpeed: 'standard',
      apiVault: false,
    },
    ctaText: 'Current Plan',
    features: [
      { text: '50 Aureli AI queries per day', included: true },
      { text: 'Aureli AI Standard Intelligence Engine', included: true },
      { text: '5 Studio Image Generations per month', included: true },
      { text: 'Live Web Search grounding', included: true },
      { text: 'Basic Document Analysis (up to 5MB)', included: true },
      { text: 'Community Support', included: true },
      { text: 'Aureli AI Priority VIP Compute', included: false },
      { text: 'Real-time Conversational Voice Mode', included: false },
      { text: 'Personal Key Encryption Vault', included: false },
    ],
  },
  PRO: {
    id: 'PRO',
    name: 'Pro Creator',
    tagline: 'Supercharge your productivity with unlimited Aureli AI queries, HD image studio & voice.',
    badge: 'Most Popular',
    isPopular: true,
    prices: {
      monthly: { inr: 1499, usd: 19 },
      yearly: { inr: 14990, usd: 180, monthlyEquivalentInr: 1249, monthlyEquivalentUsd: 15, discountPercent: 20 },
    },
    limits: {
      dailyPrompts: 'Unlimited',
      monthlyImages: 150,
      maxFileSizeMb: 50,
      models: ['Aureli AI Pro Intelligence'],
      voiceSpeed: 'high',
      apiVault: true,
    },
    ctaText: 'Upgrade to Pro',
    features: [
      { text: 'Unlimited Aureli AI queries', included: true, highlight: true },
      { text: 'Full access to Aureli AI Pro Deep Reasoning', included: true, highlight: true },
      { text: '150 HD Image Generations / month with watermark removal', included: true },
      { text: 'Live Google Search with cited sources', included: true },
      { text: 'High-speed natural Voice Mode', included: true },
      { text: 'Large document analysis (up to 50MB PDF/DOCX/XLSX)', included: true },
      { text: 'Encrypted Personal Key Vault (AES-256-GCM)', included: true },
      { text: 'Priority server queue & fast response time', included: true },
      { text: '24/7 Priority Support', included: true },
    ],
  },
  ENTERPRISE: {
    id: 'ENTERPRISE',
    name: 'Enterprise Suite',
    tagline: 'Maximum speed, custom persona capabilities, and dedicated burst capacity.',
    badge: 'Maximum Power',
    prices: {
      monthly: { inr: 3999, usd: 49 },
      yearly: { inr: 39990, usd: 490, monthlyEquivalentInr: 3332, monthlyEquivalentUsd: 40, discountPercent: 20 },
    },
    limits: {
      dailyPrompts: 'Unlimited',
      monthlyImages: 'Unlimited',
      maxFileSizeMb: 200,
      models: ['Aureli AI Enterprise VIP Engine'],
      voiceSpeed: 'ultra',
      apiVault: true,
    },
    ctaText: 'Get Enterprise',
    features: [
      { text: 'Unlimited Aureli AI queries with dedicated compute queue', included: true, highlight: true },
      { text: 'Unlimited 4K Studio Image Generations', included: true, highlight: true },
      { text: 'Unlimited Real-time Voice Conversations', included: true },
      { text: 'Deep Multi-Step Research & Web Synthesis', included: true },
      { text: 'Enterprise Document Intelligence (up to 200MB)', included: true },
      { text: 'Custom System Personas & Team Workspaces', included: true },
      { text: 'Full Audit Logs & Data Export compliance', included: true },
      { text: '99.9% Uptime Guarantee SLA', included: true },
      { text: 'Dedicated Account Manager', included: true },
    ],
  },
};
