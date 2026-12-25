import type { APIRoute } from 'astro';

const MAYA_SAWA_URL = process.env.MAYA_SAWA_INTERNAL_URL || import.meta.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa';

/** What the scheduled routines sent to Telegram. The backend gives a visitor the updates of this visit, and the owner's token everything. */
export const GET: APIRoute = async ({ request, url }) => {
  const authorization = request.headers.get('authorization');
  const limit = Math.max(1, Math.min(Number(url.searchParams.get('limit')) || 100, 200));
  // When this visit began: a visitor sees messages from then on (notifications/since.ts). Only a valid time is passed on.
  const sinceRaw = url.searchParams.get('since');
  const since = sinceRaw && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(sinceRaw) ? `&since=${encodeURIComponent(new Date(sinceRaw).toISOString())}` : '';
  try {
    const response = await fetch(`${MAYA_SAWA_URL}/market/notifications?limit=${limit}${since}`, { headers: { ...(authorization?.toLowerCase().startsWith('bearer ') ? { Authorization: authorization } : {}), Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
    return new Response(await response.text(), { status: response.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ detail: 'Notification history unavailable' }, { status: 502 });
  }
};
