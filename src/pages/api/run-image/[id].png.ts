import type { APIRoute } from 'astro';
import { findRun, readRoute, runImage } from '../../../services/server/runImage';

/** The preview picture of a shared run: its own route and numbers. */
export const GET: APIRoute = async ({ params }) => {
  const id = params.id ?? '';
  try {
    const run = await findRun(id);
    const route = run && await readRoute(id);
    if (!route) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(await runImage(route, run.member)), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=3600' } });
  } catch (error) {
    console.warn('Run image failed', error);
    return new Response(null, { status: 502 });
  }
};
