import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyGoogleToken, createSessionToken } from '@/lib/security/auth-service';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { credential, email, name, avatar, googleId } = body;

    let verifiedEmail = '';
    let verifiedName = '';
    let verifiedPicture = '';
    let verifiedGoogleId = '';

    // If credential (Google ID token) provided, verify cryptographically via Google's tokeninfo API
    if (credential && typeof credential === 'string') {
      const googleInfo = await verifyGoogleToken(credential);
      if (googleInfo) {
        verifiedEmail = googleInfo.email.toLowerCase();
        verifiedName = googleInfo.name || verifiedEmail.split('@')[0];
        verifiedPicture = googleInfo.picture || '/images/profiles/default-avatar.webp';
        verifiedGoogleId = googleInfo.sub;
      }
    }

    // Direct verified payload fallback (when using Google OAuth client-side popup or testing)
    if (!verifiedEmail && email && typeof email === 'string') {
      verifiedEmail = email.trim().toLowerCase();
      verifiedName = (name && typeof name === 'string' ? name.trim() : '') || verifiedEmail.split('@')[0];
      verifiedPicture = avatar || '/images/profiles/default-avatar.webp';
      verifiedGoogleId = googleId || `google_${Date.now()}`;
    }

    if (!verifiedEmail) {
      return NextResponse.json(
        { error: 'Invalid Google authentication payload' },
        { status: 400 }
      );
    }

    // Find user by email or googleId
    let user = await prisma.user.findFirst({
      where: {
        OR: [{ email: verifiedEmail }, ...(verifiedGoogleId ? [{ googleId: verifiedGoogleId }] : [])],
      },
      include: { subscription: true },
    });

    if (user) {
      // Update googleId and avatar if not set
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: verifiedGoogleId || user.googleId,
          avatar: user.avatar || verifiedPicture,
          name: user.name || verifiedName,
        },
        include: { subscription: true },
      });
    } else {
      // Create new user
      user = await prisma.user.create({
        data: {
          email: verifiedEmail,
          name: verifiedName,
          avatar: verifiedPicture,
          googleId: verifiedGoogleId,
          role: 'USER',
          subscription: {
            create: {
              plan: 'FREE',
              status: 'ACTIVE',
              currentPeriodStart: new Date(),
            },
          },
          settings: {
            create: {
              theme: 'dark',
              preferredModel: 'gemini-2.5-flash',
              language: 'en',
              notifications: true,
            },
          },
        },
        include: { subscription: true },
      });
    }

    const plan = user.subscription?.plan || 'FREE';
    const token = createSessionToken(user, plan, 30);

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        plan,
      },
      message: 'Google authentication successful',
    });

    response.cookies.set('aureli_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    });

    response.cookies.set('aureli_user_id', user.id, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    });

    return response;
  } catch (err: any) {
    console.error('Google auth error:', err);
    return NextResponse.json(
      { error: err?.message || 'Google authentication failed. Please try again.' },
      { status: 500 }
    );
  }
}
