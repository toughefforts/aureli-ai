import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId } from '@/lib/security/auth';
import { z } from 'zod';

const feedbackSchema = z.object({
  conversationId: z.string().optional(),
  messageId: z.string().optional(),
  rating: z.enum(['thumbs_up', 'thumbs_down']),
  feedback: z.string().max(1000).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const userId = getAuthenticatedUserId(req);
    const body = await req.json().catch(() => null);
    const parsed = feedbackSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid feedback data' }, { status: 400 });
    }

    const { conversationId, messageId, rating, feedback } = parsed.data;

    const record = await prisma.userFeedback.create({
      data: {
        userId,
        conversationId,
        messageId,
        rating,
        feedback,
      },
    });

    // If messageId provided, update message record too
    if (messageId) {
      await prisma.message.updateMany({
        where: { id: messageId },
        data: { feedback: rating },
      }).catch(() => {});
    }

    return NextResponse.json({ success: true, id: record.id });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Failed to submit feedback' }, { status: 500 });
  }
}
