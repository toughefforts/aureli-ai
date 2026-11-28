import crypto from 'crypto';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerEnv } from '@/config/env';

export interface UserSessionPayload {
  userId: string;
  email: string;
  name: string;
  role: string;
  plan: string;
  avatar?: string;
  iat: number;
  exp: number;
}

/**
 * Hashes a plaintext password using PBKDF2 with HMAC-SHA512 and a cryptographically random salt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

/**
 * Validates a plaintext password against a stored PBKDF2 salt:hash string.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    const parts = storedHash.split(':');
    if (parts.length !== 2) return false;
    const [salt, originalHash] = parts;
    const computedHash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    const originalBuf = Buffer.from(originalHash, 'hex');
    const computedBuf = Buffer.from(computedHash, 'hex');
    if (originalBuf.length !== computedBuf.length) return false;
    return crypto.timingSafeEqual(originalBuf, computedBuf);
  } catch {
    return false;
  }
}

/**
 * Generates a signed, tamper-proof session JWT using HMAC-SHA256.
 */
export function createSessionToken(
  user: { id: string; email: string; name?: string | null; role?: string; avatar?: string | null },
  plan: string = 'FREE',
  expiresInDays: number = 30
): string {
  const env = getServerEnv();
  const now = Math.floor(Date.now() / 1000);
  const exp = now + expiresInDays * 24 * 60 * 60;

  const header = { alg: 'HS256', typ: 'JWT' };
  const payload: UserSessionPayload = {
    userId: user.id,
    email: user.email,
    name: user.name || user.email.split('@')[0],
    role: user.role || 'USER',
    plan: plan || 'FREE',
    avatar: user.avatar || '/images/profiles/default-avatar.webp',
    iat: now,
    exp,
  };

  const headerEncoded = Buffer.from(JSON.stringify(header)).toString('base64url');
  const payloadEncoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const unsignedToken = `${headerEncoded}.${payloadEncoded}`;

  const signature = crypto
    .createHmac('sha256', env.AUTH_SECRET)
    .update(unsignedToken)
    .digest('base64url');

  return `${unsignedToken}.${signature}`;
}

/**
 * Verifies a signed session token. Returns null if invalid or expired.
 */
export function verifySessionToken(token: string): UserSessionPayload | null {
  try {
    const env = getServerEnv();
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [headerB64, payloadB64, signatureB64] = parts;
    const unsignedToken = `${headerB64}.${payloadB64}`;

    const expectedSignature = crypto
      .createHmac('sha256', env.AUTH_SECRET)
      .update(unsignedToken)
      .digest('base64url');

    const expectedBuf = Buffer.from(expectedSignature);
    const actualBuf = Buffer.from(signatureB64);

    if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
      return null;
    }

    const payloadText = Buffer.from(payloadB64, 'base64url').toString('utf8');
    const payload: UserSessionPayload = JSON.parse(payloadText);

    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

/**
 * Resolves full current user session from request (Cookies, Authorization header, or x-user-id).
 */
export async function getSessionUser(req: NextRequest | Request): Promise<{
  id: string;
  name: string;
  email: string;
  role: string;
  avatar: string;
  plan: string;
} | null> {
  const headers = req.headers;

  // 1. Check HTTP-only cookie 'aureli_session'
  let sessionToken: string | undefined;
  if ('cookies' in req && typeof (req as NextRequest).cookies?.get === 'function') {
    sessionToken = (req as NextRequest).cookies.get('aureli_session')?.value;
  }

  // 2. Check Authorization: Bearer <token>
  if (!sessionToken) {
    const authHeader = headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      sessionToken = authHeader.slice(7).trim();
    }
  }

  if (sessionToken) {
    const payload = verifySessionToken(sessionToken);
    if (payload) {
      try {
        const dbUser = await prisma.user.findUnique({
          where: { id: payload.userId },
          include: { subscription: true },
        });
        if (dbUser) {
          return {
            id: dbUser.id,
            name: dbUser.name || payload.name,
            email: dbUser.email,
            role: dbUser.role,
            avatar: dbUser.avatar || '/images/profiles/default-avatar.webp',
            plan: dbUser.subscription?.plan || 'FREE',
          };
        }
      } catch {
        return {
          id: payload.userId,
          name: payload.name,
          email: payload.email,
          role: payload.role,
          avatar: payload.avatar || '/images/profiles/default-avatar.webp',
          plan: payload.plan || 'FREE',
        };
      }
    }
  }

  // 3. Fallback to aureli_user_id cookie or x-user-id header (for backward compatibility)
  const legacyUserId =
    ('cookies' in req && typeof (req as NextRequest).cookies?.get === 'function'
      ? (req as NextRequest).cookies.get('aureli_user_id')?.value
      : null) ||
    headers.get('x-user-id');

  if (legacyUserId) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: legacyUserId },
        include: { subscription: true },
      });
      if (user) {
        return {
          id: user.id,
          name: user.name || 'User',
          email: user.email,
          role: user.role,
          avatar: user.avatar || '/images/profiles/default-avatar.webp',
          plan: user.subscription?.plan || 'FREE',
        };
      }
    } catch {}
  }

  return null;
}

/**
 * Verifies a Google ID Token or credential from Google OAuth 2.0.
 */
export async function verifyGoogleToken(idToken: string): Promise<{
  email: string;
  name?: string;
  picture?: string;
  sub: string;
} | null> {
  try {
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
    if (!response.ok) return null;
    const data = await response.json();
    if (!data.email) return null;
    return {
      email: data.email,
      name: data.name,
      picture: data.picture,
      sub: data.sub,
    };
  } catch {
    return null;
  }
}
