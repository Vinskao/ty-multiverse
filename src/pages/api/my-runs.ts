import type { APIRoute } from 'astro';
import { phoneAnswer } from '../../services/server/phoneUpload';

const BACKEND = process.env.TYMB_INTERNAL_URL || 'http://ty-multiverse-backend/tymb';
const MAX_BYTES = 31 * 1024 * 1024;

/**
 * Passes one TCX file to the backend (ty-multiverse-backend docs/MY_RUNS.md) with the visitor's own sign-in, or with the upload key
 * of their iPhone shortcut; the phone gets one plain sentence back, because its notification shows the answer as it is.
 * It goes through here because the public /tymb address takes 1 MB at most, and a long run is larger.
 */
export const POST: APIRoute = async ({ request }) => {
  const authorization = request.headers.get('authorization');
  const key = request.headers.get('x-upload-key')?.trim();
  const reply = (status: number, body: string) => key !== undefined
    ? new Response(phoneAnswer(status, body, request.headers.get('accept-language')), { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })
    : new Response(body, { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  const problem = (status: number, message: string) => reply(status, JSON.stringify({ message }));
  if (key !== undefined ? !/^tym_[\w-]{43}$/.test(key) : !authorization?.toLowerCase().startsWith('bearer ')) return problem(401, 'Sign in first');
  if (Number(request.headers.get('content-length')) > MAX_BYTES) return problem(413, 'File too large');
  try {
    const file = await request.arrayBuffer();
    if (file.byteLength > MAX_BYTES) return problem(413, 'File too large');
    const answer = await fetch(`${BACKEND}/my-runs${key !== undefined ? '/phone' : ''}`, { method: 'POST', body: file, signal: AbortSignal.timeout(60000),
      headers: { ...(key !== undefined ? { 'X-Upload-Key': key } : { Authorization: authorization! }), 'Content-Type': 'application/octet-stream', Accept: 'application/json' } });
    return reply(answer.status, await answer.text());
  } catch (error) {
    console.warn('Run upload not passed on', (error as Error)?.name);
    return problem(502, 'Upload unavailable');
  }
};
