import type { APIRoute } from 'astro';

const MAYA_SAWA_URL = process.env.MAYA_SAWA_INTERNAL_URL || import.meta.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa';

// Total size of the markets a stock sells into (CCL, information security...); ?code= limits it to that stock.
export const GET: APIRoute = async ({ request }) => {
  const code = new URL(request.url).searchParams.get('code');
  if (code !== null && !/^[A-Z0-9]{1,12}(-[A-Z]{2})?$/i.test(code)) return Response.json({ detail: 'Invalid record code' }, { status: 422 });
  try {
    const query = code ? `?code=${encodeURIComponent(code.toUpperCase())}` : '';
    const response = await fetch(`${MAYA_SAWA_URL}/market/dashboard/market-sizes${query}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
    return new Response(await response.text(), { status: response.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ detail: 'Market sizes are unavailable' }, { status: 503 });
  }
};
