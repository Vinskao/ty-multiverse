// A finished 3D share video is kept, so the same one is never made twice: on this device for whoever made it, and on
// the site when the cloud job (scripts/film-runs.mjs) or the owner made it, for every phone (maya-sawa api/run_film.py).
import type { RunRoute } from './runFlyover';

const SHELF = 'run-films';
/** How many films stay on one phone (about 25 MB each). */
const KEEP = 8;
/** Raise this when the film looks different: every stored film is then made again. */
const DRAWING = 8;
const ANSWER_MS = 8000;

/** The address of a film. A corrected run has other totals, so it gets a new film. */
export const filmUrl = (route: Pick<RunRoute, 'id' | 'km' | 'seconds'>, zh: boolean, drawing = DRAWING) =>
  `/maya-sawa/run-film/${encodeURIComponent(route.id)}/${zh ? 'zh' : 'en'}?v=${drawing}-${route.km}-${Math.round(route.seconds)}`;

const shelf = () => (typeof caches === 'undefined' ? Promise.resolve(null) : caches.open(SHELF).catch(() => null));

async function putOnShelf(url: string, film: Blob) {
  const store = await shelf();
  if (!store) return;
  try {
    // The older film of this run is out of date; beyond that the longest-kept ones make room.
    const base = url.split('?')[0];
    const kept = await store.keys();
    const stale = kept.filter(request => new URL(request.url).pathname === base);
    const others = kept.filter(request => !stale.includes(request));
    await Promise.all([...stale, ...others.slice(0, Math.max(0, others.length - KEEP + 1))].map(request => store.delete(request)));
    await store.put(url, new Response(film, { headers: { 'Content-Type': 'video/mp4' } }));
  } catch (error) { console.warn('Run film not kept on this device', error); }
}

/** The film made earlier, from this device or from the site; null when it still has to be made. */
export async function storedFilm(route: RunRoute, zh: boolean, signal: AbortSignal, drawing = DRAWING): Promise<File | null> {
  const url = filmUrl(route, zh, drawing);
  const file = (film: Blob) => new File([film], `run-${route.day}.mp4`, { type: 'video/mp4' });
  const here = await shelf().then(store => store?.match(url)).catch(() => undefined);
  if (here) return file(await here.blob());
  const slow = new AbortController();   // not AbortSignal.any: iPhones before iOS 17.4 lack it
  signal.addEventListener('abort', () => slow.abort());
  const timer = setTimeout(() => slow.abort(), ANSWER_MS);   // until the answer starts; the download itself may take longer
  try {
    const answer = await fetch(url, { signal: slow.signal });
    clearTimeout(timer);
    if (!answer.ok || !answer.headers.get('content-type')?.startsWith('video/')) return null;
    const film = await answer.blob();
    await putOnShelf(url, film);
    return file(film);
  } catch { signal.throwIfAborted(); return null; } finally { clearTimeout(timer); }
}

/** The film as it was drawn before, one or two looks ago. Good enough until the cloud job has made the new one, which takes it hours for all runs. */
export const olderFilm = async (route: RunRoute, zh: boolean, signal: AbortSignal) =>
  await storedFilm(route, zh, signal, DRAWING - 1) ?? storedFilm(route, zh, signal, DRAWING - 2);

/** Resolves when the site has the film: the cloud job starts within minutes of a new record. Never resolves once aborted. */
export function filmArrives(route: RunRoute, zh: boolean, signal: AbortSignal, everyMs = 20000): Promise<File> {
  return new Promise(resolve => {
    const look = async () => {
      const film = signal.aborted ? null : await storedFilm(route, zh, signal).catch(() => null);
      if (signal.aborted) return;
      if (film) resolve(film); else timer = setTimeout(look, everyMs);
    };
    let timer = setTimeout(look, everyMs);
    signal.addEventListener('abort', () => clearTimeout(timer));
  });
}

/** Makes the film here unless the site's film arrives first; then this phone stops working on it. */
export async function makeOrReceive(route: RunRoute, zh: boolean, signal: AbortSignal, make: (signal: AbortSignal) => Promise<File>, everyMs?: number): Promise<{ film: File; madeHere: boolean }> {
  const own = new AbortController();
  signal.addEventListener('abort', () => own.abort());
  try {
    return await Promise.race([make(own.signal).then(film => ({ film, madeHere: true })),
      filmArrives(route, zh, own.signal, everyMs).then(film => ({ film, madeHere: false }))]);
  } finally { own.abort(); }
}

/** Keeps a film that was just made on this device. */
export const keepFilm = (route: RunRoute, zh: boolean, film: File): Promise<void> => putOnShelf(filmUrl(route, zh), film);

/** Where a film is: `site` for every device, `here` only on this one. */
export type FilmPlace = 'saving' | 'site' | 'here';

/** Stores the owner's film on the site and tells where it ended up. Signed out (no `ownerToken`), nothing is sent. */
export async function tellWhere(route: RunRoute, zh: boolean, film: File, ownerToken: (() => Promise<string | null>) | null, tell: (place: FilmPlace) => void, waitMs?: number): Promise<void> {
  if (ownerToken) tell('saving');
  const there = ownerToken ? await saveOnSite(route, zh, film, ownerToken, waitMs)
    : await fetch(filmUrl(route, zh), { method: 'HEAD' }).then(answer => answer.ok).catch(() => false);
  tell(there ? 'site' : 'here');
}

/**
 * Stores the owner's film on the site unless it is there already. Also asked for a film this device kept from before:
 * sending it takes about half a minute, and the page may be closed, the site restarting or the sign-in expired by then.
 * The token is therefore asked for again before every attempt.
 */
export async function saveOnSite(route: RunRoute, zh: boolean, film: File, ownerToken: () => Promise<string | null>, waitMs = 30000): Promise<boolean> {
  const url = filmUrl(route, zh);
  let status: number | string = 'offline';
  for (let turn = 0; turn < 6; turn++) {
    if (turn) await new Promise(done => setTimeout(done, waitMs));
    const there = await fetch(url, { method: 'HEAD' }).catch(() => null);
    if (there?.ok) return true;
    if (there?.status !== 404) { status = there?.status ?? 'offline'; continue; }
    const token = await ownerToken();
    if (!token) { status = 'not signed in as the owner'; continue; }
    const answer = await fetch(url, { method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'video/mp4' }, body: film }).catch(() => null);
    if (answer?.ok) return true;
    status = answer?.status ?? 'offline';
    if (answer && answer.status < 500 && answer.status !== 401) break;
  }
  console.warn('Run film not stored on the site', status);
  return false;
}
