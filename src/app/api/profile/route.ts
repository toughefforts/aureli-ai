import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId, DEFAULT_USER_ID } from '@/lib/security/auth';

export const runtime = 'nodejs';

/**
 * GET /api/profile — Retrieves authenticated user profile from MySQL
 */
export async function GET(req: NextRequest) {
  try {
    const userId = getAuthenticatedUserId(req);
    let user = null;
    try {
      user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        user = await prisma.user.create({
          data: {
            id: userId,
            name: userId === DEFAULT_USER_ID ? 'Sarah Chen' : `User ${userId}`,
            email: `${userId}@aureli.ai`,
            role: 'USER',
            avatar: '/images/profiles/default-avatar.webp',
          },
        });
      }
    } catch (dbErr) {
      console.warn('DB Profile fetch warning (fallback active):', dbErr);
    }

    const profile = {
      id: user?.id || userId,
      name: user?.name || (userId === DEFAULT_USER_ID ? 'Sarah Chen' : `User ${userId}`),
      email: user?.email || `${userId}@aureli.ai`,
      avatar: user?.avatar || '/images/profiles/default-avatar.webp',
      role: user?.role || 'USER',
      plan: 'PRO',
      status: 'ACTIVE',
    };

    return NextResponse.json({ success: true, profile, user: profile });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err?.message || 'Failed to fetch profile' }, { status: 500 });
  }
}
