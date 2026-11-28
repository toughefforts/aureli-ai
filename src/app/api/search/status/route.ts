import { NextRequest } from 'next/server';
import { testGoogleSearchCredentials } from '@/lib/search/search-router';

export const runtime = 'nodejs';

export async function GET(_request: NextRequest) {
  try {
    const status = await testGoogleSearchCredentials();
    return Response.json({
      success: true,
      hasGoogleApiKey: !!process.env.GOOGLE_SEARCH_API_KEY,
      hasGoogleEngineId: !!process.env.GOOGLE_SEARCH_ENGINE_ID,
      googleStatus: status,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Diagnostic error';
    return Response.json({ success: false, error: msg }, { status: 500 });
  }
}

