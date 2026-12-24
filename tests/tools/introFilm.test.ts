// @vitest-environment jsdom
// The introduction film has an address, a share button and a place in the promotion (owner, 2026-12-25): docs/INTRO_VIDEO.md.
import { readFileSync, statSync } from 'node:fs';
import { beforeEach, expect, it, vi } from 'vitest';
import film from '../../src/storages/introFilm.json';
import { FILM, FILM_PAGES, filmFile, filmMeta, filmShared, filmStructured } from '../../src/scripts/home/introFilm';
import { startFilmPage } from '../../src/scripts/tools/filmPage';
import { promoList } from '../../src/scripts/tools/promos';

const track = vi.hoisted(() => vi.fn());
vi.mock('../../src/scripts/analytics/readerEvents', () => ({ trackReaderEvent: track }));
const read = (path: string) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
const script = JSON.parse(read('scripts/intro-video/script.json')) as Array<{ id: string; lines: string[]; en: string[] }>;
const onDisk = (address: string) => `public${address.split('?')[0]}`;

it('lists every scene with the words and the second at which it is said', () => {
  expect(film.chapters.map(({ id, zh, en }) => ({ id, zh, en }))).toEqual(script.map(scene => ({ id: scene.id, zh: scene.lines.join(''), en: scene.en.join(' ') })));
  const cues = [...read('public/assets/media/product-intro.en.vtt').matchAll(/^(\d+):(\d+):([\d.]+) -->/gm)].map(([, h, m, s]) => Number(h) * 3600 + Number(m) * 60 + Number(s));
  let line = 0;
  for (const [index, chapter] of film.chapters.entries()) { expect(chapter.start).toBeCloseTo(cues[line], 1); line += script[index].lines.length; }
});

it('follows the rules of Threads and Instagram: no edit list, and the index in front of the pictures', () => {
  for (const shape of ['-wide.mp4', '-tall.mp4'] as const) {
    const bytes = readFileSync(onDisk(filmFile(shape)));
    const index = bytes.indexOf('moov'), pictures = bytes.indexOf('mdat');
    expect(index, shape).toBeGreaterThan(0);
    expect(index, shape).toBeLessThan(pictures);
    expect(bytes.subarray(0, pictures).includes('elst'), shape).toBe(false);
  }
});

it('keeps the English line off the Chinese one in the picture', () => {
  const cues = read('public/assets/media/product-intro.en.vtt').match(/^.* --> .*$/gm)!;
  expect(cues.length).toBe(script.flatMap(scene => scene.en).length);
  expect(cues.every(cue => cue.endsWith(' line:70%'))).toBe(true);
  for (const line of read('public/assets/media/product-intro.en.vtt').split('\n')) if (!line.includes('-->')) expect(line.length, line).toBeLessThanOrEqual(44);   // a longer one is cut off on a phone
});

it('says the same length everywhere', () => {
  expect(read('src/components/ProductIntro.astro')).toContain(`${Math.floor(FILM.seconds / 60)} 分 ${FILM.seconds % 60} 秒`);
  expect(filmStructured(false).duration).toBe(`PT${Math.floor(FILM.seconds / 60)}M${FILM.seconds % 60}S`);
});

it('tells social networks and search engines that the page is a film', () => {
  const meta = Object.fromEntries(filmMeta());
  expect(meta['og:video']).toBe(`https://tymultiverse.cc${filmFile('-tall.mp4')}`);
  expect(meta['og:video:type']).toBe('video/mp4');
  expect([meta['og:video:width'], meta['og:video:height']]).toEqual(['720', '1280']);
  const data = filmStructured(true);
  expect(data).toMatchObject({ '@type': 'VideoObject', uploadDate: expect.stringMatching(/^\d{4}-\d\d-\d\dT.*\+08:00$/), inLanguage: 'zh-Hant' });
  for (const address of [data.contentUrl, ...data.thumbnailUrl]) expect(statSync(onDisk(address.replace('https://tymultiverse.cc', ''))).size).toBeGreaterThan(0);
  const page = read('src/pages/tools/intro.astro');
  expect(page).toContain('filmMeta()'); expect(page).toContain('structured={filmStructured(en)}');
});

it('is promoted as a film: the promotion gets the tall one', () => {
  const services = promoList().services;
  expect(services.find(service => service.id === 'intro')).toMatchObject({ path: '/tools/intro', video: filmFile('-tall.mp4') });
  expect(services.filter(service => 'video' in service)).toHaveLength(1);
  expect(filmFile('-tall.mp4')).toMatch(/^\/assets\/media\/[a-z0-9-]+\.mp4\?v=\d+$/);   // what maya-sawa accepts
});

it('shares the address of the film, in the language it was read in', () => {
  expect(filmShared(false, 'https://x.cc')).toEqual({ title: FILM.title.zh, url: 'https://x.cc/tools/intro' });
  expect(filmShared(true, 'https://x.cc')).toEqual({ title: FILM.title.en, url: 'https://x.cc/tools/intro?lang=en' });
});

it('links to pages of this site only', () => {
  const ids = script.map(scene => scene.id);
  for (const [scene, path] of Object.entries(FILM_PAGES)) { expect(ids).toContain(scene); expect(path).toMatch(/^\/[a-z/.]*$/); }
});

// ---- the page ----

let video: HTMLVideoElement, captions: { language: string; mode: string };
const setup = (lang: string) => {
  document.documentElement.lang = lang;
  document.body.innerHTML = '<figure data-film><video></video><button data-film-play></button></figure><ol><li><button data-film-at="0.3"></button></li><li><button data-film-at="21.9"></button></li></ol>';
  video = document.querySelector('video')!; captions = { language: 'en', mode: 'disabled' };
  Object.defineProperty(video, 'textTracks', { value: [captions] });
  video.play = vi.fn(async () => {});
  video.scrollIntoView = vi.fn();
  startFilmPage(document);
};
beforeEach(() => { track.mockClear(); setup('zh-TW'); });
const press = (selector: string) => document.querySelector<HTMLElement>(selector)!.click();

it('plays on a press, shows that it is loading, and counts one use however often it is played', () => {
  expect(video.play).not.toHaveBeenCalled();
  press('[data-film-play]');
  expect(video.play).toHaveBeenCalledOnce();
  expect(document.querySelector<HTMLElement>('[data-film-play]')!.hidden).toBe(true);
  expect(document.querySelector('[data-film]')!.getAttribute('aria-busy')).toBe('true');
  video.dispatchEvent(new Event('playing')); video.dispatchEvent(new Event('playing'));
  expect(document.querySelector('[data-film]')!.hasAttribute('aria-busy')).toBe(false);
  expect(track.mock.calls).toEqual([['tool_use', 'intro']]);
});

it('jumps to the part that was pressed and brings the film into view', () => {
  press('[data-film-at="21.9"]');
  expect(video.currentTime).toBeCloseTo(21.6, 1);
  expect(video.play).toHaveBeenCalledOnce();
  expect(video.scrollIntoView).toHaveBeenCalled();
  press('[data-film-at="0.3"]');
  expect(video.currentTime).toBe(0);
});

it('gives the button back when the film cannot be loaded, and captions to English readers only', async () => {
  video.play = vi.fn(async () => { throw new Error('refused'); });
  press('[data-film-play]');
  await Promise.resolve(); await Promise.resolve();
  expect(document.querySelector<HTMLElement>('[data-film-play]')!.hidden).toBe(false);
  expect(document.querySelector('[data-film]')!.hasAttribute('aria-busy')).toBe(false);
  expect(captions.mode).toBe('disabled');
  setup('en');
  expect(captions.mode).toBe('showing');
});
