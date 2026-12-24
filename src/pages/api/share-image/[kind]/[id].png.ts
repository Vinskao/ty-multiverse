import type { APIRoute } from 'astro';
import sharp from 'sharp';

const maya = process.env.MAYA_SAWA_INTERNAL_URL || import.meta.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa';
const KINDS: Record<string, { id: RegExp; from: (id: string) => string; instead: string; shape?: (picture: Buffer) => Promise<Buffer> }> = {
  peers: { id: /^[a-z0-9][a-z0-9-]{1,47}$/, from: id => `comparisons/${id}/preview.png`, instead: '/assets/tools/peers.png' },
  // A data card: <kind>.<issue> (docs/SHARING.md).
  cards: { id: /^[a-z][a-z0-9-]{2,29}\.[A-Za-z0-9][A-Za-z0-9-]{3,31}$/, from: id => `share-cards/${id.replace('.', '/')}/preview.png`, instead: '/assets/tools/cards.png' },
  // The seminar invitation of one day, with that day's speakers.
  invitation: { id: /^\d{4}-\d{2}-\d{2}$/, from: id => `invitations/${id}/preview.png`, instead: '/assets/tools/reading.png' },
  // The stock card is made for posts (1080x1350): name, date and conclusion sit in the part that is kept.
  stock: { id: /^[A-Z0-9]{1,12}(-[A-Z]{2})?$/, from: id => `cards/stock/${id}/latest.png`, instead: '/assets/og-market-lab.png',
    shape: picture => sharp(picture).extract({ left: 0, top: 240, width: 1080, height: 567 }).resize(1200, 630).png({ palette: true }).toBuffer() },
};

/** The 1200x630 preview of a shared comparison, data card, seminar or stock. When the market server is away, the picture of the service. */
export const GET: APIRoute = async ({ params }) => {
  const kind = KINDS[params.kind ?? ''];
  const id = params.id ?? '';
  if (!kind || !kind.id.test(id)) return new Response(null, { status: 404 });
  try {
    const response = await fetch(`${maya}/market/publishing/${kind.from(id)}`, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const picture = Buffer.from(await response.arrayBuffer());
    return new Response(new Uint8Array(kind.shape ? await kind.shape(picture) : picture), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=3600' } });
  } catch (error) {
    console.warn('Share image not available', kind.from(id), error instanceof Error ? error.message : '');
    return new Response(null, { status: 302, headers: { Location: kind.instead, 'Cache-Control': 'no-store' } });
  }
};
