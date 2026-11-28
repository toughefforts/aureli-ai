import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getActiveApiKey } from '@/lib/security/credentials';
import { getCachedGenAIClient } from '@/lib/ai/providers/gemini';
import { getAuthenticatedUserId } from '@/lib/security/auth';

export const runtime = 'nodejs';

const enhancePromptSchema = z.object({
  prompt: z.string().min(1, 'Prompt is required').max(1000),
  style: z.string().optional().default('cinematic'),
});

const ARTISTIC_EXPANSIONS: Record<string, string[]> = {
  natural: [
    'high fidelity',
    'sharp details',
    'natural lighting',
  ],
  photorealistic: [
    'photorealistic micro-textures',
    'natural studio lighting',
    'sharp crisp focus',
    '8K resolution',
  ],
  cinematic: [
    'cinematic atmospheric lighting',
    'balanced color grading',
    'volumetric depth',
    'high resolution still',
  ],
  '3d-render': [
    'raytraced global illumination',
    'ambient occlusion',
    'clean physical materials',
    'high poly detail',
  ],
  anime: [
    'clean anime art style',
    'vibrant luminous palette',
    'crisp linework',
  ],
  'digital-art': [
    'concept art illustration',
    'dynamic atmospheric lighting',
    'detailed brushwork',
  ],
  cyberpunk: [
    'futuristic cyberpunk aesthetic',
    'neon reflections',
    'atmospheric lighting',
  ],
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = enhancePromptSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid request parameters' },
        { status: 400 }
      );
    }

    const { prompt, style } = parsed.data;
    const userId = getAuthenticatedUserId(req);

    // 1. Try Gemini GenAI API for contextual semantic prompt expansion
    const geminiCred = await getActiveApiKey('gemini', userId);
    if (geminiCred.key) {
      try {
        const client = getCachedGenAIClient(geminiCred.key);
        const systemPrompt = `You are an elite prompt engineer for modern diffusion models (Midjourney v6, FLUX.1, Imagen 3).
Your job is to expand the user's basic image prompt into a rich, vivid, descriptive visual prompt.
Rules:
- Output ONLY the enhanced prompt. Do not output conversational text or quotes.
- Incorporate specific camera angles, lighting conditions (e.g. golden hour, volumetric rays), atmosphere, materials, and stylistic nuances.
- Keep the enhanced prompt under 80 words.
- Maintain the user's original concept and intent faithfully.`;

        const response = await client.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: [
            {
              role: 'user',
              parts: [{ text: `Style preset: ${style}\nUser input prompt: "${prompt}"\n\nProduce the enhanced diffusion prompt:` }],
            },
          ],
          config: {
            systemInstruction: systemPrompt,
            temperature: 0.7,
            maxOutputTokens: 200,
          },
        });

        const enhancedText = response?.text?.trim().replace(/^["']|["']$/g, '');
        if (enhancedText && enhancedText.length > prompt.length) {
          return NextResponse.json({
            success: true,
            originalPrompt: prompt,
            enhancedPrompt: enhancedText,
            source: 'gemini-ai',
          });
        }
      } catch (geminiErr) {
        console.warn('[Enhance Prompt] Gemini API unavailable, falling back to heuristic engine:', geminiErr);
      }
    }

    // 2. High-Fidelity Heuristic Rule-based Expansion Fallback
    const styleModifiers = ARTISTIC_EXPANSIONS[style] || ARTISTIC_EXPANSIONS.cinematic;
    const selectedModifiers = styleModifiers.slice(0, 4).join(', ');
    const enhancedPrompt = selectedModifiers
      ? `${prompt.trim()}, ${selectedModifiers}, high resolution`
      : prompt.trim();

    return NextResponse.json({
      success: true,
      originalPrompt: prompt,
      enhancedPrompt,
      source: 'heuristic-engine',
    });
  } catch (error: any) {
    console.error('Enhance prompt route error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to enhance prompt' },
      { status: 500 }
    );
  }
}
