import { prisma } from '@/lib/prisma';
import { getServerEnv } from '@/config/env';
import { encryptCredential, decryptCredential } from './encryption';

export type AIProviderName = 'gemini' | 'aureli' | 'openai' | 'anthropic' | 'groq';

export interface ProviderStatus {
  provider: AIProviderName;
  name: string;
  isConfigured: boolean;
  connectionStatus: 'CONNECTED' | 'FAILED' | 'UNTESTED';
  lastTestedAt: string | null;
  hasCustomKey: boolean;
  maskedKey?: string;
}

/**
 * Get the active API key for the central Aureli AI engine.
 * Checks user DB credential first; falls back to server-side .env.local if available.
 */
export async function getActiveApiKey(
  provider: AIProviderName = 'gemini',
  userId?: string
): Promise<{ key: string | null; source: 'user' | 'env' | 'none' }> {
  // 1. Try to fetch user's credential from DB if userId provided
  if (userId) {
    try {
      const cred = await prisma.userProviderCredential.findFirst({
        where: {
          userId,
          provider,
          isActive: true,
        },
      });

      if (cred && cred.isActive && cred.encryptedApiKey) {
        const decrypted = decryptCredential(cred.encryptedApiKey);
        if (decrypted) {
          return { key: decrypted, source: 'user' };
        }
      }
    } catch {
      // If DB is offline/unmigrated in dev, continue to server env fallback
    }
  }

  // 2. Fallback to server env for Aureli AI
  const env = getServerEnv();
  let envKey: string | undefined;
  if (provider === 'gemini') {
    envKey = env.GEMINI_API_KEY;
  } else if (provider === 'groq') {
    envKey = process.env.GROQ_API_KEY;
  } else if (provider === 'openai') {
    envKey = process.env.OPENAI_API_KEY;
  } else if (provider === 'anthropic') {
    envKey = process.env.ANTHROPIC_API_KEY;
  }

  if (envKey && envKey.trim().length > 0) {
    return { key: envKey.trim(), source: 'env' };
  }

  return { key: null, source: 'none' };
}

/**
 * Scan for any available valid AI key (Gemini, Groq, OpenAI, Anthropic)
 */
export async function getAnyActiveApiKey(
  userId?: string
): Promise<{ provider: AIProviderName; key: string; source: 'user' | 'env' } | null> {
  const providers: AIProviderName[] = ['gemini', 'groq', 'openai', 'anthropic'];

  // Check user credentials first
  for (const p of providers) {
    const res = await getActiveApiKey(p, userId);
    // Ignore placeholder AQ. tokens for Gemini if invalid
    if (res.key && !(p === 'gemini' && (res.key.startsWith('AQ.') || res.key.includes('your-gemini')))) {
      return { provider: p, key: res.key, source: res.source as 'user' | 'env' };
    }
  }

  return null;
}

/**
 * Save and encrypt a user's API key for Aureli AI in the database.
 */
export async function saveUserApiKey(
  userId: string,
  provider: AIProviderName = 'gemini',
  rawApiKey: string
): Promise<void> {
  const trimmed = rawApiKey.trim();
  if (!trimmed) {
    throw new Error('API Key cannot be empty');
  }

  const encrypted = encryptCredential(trimmed);

  await prisma.userProviderCredential.upsert({
    where: {
      userId_provider: {
        userId,
        provider,
      },
    },
    create: {
      userId,
      provider,
      encryptedApiKey: encrypted.ciphertext,
      encryptionVersion: encrypted.version,
      isActive: true,
      connectionStatus: 'CONNECTED',
    },
    update: {
      encryptedApiKey: encrypted.ciphertext,
      encryptionVersion: encrypted.version,
      isActive: true,
      connectionStatus: 'CONNECTED',
      updatedAt: new Date(),
    },
  });
}

/**
 * Remove a user's API key.
 */
export async function removeUserApiKey(
  userId: string,
  provider?: AIProviderName
): Promise<void> {
  if (provider) {
    await prisma.userProviderCredential.deleteMany({
      where: {
        userId,
        provider,
      },
    });
  } else {
    await prisma.userProviderCredential.deleteMany({
      where: {
        userId,
      },
    });
  }
}

/**
 * Update connection test status.
 */
export async function updateProviderConnectionStatus(
  userId: string,
  provider: AIProviderName = 'gemini',
  status: 'CONNECTED' | 'FAILED'
): Promise<void> {
  try {
    await prisma.userProviderCredential.updateMany({
      where: {
        userId,
        provider,
      },
      data: {
        connectionStatus: status,
        lastTestedAt: new Date(),
      },
    });
  } catch {
    // Graceful in dev without active DB
  }
}
