import type { APIRoute } from 'astro';
import { publicJsonSnapshot } from '../../../services/server/homePublicReads';
import { fearFrom, type Fear } from '../../../scripts/tools/fear';

const macro = publicJsonSnapshot<any>('/market/dashboard/macro', 300_000, 3_600_000, 20_000);

export const GET: APIRoute = async () => {
  const fear: Fear | null = await macro().then(fearFrom).catch(() => null);
  return fear?.tw || fear?.us ? Response.json(fear, { headers: { 'Cache-Control': 'public, max-age=60' } })
    : Response.json({ detail: 'Market data unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
};
