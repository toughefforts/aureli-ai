import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId } from '@/lib/security/auth';

export async function POST(req: NextRequest) {
  try {
    const userId = getAuthenticatedUserId(req);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { subscription: true },
    });

    if (!user || !user.subscription) {
      return NextResponse.json({ error: 'No active subscription found.' }, { status: 404 });
    }

    // Downgrade to FREE at period end or immediate
    const updated = await prisma.subscription.update({
      where: { userId },
      data: {
        plan: 'FREE',
        status: 'CANCELLED',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Subscription successfully cancelled. Your plan has been reverted to Starter Free.',
      subscription: updated,
    });
  } catch (err: any) {
    console.error('Cancel subscription error:', err);
    return NextResponse.json({ error: 'Failed to cancel subscription.' }, { status: 500 });
  }
}
