import type { APIRoute } from 'astro';

const BACKEND = process.env.TYMB_INTERNAL_URL || 'http://ty-multiverse-backend/tymb';
const MAX_BYTES = 31 * 1024 * 1024;

/**
 * Passes one TCX file to the backend with the visitor's own sign-in (ty-multiverse-backend docs/MY_RUNS.md).
 * It goes through here because the public /tymb address takes 1 MB at most, and a long run is larger.
 */
export const POST: APIRoute = async ({ request }) => {
  const authorization = request.headers.get('authorization');
  if (!authorization?.toLowerCase().startsWith('bearer ')) return Response.json({ message: 'Sign in first' }, { status: 401 });
  if (Number(request.headers.get('content-length')) > MAX_BYTES) return Response.json({ message: 'File too large' }, { status: 413 });
  try {
    const file = await request.arrayBuffer();
    if (file.byteLength > MAX_BYTES) return Response.json({ message: 'File too large' }, { status: 413 });
    const answer = await fetch(`${BACKEND}/my-runs`, { method: 'POST', body: file, signal: AbortSignal.timeout(60000),
      headers: { Authorization: authorization, 'Content-Type': 'application/octet-stream', Accept: 'application/json' } });
    return new Response(await answer.text(), { status: answer.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.warn('Run upload not passed on', (error as Error)?.name);
    return Response.json({ message: 'Upload unavailable' }, { status: 502 });
  }
};
