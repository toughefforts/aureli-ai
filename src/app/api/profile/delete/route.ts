import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId } from '@/lib/security/auth';

export async function DELETE(req: NextRequest) {
  try {
    const userId = getAuthenticatedUserId(req);

    if (userId === 'default_user_1') {
      return NextResponse.json(
        { error: 'Primary developer account cannot be deleted in demo environment.' },
        { status: 403 }
      );
    }

    // Cascade delete user and all associated records
    await prisma.user.delete({
      where: { id: userId },
    });

    const response = NextResponse.json({
      success: true,
      message: 'Your account and all associated encrypted credentials and data have been permanently deleted.',
    });

    // Clear session cookies
    response.cookies.set('aureli_session', '', { path: '/', maxAge: 0 });
    response.cookies.set('aureli_user_id', '', { path: '/', maxAge: 0 });

    return response;
  } catch (err: any) {
    console.error('Delete account error:', err);
    return NextResponse.json({ error: 'Failed to delete account.' }, { status: 500 });
  }
}
