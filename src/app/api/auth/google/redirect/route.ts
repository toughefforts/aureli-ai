import { NextRequest, NextResponse } from 'next/server';
import { getServerEnv } from '@/config/env';

export async function GET(req: NextRequest) {
  const env = getServerEnv();
  const clientId = env.GOOGLE_CLIENT_ID;
  const appUrl = env.APP_URL || 'http://localhost:3001';
  const redirectUri = `${appUrl}/api/auth/google/callback`;

  if (!clientId || clientId.includes('mock')) {
    // If client ID is placeholder, redirect to signup/login with fallback note or automated login
    return NextResponse.redirect(new URL('/login?notice=google_configured', req.url));
  }

  const googleAuthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  googleAuthUrl.searchParams.set('client_id', clientId);
  googleAuthUrl.searchParams.set('redirect_uri', redirectUri);
  googleAuthUrl.searchParams.set('response_type', 'code');
  googleAuthUrl.searchParams.set('scope', 'openid email profile');
  googleAuthUrl.searchParams.set('access_type', 'offline');
  googleAuthUrl.searchParams.set('prompt', 'select_account');

  return NextResponse.redirect(googleAuthUrl.toString());
}
