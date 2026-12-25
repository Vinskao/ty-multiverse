import type { APIRoute } from 'astro';

// Every schedule and whether it ran (docs/PALAIS_SYSTEMS.md). maya-sawa decides who may read it; this only passes the sign-in on.
const MAYA_SAWA_URL = process.env.MAYA_SAWA_INTERNAL_URL || import.meta.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa';

export const GET: APIRoute = async ({ request }) => {
  const authorization = request.headers.get('authorization');
  if (!authorization?.toLowerCase().startsWith('bearer ')) return Response.json({ detail: 'Bearer token required' }, { status: 401 });
  try {
    const response = await fetch(`${MAYA_SAWA_URL}/market/admin/schedules`, {
      headers: { Accept: 'application/json', Authorization: authorization }, signal: AbortSignal.timeout(25000),
    });
    return new Response(response.body, { status: response.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ detail: 'Schedules unavailable' }, { status: 502 });
  }
};
