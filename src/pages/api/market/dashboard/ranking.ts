import type { APIRoute } from 'astro';

const MAYA_SAWA_URL = process.env.MAYA_SAWA_INTERNAL_URL || import.meta.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa';

// Long-run value and value for money of the tracked companies. A signed-in account also gets the holdings that are on no list.
export const GET: APIRoute = async ({ request }) => {
  const token = request.headers.get('Authorization');
  try {
    const response = await fetch(`${MAYA_SAWA_URL}/market/dashboard/ranking`, { headers: { Accept: 'application/json', ...(token ? { Authorization: token } : {}) }, signal: AbortSignal.timeout(20000) });
    return new Response(await response.text(), { status: response.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ detail: 'The ranking is unavailable' }, { status: 503 });
  }
};
