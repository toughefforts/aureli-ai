import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, subject, message } = body;

    if (!name || !email || !message) {
      return NextResponse.json({ error: 'Name, email, and message are required.' }, { status: 400 });
    }

    if (!email.includes('@') || !email.includes('.')) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    // Process contact dispatch
    console.log(`[Contact Submission] From: ${name} <${email}> | Subject: ${subject}`);

    return NextResponse.json({
      success: true,
      message: 'Your inquiry has been successfully received by our enterprise support engineering team.',
    });
  } catch (err: any) {
    console.error('Contact error:', err);
    return NextResponse.json({ error: 'Failed to transmit contact inquiry.' }, { status: 500 });
  }
}
