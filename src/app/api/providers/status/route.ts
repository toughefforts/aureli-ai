import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerEnv } from '@/config/env';
import { getAuthenticatedUserId } from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const env = getServerEnv();
  const userId = getAuthenticatedUserId(req);

  const statusList = [
    {
      provider: 'gemini',
      name: 'NEXUS v1.0.0 Central Engine',
      isConfigured: !!env.GEMINI_API_KEY,
      hasCustomKey: false,
      connectionStatus: env.GEMINI_API_KEY ? 'CONNECTED' : 'UNTESTED',
      lastTestedAt: null as string | null,
      maskedKey: '••••••••••••••••',
    },
  ];

  try {
    const creds = await prisma.userProviderCredential.findMany({
      where: {
        userId,
        isActive: true,
      },
    });

    for (const c of creds) {
      if (c.provider === 'gemini') {
        statusList[0].isConfigured = true;
        statusList[0].hasCustomKey = true;
        statusList[0].connectionStatus = c.connectionStatus;
        statusList[0].lastTestedAt = c.lastTestedAt ? c.lastTestedAt.toISOString() : null;
      } else {
        statusList.push({
          provider: c.provider as any,
          name: `${c.provider} (Encrypted Vault)`,
          isConfigured: true,
          hasCustomKey: true,
          connectionStatus: c.connectionStatus,
          lastTestedAt: c.lastTestedAt ? c.lastTestedAt.toISOString() : null,
          maskedKey: '••••••••••••••••',
        });
      }
    }
  } catch {
    // DB fallback
  }

  return NextResponse.json({
    providers: statusList,
  });
}
