import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/security/auth-service';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, email, token, newPassword } = body;

    // Action 1: Request Password Reset
    if (action === 'request' || (!action && email && !newPassword)) {
      if (!email || typeof email !== 'string') {
        return NextResponse.json({ error: 'Email is required' }, { status: 400 });
      }

      const user = await prisma.user.findUnique({
        where: { email: email.trim().toLowerCase() },
      });

      if (!user) {
        // Return generic success to prevent email enumeration
        return NextResponse.json({
          success: true,
          message: 'If an account exists with this email, a reset code has been generated.',
        });
      }

      const resetToken = crypto.randomBytes(24).toString('hex');
      const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await prisma.user.update({
        where: { id: user.id },
        data: { resetToken, resetTokenExpiry },
      });

      return NextResponse.json({
        success: true,
        message: 'Password reset code generated successfully.',
        resetToken, // Provided for user convenience in developer / demo environment
      });
    }

    // Action 2: Reset Password with Token
    if (action === 'reset' || newPassword) {
      if (!token || !newPassword || typeof newPassword !== 'string') {
        return NextResponse.json({ error: 'Token and new password are required' }, { status: 400 });
      }

      if (newPassword.length < 6) {
        return NextResponse.json({ error: 'Password must be at least 6 characters long' }, { status: 400 });
      }

      const user = await prisma.user.findFirst({
        where: {
          resetToken: token,
          resetTokenExpiry: { gt: new Date() },
        },
      });

      if (!user) {
        return NextResponse.json(
          { error: 'Invalid or expired password reset token' },
          { status: 400 }
        );
      }

      const newPasswordHash = hashPassword(newPassword);

      await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: newPasswordHash,
          resetToken: null,
          resetTokenExpiry: null,
        },
      });

      return NextResponse.json({
        success: true,
        message: 'Your password has been reset successfully. You can now log in.',
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: any) {
    console.error('Reset password error:', err);
    return NextResponse.json({ error: 'Failed to process password reset request' }, { status: 500 });
  }
}
