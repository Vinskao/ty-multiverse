import type { APIRoute } from 'astro';
import { resolveAvatarImageBaseUrl } from '../../../services/server/avatarImage';
import { buildPeopleMedia, createMediaCache } from '../../../services/server/peopleMedia';

// File names only; the files themselves are already public on the image host, and /people/names is public too.
const IMAGE_BASE_URL = resolveAvatarImageBaseUrl({
  privateUrl: process.env.PEOPLE_IMAGE_INTERNAL_URL,
  publicUrl: process.env.PUBLIC_PEOPLE_IMAGE_URL || import.meta.env.PUBLIC_PEOPLE_IMAGE_URL,
  inCluster: !!process.env.KUBERNETES_SERVICE_HOST,
}).replace(/\/+$/, '');
const PEOPLE_URL = (process.env.TYMG_INTERNAL_URL || process.env.PUBLIC_TYMG_URL || import.meta.env.PUBLIC_TYMG_URL || '').replace(/\/+$/, '');

async function head(file: string): Promise<number | null> {
  const response = await fetch(`${IMAGE_BASE_URL}/${encodeURIComponent(file)}`, { method: 'HEAD', signal: AbortSignal.timeout(10_000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Image host answered ${response.status}`);
  return Math.floor((Date.parse(response.headers.get('last-modified') ?? '') || 0) / 1000);
}

const media = createMediaCache(async () => {
  const response = await fetch(`${PEOPLE_URL}/people/names`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`People service answered ${response.status}`);
  const body = await response.json();
  const names: unknown = Array.isArray(body) ? body : body?.data;
  if (!Array.isArray(names) || !names.length) throw new Error('No character names');
  return buildPeopleMedia(names.filter((name): name is string => typeof name === 'string' && !!name), head);
});

export const GET: APIRoute = async ({ url }) => {
  try {
    return Response.json(await media(url.searchParams.get('refresh') === '1'), { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ detail: 'Character media list unavailable' }, { status: 502 });
  }
};
