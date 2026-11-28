import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({
    success: true,
    message: 'Logged out successfully',
  });

  // Clear authentication cookies
  response.cookies.set('aureli_session', '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  });

  response.cookies.set('aureli_user_id', '', {
    httpOnly: false,
    path: '/',
    maxAge: 0,
  });

  return response;
}
