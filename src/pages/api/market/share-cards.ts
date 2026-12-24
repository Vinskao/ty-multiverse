import type { APIRoute } from 'astro';
import { cardList } from '../../../services/server/shareCards';

/** The data cards the site can share (docs/SHARING.md): for the buttons next to the live tables. */
export const GET: APIRoute = async () => {
  try {
    return Response.json({ kinds: await cardList() }, { headers: { 'Cache-Control': 'public, max-age=300' } });
  } catch {
    return Response.json({ detail: 'Share cards are unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
};
