import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerEnv } from '@/config/env';
import { createSessionToken } from '@/lib/security/auth-service';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');
  const appUrl = getServerEnv().APP_URL || 'http://localhost:3001';

  if (error || !code) {
    return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(error || 'Google authorization declined')}`, appUrl));
  }

  try {
    const env = getServerEnv();
    const redirectUri = `${appUrl}/api/auth/google/callback`;

    // Exchange authorization code for access token
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL('/login?error=Token_exchange_failed', appUrl));
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;

    // Fetch user profile from Google UserInfo
    const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!userInfoRes.ok) {
      return NextResponse.redirect(new URL('/login?error=Failed_to_retrieve_google_user', appUrl));
    }

    const userInfo = await userInfoRes.json();
    const verifiedEmail = userInfo.email?.toLowerCase();
    const verifiedName = userInfo.name || verifiedEmail.split('@')[0];
    const verifiedPicture = userInfo.picture || '/images/profiles/default-avatar.webp';
    const googleSub = userInfo.sub;

    // Find or create in MySQL database
    let user = await prisma.user.findFirst({
      where: {
        OR: [{ email: verifiedEmail }, { googleId: googleSub }],
      },
      include: { subscription: true },
    });

    if (user) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: googleSub,
          avatar: user.avatar || verifiedPicture,
          name: user.name || verifiedName,
        },
        include: { subscription: true },
      });
    } else {
      user = await prisma.user.create({
        data: {
          email: verifiedEmail,
          name: verifiedName,
          avatar: verifiedPicture,
          googleId: googleSub,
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

    const redirectResponse = NextResponse.redirect(new URL('/dashboard', appUrl));

    redirectResponse.cookies.set('aureli_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    });

    redirectResponse.cookies.set('aureli_user_id', user.id, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    });

    return redirectResponse;
  } catch (err: any) {
    console.error('OAuth callback error:', err);
    return NextResponse.redirect(new URL('/login?error=OAuth_processing_failed', appUrl));
  }
}
