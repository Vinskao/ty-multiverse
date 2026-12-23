import type { APIRoute } from 'astro';
import { podcastEpisodes } from '../../services/server/podcastEpisodes';

const base = process.env.MAYA_SAWA_INTERNAL_URL || import.meta.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa';

/** Episodes for the player in the top bar. */
export const GET: APIRoute = async () => {
  try {
    const response = await fetch(`${base}/market/podcast.xml`, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return Response.json({ episodes: podcastEpisodes(await response.text()) }, { headers: { 'Cache-Control': 'public, max-age=300' } });
  } catch {
    return Response.json({ error: 'Podcast unavailable' }, { status: 502 });
  }
};
