import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId } from '@/lib/security/auth';

export async function GET(req: NextRequest) {
  try {
    const userId = getAuthenticatedUserId(req);

    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    const transactions = await prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return NextResponse.json({
      subscription: subscription || {
        plan: 'FREE',
        status: 'ACTIVE',
        currentPeriodStart: new Date(),
        currentPeriodEnd: null,
      },
      transactions,
    });
  } catch (err: any) {
    console.error('Payment history error:', err);
    return NextResponse.json(
      { error: 'Failed to retrieve billing and transaction history' },
      { status: 500 }
    );
  }
}
