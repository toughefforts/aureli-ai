import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateAIImage } from '@/lib/ai/images/image-generator';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId, ensureUser } from '@/lib/security/auth';
import { checkRateLimit } from '@/lib/security/rate-limit';

export const runtime = 'nodejs';

const generateImageSchema = z.object({
  prompt: z
    .string()
    .min(1, 'Prompt is required for image generation.')
    .max(2000, 'Prompt cannot exceed 2000 characters.'),
  negativePrompt: z.string().max(1000).optional(),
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
  seed: z.number().int().optional(),
  engine: z
    .enum(['auto', 'gemini', 'imagen', 'dall-e-3', 'flux'])
    .optional()
    .default('auto'),
  watermark: z
    .object({
      enabled: z.boolean().optional(),
      position: z.enum(['bottom-right', 'bottom-left', 'top-right', 'top-left']).optional(),
      opacity: z.number().min(0.1).max(1.0).optional(),
    })
    .optional(),
  userId: z.string().optional(),
  conversationId: z.string().optional(),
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

    const parseResult = generateImageSchema.safeParse(rawBody);
    if (!parseResult.success) {
      const firstError = parseResult.error.issues[0]?.message || 'Invalid image parameters provided.';
      return NextResponse.json(
        { error: firstError, details: parseResult.error.issues },
        { status: 400 }
      );
    }

    const {
      prompt,
      negativePrompt,
      style,
      aspectRatio,
      resolution,
      seed,
      engine,
      watermark,
      userId,
    } = parseResult.data;

    const activeUserId = userId || getAuthenticatedUserId(req);

    const rate = checkRateLimit(`img_gen:${activeUserId}`, 15, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded for image generation. Please wait before trying again.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const result = await generateAIImage({
      prompt: prompt.trim(),
      negativePrompt,
      style,
      aspectRatio,
      resolution,
      seed,
      engine,
      userId: activeUserId,
      watermark,
    });

    // Persist to Prisma MySQL if available
    try {
      const user = await ensureUser(activeUserId);

      await prisma.generatedImage.create({
        data: {
          userId: user.id,
          prompt: result.prompt,
          imageUrl: result.url,
          cleanUrl: result.cleanUrl,
          pngUrl: result.pngUrl,
          cleanPngUrl: result.cleanPngUrl,
          model: `Aureli Studio (${result.resolutionLabel})`,
          provider: `${result.engine} (${result.width}x${result.height})`,
          dimensions: `${result.width} × ${result.height}`,
          aspectRatio: result.aspectRatio,
          format: 'jpg',
          status: 'COMPLETED',
        },
      });
    } catch (dbErr) {
      console.warn('Prisma GeneratedImage record error (non-fatal):', dbErr);
    }

    return NextResponse.json({
      success: true,
      image: result,
    });
  } catch (error: any) {
    console.error('Image generation route error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to generate image' },
      { status: 500 }
    );
  }
}
