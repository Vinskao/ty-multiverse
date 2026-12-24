import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildPeopleMedia, createMediaCache } from '../../src/services/server/peopleMedia';
import { mediaUrls, showThumb } from '../../src/scripts/palais/media';
import { mountOnPage } from '../../src/scripts/palais/mount';

const files = (existing: Record<string, number>) => vi.fn(async (file: string) => (file in existing ? existing[file] : null));

describe('character media list', () => {
  it('finds pictures, variants and videos whose numbering starts at 2 or has a hole', async () => {
    const head = files({ 'Miku.png': 10, 'MikuRuined.png': 11, 'Miku.mp4': 1, 'Miku2.mp4': 1, 'Miku5.mp4': 1, 'Ann.png': 5 });
    const media = await buildPeopleMedia(['Miku', 'Ann', '劉宇軒'], head, 99);
    expect(media).toEqual({ images: { Miku: 10, MikuRuined: 11, Ann: 5 }, videos: { Miku: ['Miku', 'Miku2', 'Miku5'] }, builtAt: 99 });
  });

  it('asks little about somebody without files, and never for the variants of a missing picture', async () => {
    const head = files({});
    await buildPeopleMedia(['Nobody'], head);
    expect(head.mock.calls.map(([file]) => file)).toEqual(['Nobody.png', 'Nobody.mp4', 'Nobody1.mp4', 'Nobody2.mp4', 'Nobody3.mp4']);
  });

  it('an unreachable host is an error, not an empty list', async () => {
    await expect(buildPeopleMedia(['Miku'], async () => { throw new Error('down'); })).rejects.toThrow('down');
  });

  it('builds once for simultaneous visitors, serves the old list while renewing and survives a failed renewal', async () => {
    let version = 0;
    const build = vi.fn(async () => { version++; if (version === 2) throw new Error('down'); return { images: { v: version }, videos: {}, builtAt: 1000 * version }; });
    const get = createMediaCache(build, 100, 50);
    const [first, same] = await Promise.all([get(false, 1000), get(false, 1000)]);
    expect(first).toBe(same);
    expect(build).toHaveBeenCalledTimes(1);
    expect(await get(true, 1010)).toBe(first);            // refreshed a moment ago
    expect(build).toHaveBeenCalledTimes(1);
    expect(await get(true, 1200)).toBe(first);            // the second build fails
    expect((await get(true, 1200)).images.v).toBe(3);
  });
});

describe('media addresses', () => {
  const urls = mediaUrls('https://x.test/people/', { images: { 'R4-O4': 7, 'R4-O4Fighting': 8, 天: 0 }, videos: {}, builtAt: 0 });
  it('uses the small picture with its version', () => {
    expect(urls.thumb('R4-O4')).toBe('https://x.test/people/thumbs/R4-O4.webp?v=7');
    expect(urls.original('天')).toBe('https://x.test/people/%E5%A4%A9.png');
    expect(urls.variants('R4-O4')).toEqual(['R4-O4', 'R4-O4Fighting']);
    expect(urls.has('Nobody')).toBe(false);
  });
  it('falls back to the original once', () => {
    const img = document.createElement('img');
    showThumb(img, urls, 'R4-O4');
    img.onerror!(new Event('error'));
    expect(img.src).toBe('https://x.test/people/R4-O4.png?v=7');
    expect(img.onerror).toBeNull();
  });
});

describe('mountOnPage', () => {
  beforeEach(() => { document.body.innerHTML = ''; });
  it('starts on every visit, once per visit, and stops when leaving', () => {
    const signals: AbortSignal[] = [];
    mountOnPage('#mod', (_root, signal) => signals.push(signal));
    expect(signals).toHaveLength(0);                       // another page
    document.body.innerHTML = '<div id="mod"></div>';      // arrived by clicking a link
    document.dispatchEvent(new Event('astro:page-load'));
    document.dispatchEvent(new Event('astro:page-load'));
    expect(signals).toHaveLength(1);
    document.dispatchEvent(new Event('astro:before-swap'));
    expect(signals[0].aborted).toBe(true);
    document.body.innerHTML = '<div id="mod"></div>';
    document.dispatchEvent(new Event('astro:page-load'));
    expect(signals).toHaveLength(2);
    expect(signals[1].aborted).toBe(false);
  });
});
