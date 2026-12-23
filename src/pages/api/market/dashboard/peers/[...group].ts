import type { APIRoute } from 'astro';

const MAYA_SAWA_URL = process.env.MAYA_SAWA_INTERNAL_URL || import.meta.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa';

// Peer comparisons: /peers lists the industry groups, /peers/{group} returns one comparison table.
export const GET: APIRoute = async ({ params }) => {
  const group = params.group ?? '';
  if (group && !/^[a-z0-9][a-z0-9-]{1,47}$/.test(group)) return Response.json({ detail: 'Invalid group id' }, { status: 422 });
  try {
    const response = await fetch(`${MAYA_SAWA_URL}/market/dashboard/peers${group ? `/${group}` : ''}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
    return new Response(await response.text(), { status: response.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ detail: 'Peer comparisons are unavailable' }, { status: 503 });
  }
};
