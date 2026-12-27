import type { APIRoute } from 'astro';
import { renderSVG } from 'uqr';
import { phonePath } from '../../../scripts/home/runShare';

/** A QR code that opens one run on a phone, ready to share to Instagram. Only ever an address of this site. */
export const GET: APIRoute = ({ params, url }) => {
  const id = params.id ?? '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 });
  const svg = renderSVG(`https://tymultiverse.cc${phonePath(id, 'instagram', url.searchParams.get('lang') !== 'en')}`, { border: 3 });
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400' } });
};
