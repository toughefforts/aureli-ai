import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId } from '@/lib/security/auth';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const memorySchema = z.object({
  key: z.string().min(1).max(100),
  value: z.string().min(1).max(5000),
  category: z.string().default('preference'),
});

export async function GET(req: NextRequest) {
  try {
    const userId = getAuthenticatedUserId(req);
    const memories = await prisma.userMemory.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
    return NextResponse.json({ memories });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Failed to fetch memories' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = getAuthenticatedUserId(req);
    const body = await req.json().catch(() => null);
    const parsed = memorySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid memory data' }, { status: 400 });
    }

    const { key, value, category } = parsed.data;

    const record = await prisma.userMemory.upsert({
      where: {
        userId_key: {
          userId,
          key: key.toLowerCase().trim(),
        },
      },
      create: {
        userId,
        key: key.toLowerCase().trim(),
        value: value.trim(),
        category,
      },
      update: {
        value: value.trim(),
        category,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, memory: record });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Failed to save memory' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const userId = getAuthenticatedUserId(req);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Memory ID required' }, { status: 400 });
    }

    // Strict user isolation check
    await prisma.userMemory.deleteMany({
      where: {
        id,
        userId,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Failed to delete memory' }, { status: 500 });
  }
}
