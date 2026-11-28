import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifySessionToken } from './auth-service';

export const DEFAULT_USER_ID = 'default_user_1';

/**
 * Resolves the authenticated user ID for the incoming request.
 * Only trusts cryptographically signed session tokens:
 * 1. Signed session token from HTTP-only cookie 'aureli_session'
 * 2. Signed 'Authorization: Bearer <jwt>' header verified via HMAC-SHA256
 * 3. Falls back to DEFAULT_USER_ID ('default_user_1') for unauthenticated guest sessions
 *
 * Unsigned headers ('x-user-id'), unsigned cookies, and '?userId=' query parameters
 * are intentionally ignored to prevent IDOR and user impersonation attacks.
 */
export function getAuthenticatedUserId(req: NextRequest | Request): string {
  const headers = req.headers;

  // 1. Signed HTTP-only session cookie
  if ('cookies' in req && typeof (req as NextRequest).cookies?.get === 'function') {
    const sessionCookie = (req as NextRequest).cookies.get('aureli_session')?.value;
    if (sessionCookie) {
      const payload = verifySessionToken(sessionCookie);
      if (payload?.userId) {
        return payload.userId;
      }
    }
  }

  // 2. Signed Bearer JWT in Authorization header
  const authHeader = headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token && token.includes('.')) {
      const payload = verifySessionToken(token);
      if (payload?.userId) {
        return payload.userId;
      }
    }
  }

  return DEFAULT_USER_ID;
}

/**
 * Ensures user record exists in MySQL database via Prisma.
 */
export async function ensureUser(
  userId: string,
  defaults?: { name?: string; email?: string; avatar?: string }
) {
  try {
    const existing = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (existing) return existing;

    const safeEmail = defaults?.email || `${userId}@aureli.ai`;
    return await prisma.user.create({
      data: {
        id: userId,
        name: defaults?.name || (userId === DEFAULT_USER_ID ? 'Aureli Guest' : `User ${userId}`),
        email: safeEmail,
        avatar: defaults?.avatar || '/images/profiles/default-avatar.webp',
        role: 'USER',
      },
    });
  } catch (err) {
    // If table not migrated or offline in dev
    return {
      id: userId,
      name: defaults?.name || 'Aureli Guest',
      email: defaults?.email || `${userId}@aureli.ai`,
      avatar: defaults?.avatar || '/images/profiles/default-avatar.webp',
      role: 'USER',
    };
  }
}

/**
 * Standard 403 Forbidden Response for IDOR prevention
 */
export function forbiddenResponse(message = 'Access denied: You do not have permission to access or modify this resource.') {
  return NextResponse.json({ error: message, code: 'FORBIDDEN' }, { status: 403 });
}

/**
 * Standard 404 Not Found Response
 */
export function notFoundResponse(message = 'Resource not found.') {
  return NextResponse.json({ error: message, code: 'NOT_FOUND' }, { status: 404 });
}
