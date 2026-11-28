import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId } from '@/lib/security/auth';

export const runtime = 'nodejs';

/**
 * GET /api/images - Fetch persistent image generation history isolated by user
 */
export async function GET(req: NextRequest) {
  try {
    const userId = getAuthenticatedUserId(req);

    const images = await prisma.generatedImage.findMany({
      where: {
        userId,
        status: 'COMPLETED',
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 50,
    });

    return NextResponse.json({
      success: true,
      images: images.map((img) => ({
        id: img.id,
        url: img.imageUrl,
        cleanUrl: img.cleanUrl || img.imageUrl,
        pngUrl: img.pngUrl || img.imageUrl,
        cleanPngUrl: img.cleanPngUrl || img.cleanUrl || img.imageUrl,
        prompt: img.prompt,
        model: img.model || 'Aureli Studio',
        provider: img.provider,
        dimensions: img.dimensions || '1024 × 1024',
        aspectRatio: img.aspectRatio || '1:1',
        format: img.format || 'jpg',
        createdAt: img.createdAt.toISOString(),
      })),
    });
  } catch (error: any) {
    console.error('Failed to fetch image history:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch image history' },
      { status: 500 }
    );
  }
}
