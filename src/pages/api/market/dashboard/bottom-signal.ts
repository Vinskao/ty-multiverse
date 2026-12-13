import type { APIRoute } from 'astro';
import { publicJsonSnapshot } from '../../../../services/server/homePublicReads';
import { bottomSignal } from '../../../../scripts/market/bottomSignal';

// Computed here so the home page does not download the 2 MB macro snapshot.
const macro = publicJsonSnapshot<any>('/market/dashboard/macro', 300_000, 3_600_000, 20_000);

export const GET: APIRoute = async () => {
    const signal = await macro().then(bottomSignal).catch(() => null);
    return signal ? Response.json(signal) : Response.json({ detail: 'Market data unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
};
