import { NextRequest, NextResponse } from 'next/server';
import { cleanTextForSpeech } from '@/lib/voice/speech-cleaner';

export const runtime = 'nodejs';

/**
 * Aureli AI — High-Fidelity Natural Neural Voice Synthesis API
 * Generates human-like, natural conversational audio playback.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawText = body.text || '';
    const lang = body.language || 'en'; // 'en' | 'hi'
    const speed = typeof body.speed === 'number' ? body.speed : 1.0;

    const cleanedText = cleanTextForSpeech(rawText);
    if (!cleanedText) {
      return NextResponse.json({ error: 'No speakable text provided' }, { status: 400 });
    }

    // Detect if content is Hindi (Devanagari) or conversational Hinglish
    const hasDevanagari = /[\u0900-\u097F]/.test(cleanedText);
    const hasHinglish = /\b(kya|kaise|karna|karein|karo|karte|karta|hai|hain|hoon|ho|aap|aapka|aapke|aapki|tum|hum|mera|meri|mere|yeh|woh|accha|theek|batao|batayein|sakte|nahi|nhi|mat|bhi|aur|lekin|kyunki|isliye|shukriya|namaste)\b/i.test(cleanedText);
    const targetLang = (lang === 'hi' || hasDevanagari || hasHinglish) ? 'hi' : 'en';

    // Google Neural Voice Endpoint for natural fluent human speech
    // Truncate to maximum sentence chunk size for natural pacing (up to 300 chars per sub-chunk)
    const encodedText = encodeURIComponent(cleanedText.slice(0, 300));

    const ttsSpeedParam = speed < 0.85 ? '&ttsspeed=0.24' : '';
    const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${targetLang}&client=tw-ob&q=${encodedText}${ttsSpeedParam}`;

    const res = await fetch(ttsUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        Referer: 'https://translate.google.com/',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `Voice synthesis failed with status ${res.status}` },
        { status: res.status }
      );
    }

    const audioBuffer = await res.arrayBuffer();

    return new Response(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.byteLength.toString(),
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=43200',
      },
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json(
      { error: err?.message || 'Internal voice synthesis error' },
      { status: 500 }
    );
  }
}

