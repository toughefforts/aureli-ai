import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import fs from 'fs/promises';
import path from 'path';
import { getAuthenticatedUserId, forbiddenResponse, notFoundResponse } from '@/lib/security/auth';

export const runtime = 'nodejs';

const DATA_DIR = path.join(process.cwd(), 'data');
const BACKUP_FILE = path.join(DATA_DIR, 'conversations.json');

async function getLocalStore(): Promise<any[]> {
  try {
    const content = await fs.readFile(BACKUP_FILE, 'utf8');
    return JSON.parse(content);
  } catch {
    return [];
  }
}

async function saveLocalStore(items: any[]): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(BACKUP_FILE, JSON.stringify(items, null, 2), 'utf8');
  } catch {}
}

// GET full conversation with all messages — strictly isolated by user
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = getAuthenticatedUserId(req);

    // 1. Try MySQL Prisma
    try {
      const conversation = await prisma.conversation.findUnique({
        where: { id },
        include: { messages: { orderBy: { createdAt: 'asc' } } },
      });

      if (conversation) {
        // Enforce user isolation: IDOR prevention
        if (conversation.userId !== userId) {
          return forbiddenResponse('Access denied: You do not have permission to view this conversation.');
        }

        return NextResponse.json({
          conversation: {
            id: conversation.id,
            title: conversation.title,
            model: conversation.model,
            createdAt: conversation.createdAt.toISOString(),
            updatedAt: conversation.updatedAt.toISOString(),
            messages: conversation.messages.map((m) => {
              let parsedAttachments: any = undefined;
              if (m.attachments) {
                try {
                  parsedAttachments = typeof m.attachments === 'string' ? JSON.parse(m.attachments) : m.attachments;
                } catch {}
              }
              const generatedImage = parsedAttachments?.generatedImage || undefined;
              return {
                id: m.id,
                role: m.role,
                content: m.content,
                modelUsed: m.model,
                attachments: parsedAttachments,
                generatedImage,
                timestamp: m.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              };
            }),
          },
        });
      }
    } catch {}

    // 2. Fallback to local store
    const local = await getLocalStore();
    const found = local.find((c) => c.id === id);
    if (found) {
      if ((found.userId || 'default_user_1') !== userId) {
        return forbiddenResponse('Access denied: You do not have permission to view this conversation.');
      }
      return NextResponse.json({ conversation: found });
    }

    return notFoundResponse('Conversation not found');
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err?.message || 'Database error' }, { status: 500 });
  }
}

// DELETE a conversation — strictly isolated by user
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = getAuthenticatedUserId(req);

    // Verify ownership in MySQL
    try {
      const existing = await prisma.conversation.findUnique({
        where: { id },
        select: { userId: true },
      });

      if (existing) {
        if (existing.userId !== userId) {
          return forbiddenResponse('Access denied: You do not have permission to delete this conversation.');
        }
        await prisma.conversation.delete({ where: { id } });
      }
    } catch {}

    // Update local store with ownership verification
    const local = await getLocalStore();
    const existingLocal = local.find((c) => c.id === id);
    if (existingLocal && (existingLocal.userId || 'default_user_1') !== userId) {
      return forbiddenResponse('Access denied: You do not have permission to delete this conversation.');
    }

    const next = local.filter((c) => c.id !== id);
    await saveLocalStore(next);

    return NextResponse.json({ success: true, message: 'Conversation deleted' });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err?.message || 'Failed to delete' }, { status: 500 });
  }
}

// PATCH rename a conversation — strictly isolated by user
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = getAuthenticatedUserId(req);
    const body = await req.json();
    const { title } = body;

    if (!title || typeof title !== 'string') {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    // Verify ownership in MySQL
    try {
      const existing = await prisma.conversation.findUnique({
        where: { id },
        select: { userId: true },
      });

      if (existing) {
        if (existing.userId !== userId) {
          return forbiddenResponse('Access denied: You do not have permission to rename this conversation.');
        }
        await prisma.conversation.update({
          where: { id },
          data: { title: title.trim(), updatedAt: new Date() },
        });
      }
    } catch {}

    // Update local store with ownership verification
    const local = await getLocalStore();
    const item = local.find((c) => c.id === id);
    if (item) {
      if ((item.userId || 'default_user_1') !== userId) {
        return forbiddenResponse('Access denied: You do not have permission to rename this conversation.');
      }
      item.title = title.trim();
      item.updatedAt = new Date().toISOString();
      await saveLocalStore(local);
    }

    return NextResponse.json({ success: true, title: title.trim() });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err?.message || 'Failed to rename' }, { status: 500 });
  }
}
