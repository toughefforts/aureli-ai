import { NextRequest, NextResponse } from 'next/server';
import { removeUserApiKey, AIProviderName } from '@/lib/security/credentials';
import { getAuthenticatedUserId } from '@/lib/security/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { provider } = body as { provider: AIProviderName };

    if (!provider) {
      return NextResponse.json({ error: 'Provider is required' }, { status: 400 });
    }

    const userId = getAuthenticatedUserId(req);
    await removeUserApiKey(userId, provider);

    return NextResponse.json({
      success: true,
      message: `${provider} key removed.`,
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err?.message || 'Failed to remove credential' }, { status: 500 });
  }
}

