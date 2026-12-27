import { File as NodeFile } from 'node:buffer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { filmUrl, keepFilm, makeOrReceive, olderFilm, saveOnSite, storedFilm, tellWhere } from '../../src/scripts/home/runFilmStore';
import type { RunRoute } from '../../src/scripts/home/runFlyover';

const run = (id: string, km = 12.39) => ({ id, day: '2026-12-19', km, seconds: 12824, ascentM: null, segments: [] }) as RunRoute;
const film = () => new NodeFile(['frames'], 'run.mp4', { type: 'video/mp4' }) as unknown as File;
const go = () => new AbortController().signal;

/** A small stand-in for the browser's Cache storage. */
function fakeCaches() {
  const kept = new Map<string, Response>();
  const full = (key: string | Request) => new URL(typeof key === 'string' ? key : key.url, 'https://x').href;
  const store = { keys: async () => [...kept.keys()].map(url => ({ url })), match: async (key: string) => kept.get(full(key))?.clone(),
    put: async (key: string, value: Response) => { kept.set(full(key), value); }, delete: async (key: Request) => kept.delete(full(key)) };
  return { kept, caches: { open: async () => store } };
}

describe('a finished run film is kept', () => {
  let device: ReturnType<typeof fakeCaches>;
  let site: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    device = fakeCaches();
    site = vi.fn(async () => new Response('no film yet', { status: 404 }));
    vi.stubGlobal('File', NodeFile);   // jsdom's own files cannot be put in a Response
    vi.stubGlobal('caches', device.caches);
    vi.stubGlobal('fetch', site);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('comes back from this device without asking the site', async () => {
    await keepFilm(run('a'), true, film());
    expect(site).not.toHaveBeenCalled();                      // a visitor's film is not uploaded
    const again = await storedFilm(run('a'), true, go());
    expect(await again!.text()).toBe('frames');
    expect(again!.name).toBe('run-2026-12-19.mp4');
    expect(site).not.toHaveBeenCalled();
  });

  it('is stored on the site when the owner made it, and another phone finds it there and keeps it', async () => {
    await keepFilm(run('a'), true, film());
    await tellWhere(run('a'), true, film(), async () => 'secret', () => undefined, 1);
    expect(site.mock.calls[1]).toEqual([filmUrl(run('a'), true), expect.objectContaining({ method: 'PUT', headers: expect.objectContaining({ Authorization: 'Bearer secret' }) })]);
    device.kept.clear();
    site.mockImplementation(async () => new Response('from site', { headers: { 'Content-Type': 'video/mp4' } }));
    expect(await (await storedFilm(run('a'), true, go()))!.text()).toBe('from site');
    expect(device.kept.size).toBe(1);
  });

  it('waits for a site that is restarting instead of losing the film', async () => {
    const answers = [500, 404, 500, 404, 200];   // HEAD down, HEAD, PUT down, HEAD, PUT stored
    site.mockImplementation(async () => new Response(null, { status: answers.shift() }));
    expect(await saveOnSite(run('a'), true, film(), async () => 'secret', 1)).toBe(true);
    expect(site.mock.calls.map(([, init]) => init.method)).toEqual(['HEAD', 'HEAD', 'PUT', 'HEAD', 'PUT']);
  });

  it('stores the film once the sign-in is renewed', async () => {
    const tokens = [null, 'old', 'new'];
    site.mockImplementation(async (_url, init) => new Response(null, { status: init.method === 'HEAD' ? 404 : init.headers.Authorization === 'Bearer new' ? 200 : 401 }));
    expect(await saveOnSite(run('a'), true, film(), async () => tokens.shift() ?? null, 1)).toBe(true);
    expect(tokens).toEqual([]);
  });

  it('sends nothing when the site has the film, and does not insist when it refuses', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    site.mockImplementation(async () => new Response(null, { status: 200 }));
    expect(await saveOnSite(run('a'), true, film(), async () => 'secret', 1)).toBe(true);
    expect(site).toHaveBeenCalledTimes(1);
    site.mockClear();
    site.mockImplementation(async (_url, init) => new Response(null, { status: init.method === 'HEAD' ? 404 : 403 }));
    expect(await saveOnSite(run('a'), true, film(), async () => 'secret', 1)).toBe(false);
    expect(site).toHaveBeenCalledTimes(2);
  });

  // 2026-12-27: a computer that was signed out made the film, said nothing, and the phone had to make it again.
  it('says whether other devices can use the film', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const told: string[] = [];
    const tell = (where: string) => { told.push(where); };
    await tellWhere(run('a'), true, film(), null, tell, 1);          // signed out, and the site has no film
    expect(told.splice(0)).toEqual(['here']);
    expect(site.mock.calls.every(([, init]) => init.method === 'HEAD')).toBe(true);
    site.mockImplementation(async (_url, init) => new Response(null, { status: init.method === 'HEAD' ? 404 : 200 }));
    await tellWhere(run('a'), true, film(), async () => 'secret', tell, 1);
    expect(told.splice(0)).toEqual(['saving', 'site']);
    site.mockImplementation(async (_url, init) => new Response(null, { status: init.method === 'HEAD' ? 404 : 403 }));
    await tellWhere(run('a'), true, film(), async () => 'secret', tell, 1);
    expect(told.splice(0)).toEqual(['saving', 'here']);
    site.mockImplementation(async () => new Response(null, { status: 200 }));
    await tellWhere(run('a'), true, film(), null, tell, 1);          // the cloud job was first
    expect(told).toEqual(['site']);
  });

  // 2026-12-27: a new look must not make every phone film its old runs again.
  it('hands out the film with the former look until the new one is there', async () => {
    site.mockImplementation(async (url: string) => (url.includes('v=6-') ? new Response('former', { headers: { 'Content-Type': 'video/mp4' } }) : new Response(null, { status: 404 })));
    expect(filmUrl(run('a'), true)).toContain('v=7-');
    expect(await storedFilm(run('a'), true, go())).toBeNull();
    expect(await (await olderFilm(run('a'), true, go()))!.text()).toBe('former');
    expect(await storedFilm(run('a'), true, go())).toBeNull();   // never mistaken for the new one
  });

  it('is made again when the run was corrected or in the other language', async () => {
    await keepFilm(run('a'), true, film());
    expect(await storedFilm(run('a', 12.5), true, go())).toBeNull();
    expect(await storedFilm(run('a'), false, go())).toBeNull();
    await keepFilm(run('a', 12.5), true, film());
    expect([...device.kept.keys()].filter(url => url.includes('/zh'))).toHaveLength(1);   // the outdated one is gone
  });

  it('keeps only the latest few on a phone', async () => {
    for (let i = 0; i < 11; i++) await keepFilm(run(`r${i}`), true, film());
    expect(device.kept.size).toBe(8);
    expect(await storedFilm(run('r10'), true, go())).not.toBeNull();
  });

  it("uses the site's film when it arrives while this phone is still working, and stops working", async () => {
    let working: AbortSignal | undefined;
    const never = (signal: AbortSignal) => { working = signal; return new Promise<File>(() => { /* a slow phone */ }); };
    let asked = 0;
    site.mockImplementation(async () => (++asked < 3 ? new Response('', { status: 404 }) : new Response('from site', { headers: { 'Content-Type': 'video/mp4' } })));
    const { film: got, madeHere } = await makeOrReceive(run('a'), true, go(), never, 5);
    expect([await got.text(), madeHere, working!.aborted, asked]).toEqual(['from site', false, true, 3]);
  });

  it('keeps its own film when it is first, and passes a failure on', async () => {
    expect((await makeOrReceive(run('a'), true, go(), async () => film(), 5)).madeHere).toBe(true);
    await expect(makeOrReceive(run('a'), true, go(), async () => { throw new Error('Too slow to film'); }, 5)).rejects.toThrow('Too slow');
  });

  it('never blocks sharing: no storage, no network or a wrong answer means the film is simply made', async () => {
    vi.stubGlobal('caches', undefined);
    site.mockRejectedValue(new Error('offline'));
    expect(await saveOnSite(run('a'), true, film(), async () => 'secret', 1)).toBe(false);
    await keepFilm(run('a'), true, film());
    expect(await storedFilm(run('a'), true, go())).toBeNull();
    site.mockResolvedValue(new Response('<html>', { headers: { 'Content-Type': 'text/html' } }));
    expect(await storedFilm(run('a'), true, go())).toBeNull();
  });
});
