import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import fs from 'fs/promises';
import path from 'path';
import { getAuthenticatedUserId, ensureUser } from '@/lib/security/auth';

export const runtime = 'nodejs';

const DATA_DIR = path.join(process.cwd(), 'data');
const BACKUP_FILE = path.join(DATA_DIR, 'conversations.json');

async function getLocalStore(): Promise<any[]> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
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

// GET all conversations for the authenticated user
export async function GET(req: NextRequest) {
  const userId = getAuthenticatedUserId(req);

  // 1. Try Prisma MySQL
  try {
    const conversations = await prisma.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
          select: { content: true, role: true, createdAt: true },
        },
      },
    });

    if (conversations && conversations.length > 0) {
      const formatted = conversations.map((c) => ({
        id: c.id,
        title: c.title,
        model: c.model,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
        lastMessage: c.messages[0]?.content || '',
      }));
      return NextResponse.json({ conversations: formatted });
    }
  } catch {
    // Continue to fallback
  }

  // 2. Persistent fallback store (isolated by userId)
  const local = await getLocalStore();
  const userFiltered = local.filter((c) => (c.userId || 'default_user_1') === userId);
  const sorted = userFiltered.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  return NextResponse.json({
    conversations: sorted.map((c) => ({
      id: c.id,
      title: c.title,
      model: c.model,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      lastMessage: c.messages?.[c.messages.length - 1]?.content || '',
    })),
  });
}

// POST create or update conversation for authenticated user
export async function POST(req: NextRequest) {
  const userId = getAuthenticatedUserId(req);

  try {
    const body = await req.json();
    const { id, title, model, messages } = body;

    const convoId = id || `convo-${Date.now()}`;
    const cleanTitle = title || (messages && messages[0]?.content ? messages[0].content.slice(0, 40) : 'New Chat');
    const nowIso = new Date().toISOString();

    // Always update persistent local backup
    const local = await getLocalStore();
    const existingIdx = local.findIndex((c) => c.id === convoId);
    const convoObj = {
      id: convoId,
      userId,
      title: cleanTitle,
      model: model || 'Gemini 3.1',
      updatedAt: nowIso,
      createdAt: existingIdx >= 0 ? local[existingIdx].createdAt : nowIso,
      messages: messages || [],
    };

    if (existingIdx >= 0) {
      local[existingIdx] = convoObj;
    } else {
      local.unshift(convoObj);
    }
    await saveLocalStore(local);

    // Try Prisma MySQL
    try {
      await ensureUser(userId);

      await prisma.conversation.upsert({
        where: { id: convoId },
        create: {
          id: convoId,
          userId,
          title: cleanTitle,
          model: model || 'gemini-3.1-flash-lite',
          updatedAt: new Date(),
        },
        update: {
          title: cleanTitle,
          model: model || 'gemini-3.1-flash-lite',
          updatedAt: new Date(),
        },
      });

      if (messages && Array.isArray(messages)) {
        const operations = messages
          .filter((m) => (m.id || m.content) && m.content)
          .map((m, idx) => {
            const msgId = m.id || `${convoId}-msg-${idx}-${Date.now()}`;
            const combinedAttachments = m.generatedImage
              ? { ...(m.attachments || {}), generatedImage: m.generatedImage }
              : m.attachments ? m.attachments : undefined;

            return prisma.message.upsert({
              where: { id: msgId },
              create: {
                id: msgId,
                conversationId: convoId,
                role: m.role || 'user',
                content: m.content,
                model: m.modelUsed || model || null,
                attachments: combinedAttachments,
                createdAt: new Date(),
              },
              update: {
                content: m.content,
                attachments: combinedAttachments,
              },
            });
          });
        if (operations.length > 0) {
          await prisma.$transaction(operations);
        }
      }
    } catch (dbErr) {
      console.warn('Prisma conversation persistence warning:', dbErr);
    }

    return NextResponse.json({
      success: true,
      conversation: {
        id: convoId,
        title: cleanTitle,
        model: model || 'Gemini 3.1',
        updatedAt: nowIso,
      },
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err?.message || 'Failed to save conversation' }, { status: 500 });
  }
}
