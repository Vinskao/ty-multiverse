import type { APIRoute } from 'astro';
import { RUN_ID, readRoute, runImage } from '../../../services/server/runImage';

/** The preview picture of a shared run: its own route and numbers. */
export const GET: APIRoute = async ({ params }) => {
  const id = params.id ?? '';
  if (!RUN_ID.test(id)) return new Response(null, { status: 404 });
  try {
    const route = await readRoute(id);
    if (!route) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(await runImage(route)), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=3600' } });
  } catch (error) {
    console.warn('Run image failed', error);
    return new Response(null, { status: 502 });
  }
};
