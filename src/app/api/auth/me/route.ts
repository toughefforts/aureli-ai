import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/security/auth-service';
import { getAuthenticatedUserId } from '@/lib/security/auth';
import { BoundedTTLCache } from '@/lib/cache/ttl-cache';

const meCache = new BoundedTTLCache<any>(2000);

export async function GET(req: NextRequest) {
  try {
    const sessionUser = await getSessionUser(req);
    const userId = sessionUser?.id || getAuthenticatedUserId(req);

    const cachedPayload = meCache.get(userId);
    if (cachedPayload) {
      return NextResponse.json(cachedPayload, {
        headers: { 'Cache-Control': 'private, max-age=10, stale-while-revalidate=30' },
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        subscription: true,
        settings: true,
        _count: {
          select: {
            conversations: true,
            images: true,
            files: true,
            savedItems: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
    }

    // Parallelize recent activity queries for low tail latency under concurrency
    const [recentConversations, recentImages] = await Promise.all([
      prisma.conversation.findMany({
        where: { userId: user.id },
        orderBy: { updatedAt: 'desc' },
        take: 5,
        select: {
          id: true,
          title: true,
          model: true,
          updatedAt: true,
        },
      }),
      prisma.generatedImage.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 4,
        select: {
          id: true,
          imageUrl: true,
          prompt: true,
          model: true,
          createdAt: true,
        },
      }),
    ]);

    const payload = {
      authenticated: true,
      user: {
        id: user.id,
        name: user.name || 'User',
        email: user.email,
        avatar: user.avatar || '/images/profiles/default-avatar.webp',
        role: user.role,
        createdAt: user.createdAt,
        subscription: {
          plan: user.subscription?.plan || 'FREE',
          status: user.subscription?.status || 'ACTIVE',
          currentPeriodStart: user.subscription?.currentPeriodStart,
          currentPeriodEnd: user.subscription?.currentPeriodEnd,
        },
        settings: user.settings || {
          theme: 'dark',
          preferredModel: 'gemini-2.5-flash',
          notifications: true,
        },
        stats: {
          conversationsCount: user._count.conversations,
          imagesCount: user._count.images,
          filesCount: user._count.files,
          savedCount: user._count.savedItems,
        },
        recentConversations,
        recentImages,
      },
    };

    meCache.set(userId, payload, 10_000);

    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'private, max-age=10, stale-while-revalidate=30' },
    });
  } catch (err: any) {
    console.error('Auth /me error:', err);
    return NextResponse.json({ error: 'Failed to retrieve session info' }, { status: 500 });
  }
}
