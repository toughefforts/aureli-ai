import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateAIImage } from '@/lib/ai/images/image-generator';
import { getAuthenticatedUserId } from '@/lib/security/auth';

export const runtime = 'nodejs';

const editImageSchema = z.object({
  prompt: z.string().min(1, 'Prompt is required').max(2000),
  originalPrompt: z.string().max(2000).optional(),
  style: z
    .enum([
      'natural',
      'photorealistic',
      'cinematic',
      '3d-render',
      'anime',
      'digital-art',
      'product-photography',
      'architecture',
      'cyberpunk',
      'watercolor',
      'minimalist',
      'none',
      'auto',
    ])
    .optional()
    .default('natural'),
  aspectRatio: z
    .enum(['1:1', '16:9', '9:16', '4:3', '21:9'])
    .optional()
    .default('1:1'),
  resolution: z
    .enum(['HD', 'FHD', '2K', '4K'])
    .optional()
    .default('HD'),
  variationType: z.enum(['variation', 'refine']).optional().default('variation'),
  userId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json().catch(() => null);
    if (!rawBody) {
      return NextResponse.json(
        { error: 'Invalid JSON request payload.' },
        { status: 400 }
      );
    }

    const parseResult = editImageSchema.safeParse(rawBody);
    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.issues[0]?.message || 'Invalid parameters' },
        { status: 400 }
      );
    }

    const {
      prompt,
      originalPrompt,
      style,
      aspectRatio,
      resolution,
      variationType,
      userId,
    } = parseResult.data;

    const activeUserId = userId || getAuthenticatedUserId(req);

    const combinedPrompt =
      variationType === 'variation'
        ? `${originalPrompt || prompt}, alternative composition and lighting variation, studio quality`
        : originalPrompt
        ? `${prompt}, retaining the subject and style of ${originalPrompt}`
        : prompt;

    const result = await generateAIImage({
      prompt: combinedPrompt,
      style,
      aspectRatio,
      resolution,
      seed: Math.floor(Math.random() * 9999999),
      userId: activeUserId,
    });

    return NextResponse.json({
      success: true,
      image: result,
    });
  } catch (error: any) {
    console.error('Image edit/variation error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to create image variation' },
      { status: 500 }
    );
  }
}
