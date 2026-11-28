import { NextRequest, NextResponse } from 'next/server';
import { saveUserApiKey, AIProviderName } from '@/lib/security/credentials';
import { getAuthenticatedUserId, ensureUser } from '@/lib/security/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { provider, apiKey } = body as { provider: AIProviderName; apiKey: string };

    if (!provider || !apiKey || typeof apiKey !== 'string') {
      return NextResponse.json({ error: 'Valid provider and API key are required' }, { status: 400 });
    }

    const validProviders: AIProviderName[] = ['gemini', 'openai', 'anthropic', 'groq'];
    if (!validProviders.includes(provider)) {
      return NextResponse.json({ error: 'Unsupported AI provider' }, { status: 400 });
    }

    const userId = getAuthenticatedUserId(req);
    await ensureUser(userId);
    await saveUserApiKey(userId, provider, apiKey);

    return NextResponse.json({
      success: true,
      message: `${provider.charAt(0).toUpperCase() + provider.slice(1)} key encrypted and saved securely.`,
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err?.message || 'Failed to save credential' }, { status: 500 });
  }
}

