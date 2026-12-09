import type { APIRoute } from 'astro';

const MAYA_SAWA_URL = process.env.MAYA_SAWA_INTERNAL_URL || import.meta.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa';

async function forward(request: Request, broker: string | undefined, method: 'GET' | 'POST') {
  const authorization = request.headers.get('authorization');
  if (!authorization?.toLowerCase().startsWith('bearer ')) return Response.json({ detail: 'Bearer token required' }, { status: 401 });
  if (!broker || !/^[a-z]+$/.test(broker)) return Response.json({ detail: 'Unknown broker' }, { status: 404 });
  const path = method === 'POST' ? `${broker}/snapshots` : `${broker}?limit=60`;
  try {
    const response = await fetch(`${MAYA_SAWA_URL}/market/broker-accounts/${path}`, {
      method,
      headers: { Authorization: authorization, Accept: 'application/json', ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}) },
      ...(method === 'POST' ? { body: await request.text() } : {}),
    });
    return new Response(await response.text(), { status: response.status, headers: { 'Content-Type': response.headers.get('Content-Type') || 'application/json' } });
  } catch (error) {
    console.error('Broker account request failed:', error);
    return Response.json({ error: 'Broker account data unavailable' }, { status: 502 });
  }
}

export const GET: APIRoute = ({ request, params }) => forward(request, params.broker, 'GET');
export const POST: APIRoute = ({ request, params }) => forward(request, params.broker, 'POST');
