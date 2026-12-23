import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { afterEach, expect, it, vi } from 'vitest';
import { pictureView, runPath, storyPhoto, storyState } from '../../src/scripts/home/runShare';
import { findRun, runImage, runImageSvg } from '../../src/services/server/runImage';

const id = '46fe8ae8-0177-45f4-b31a-6b516857b0a2';
const route: any = { id, day: '2026-12-22', km: 6.359, seconds: 2320, ascentM: null,
  segments: [{ t: [0, 1000, 2320], d: [0, 3000, 6359], lat: [25.03, 25.04, 25.05], lon: [121.54, 121.56, 121.55], alt: [null, null, null], hr: [null, null, null] }] };
afterEach(() => vi.unstubAllGlobals());

it('fits the route in its box, keeps north up, and covers the picture with tiles', () => {
  const box = { x: 100, y: 700, width: 800, height: 800 };
  const { project, tiles } = pictureView(route, 1080, 1920, box);
  for (const p of [[121.54, 25.03], [121.56, 25.04], [121.55, 25.05]] as [number, number][]) {
    const [x, y] = project(p);
    expect(x).toBeGreaterThanOrEqual(box.x - 1); expect(x).toBeLessThanOrEqual(box.x + box.width + 1);
    expect(y).toBeGreaterThanOrEqual(box.y - 1); expect(y).toBeLessThanOrEqual(box.y + box.height + 1);
  }
  expect(project([121.55, 25.05])[1]).toBeLessThan(project([121.55, 25.03])[1]);
  expect(Math.min(...tiles.map(t => t.at[0]))).toBeLessThanOrEqual(0);
  expect(Math.max(...tiles.map(t => t.at[1] + t.size))).toBeGreaterThanOrEqual(1920);
  expect(tiles.length).toBeLessThan(80);
});

it('counts up to the official distance and time', () => {
  expect(storyState(route, 0)).toMatchObject({ km: 0, seconds: 0 });
  expect(storyState(route, 1)).toMatchObject({ km: 6.359, seconds: 2320 });
  expect(storyState(route, 0.5).km).toBeCloseTo(3.18, 1);
});

it('draws a preview picture with the numbers of that run', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404 })));
  expect(runImageSvg(route, false)).toContain('#fc5200');
  const meta = await sharp(await runImage(route)).metadata();
  expect([meta.format, meta.width, meta.height]).toEqual(['png', 1200, 630]);
});

it('uses the founder picture until a running photo is uploaded', async () => {
  expect(storyPhoto(false, 0)).toBe('/assets/run-photo-story.jpg');
  expect(storyPhoto(true, 7)).toBe('/maya-sawa/site-photo/run?v=7');
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404 })));
  const { data, info } = await sharp(await runImage(route)).raw().toBuffer({ resolveWithObject: true });
  const at = (x: number, y: number) => [...data.subarray((y * info.width + x) * info.channels, (y * info.width + x) * info.channels + 3)];
  // the sky behind the founder, on the side the numbers do not use
  expect(Math.max(...[at(830, 100), at(1100, 100), at(1150, 200)].map(p => p[2]))).toBeGreaterThan(90);
});

it('only accepts ids of public runs', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ data: [route] }) })));
  expect((await findRun(id))?.day).toBe('2026-12-22');
  expect(await findRun('00000000-0000-0000-0000-000000000000')).toBeNull();
  expect(await findRun('../secret')).toBeNull();
});

it('gives a shared run its own address, title and picture', () => {
  expect(runPath(id)).toBe(`/run/${id}`);
  const page = readFileSync('src/pages/run/[id].astro', 'utf8');
  expect(page).toContain('/api/run-image/${id}.png');
  expect(readFileSync('src/components/MainHead.astro', 'utf8')).toContain('og:image" content={socialImage}');
});
