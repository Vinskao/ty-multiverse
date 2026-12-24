// The Palais pages' view of the character files: what exists, and which address to show (docs/PALAIS_SYSTEMS.md).
import type { PeopleMedia } from '../../services/server/peopleMedia';

export type { PeopleMedia };
let loaded: Promise<PeopleMedia> | null = null;

export function loadMedia(refresh = false, fetcher: typeof fetch = fetch): Promise<PeopleMedia> {
  if (loaded && !refresh) return loaded;
  const request = (async () => {
    const response = await fetcher(`/api/people/media${refresh ? '?refresh=1' : ''}`, { signal: AbortSignal.timeout(60_000) });
    if (!response.ok) throw new Error(`角色媒體清單讀取失敗（${response.status}）`);
    return await response.json() as PeopleMedia;
  })();
  loaded = request;
  request.catch(() => { if (loaded === request) loaded = null; });
  return request;
}

export function mediaUrls(base: string, media: PeopleMedia) {
  const root = base.replace(/\/+$/, '');
  const stamp = (file: string) => (media.images[file] ? `?v=${media.images[file]}` : '');
  return {
    has: (file: string) => file in media.images,
    /** 320 px wide, about 20 KB: cards and walls. The originals are 2 to 3 MB each. */
    thumb: (file: string) => `${root}/thumbs/${encodeURIComponent(file)}.webp${stamp(file)}`,
    /** Full size: one picture at a time, or for an exported image. */
    original: (file: string) => `${root}/${encodeURIComponent(file)}.png${stamp(file)}`,
    video: (file: string) => `${root}/${encodeURIComponent(file)}.mp4`,
    /** The normal picture first, then the fighting and ruined ones that exist. */
    variants: (name: string) => [name, `${name}Fighting`, `${name}Ruined`].filter((file) => file in media.images),
  };
}
export type MediaUrls = ReturnType<typeof mediaUrls>;

/** Shows the thumbnail; a character without one still gets the original. */
export function showThumb(img: HTMLImageElement, urls: MediaUrls, file: string) {
  img.onerror = () => { img.onerror = null; img.src = urls.original(file); };
  img.src = urls.thumb(file);
}
