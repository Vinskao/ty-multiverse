import type { APIRoute } from 'astro';
import { feedbackPayload } from '../../../scripts/feedback/feedback';

// Feedback after a report, a recording or a film (docs/FEEDBACK.md). The browser posts here; this server adds the internal
// secret and passes on only the checked fields, nothing about the request itself. GET is the overview for the Palais.
const MAYA_SAWA_URL = process.env.MAYA_SAWA_INTERNAL_URL || import.meta.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa';
const INTERNAL_SECRET = process.env.MARKET_INTERNAL_SECRET || import.meta.env.MARKET_INTERNAL_SECRET;
const MAX_BODY = 1024;
const answer = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

/** 204 only when it is stored: the page says thank you on that and asks to press again on anything else. */
export const POST: APIRoute = async ({ request }) => {
  const text = await request.text().catch(() => '');
  let body: unknown = null;
  try { body = text.length <= MAX_BODY ? JSON.parse(text) : null; } catch { body = null; }
  const payload = feedbackPayload(body);
  if (!payload) return answer(400);
  if (!INTERNAL_SECRET) return answer(503);
  try {
    const response = await fetch(`${MAYA_SAWA_URL}/market/internal/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Internal-Secret': INTERNAL_SECRET },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    return answer(response.ok && (await response.json()).recorded ? 204 : 503);
  } catch { return answer(503); }
};

export const GET: APIRoute = async ({ request }) => {
  const authorization = request.headers.get('authorization');
  if (!authorization?.toLowerCase().startsWith('bearer ')) return Response.json({ detail: 'Bearer token required' }, { status: 401 });
  try {
    const response = await fetch(`${MAYA_SAWA_URL}/market/admin/feedback`, {
      headers: { Accept: 'application/json', Authorization: authorization }, signal: AbortSignal.timeout(15000),
    });
    return new Response(response.body, { status: response.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ detail: 'Feedback unavailable' }, { status: 502 });
  }
};
