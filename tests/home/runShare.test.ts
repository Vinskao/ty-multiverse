import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { afterEach, expect, it, vi } from 'vitest';
import { FLIGHT_S, REPLAY_S, flightAt, handOver, pictureView, runPath, storyPhoto, storyState, tooSlow } from '../../src/scripts/home/runShare';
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

it('counts the time of the hidden first 300 m, so a run never starts at 46 seconds a kilometre', () => {
  const t = Array.from({ length: 151 }, (_, k) => k * 10);
  const none = t.map(() => null);
  const trimmed: any = { ...route, seconds: 2100, km: 6, segments: [{ t, d: t.map(x => 300 + x * 5.4 / 1.5), lat: t.map(x => 25 + x / 1e5), lon: t.map(() => 121), alt: none, hr: none }] };
  for (const p of [0, 0.01, 0.1, 0.5, 0.99, 1]) {
    const pace = storyState(trimmed, p).pace!;
    expect(pace).toBeGreaterThan(330); expect(pace).toBeLessThan(370);
  }
});

it('shows the average pace so far, so waiting at a light never reads as 84 minutes a kilometre', () => {
  // a point every 10 seconds, standing still from 300 s to 420 s
  const t = Array.from({ length: 71 }, (_, k) => k * 10);
  const d = t.map(x => (x <= 300 ? x * 10 / 3 : x <= 420 ? 1000 : 1000 + (x - 420) * 1000 / 280));
  const none = t.map(() => null);
  const stop: any = { ...route, seconds: 700, km: 2, segments: [{ t, d, lat: t.map(x => 25 + x / 1e5), lon: t.map(() => 121), alt: none, hr: none }] };
  for (const p of [0.2, 0.5, 0.501, 0.6, 1]) {
    const pace = storyState(stop, p).pace!;
    expect(pace).toBeGreaterThan(200); expect(pace).toBeLessThan(500);
  }
  expect(storyState(stop, 0).pace).toBeNull();
  expect(storyState(stop, 1).pace).toBe(350);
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

// 2026-12-23: the shared video is the 3D flight itself, not a flat line on a picture.
it('films the whole route, the flight along it, and the whole route again', () => {
  expect(flightAt(0)).toEqual({ time: 0, near: 0 });
  expect(flightAt(FLIGHT_S / 2).near).toBe(1);
  expect(flightAt(FLIGHT_S / 2).time).toBeGreaterThan(0.4);
  expect(flightAt(FLIGHT_S)).toEqual({ time: 1, near: 0 });
  let before = { time: 0, near: 0 };
  for (let s = 0; s <= FLIGHT_S; s += 1 / 30) {
    const now = flightAt(s);
    expect(now.time).toBeGreaterThanOrEqual(before.time);
    expect(Math.abs(now.near - before.near)).toBeLessThan(0.06);   // the camera never jumps
    if (now.time > 0 && now.time < 1) expect(now.near).toBe(1);   // the numbers only run while the camera follows
    before = now;
  }
});

// 2026-12-24: the film rushed along the route in 14 seconds while the page took 45.
it('follows the route exactly as slowly as the page does', () => {
  const moving = Array.from({ length: Math.round(FLIGHT_S * 30) }, (_, i) => flightAt(i / 30).time).filter(p => p > 0 && p < 1).length / 30;
  expect(moving).toBeCloseTo(REPLAY_S, 0);
  expect(readFileSync('src/scripts/home/runFlyoverPanel.ts', 'utf8')).toMatch(/\/ \(REPLAY_S \* 1000\)/);
  expect(FLIGHT_S).toBeLessThan(60);   // one Instagram story
});

it('makes the 3D video by default and keeps the picture as a choice for every visitor', () => {
  const panel = readFileSync('src/scripts/home/runFlyoverPanel.ts', 'utf8');
  expect(panel).toMatch(/let look: 'map' \| 'photo' = 'map'/);
  expect(panel).toContain("import('./runFilm')");
  expect(readFileSync('src/scripts/home/runFilm.ts', 'utf8')).toContain('影像：內政部國土測繪中心');
});

it('hands the finished video over: the phone sheet, or a download plus the upload page of that network', () => {
  const phone = { canShareFile: true, touch: true };
  const desk = { canShareFile: true, touch: false };
  expect(handOver('facebook', phone)).toEqual({ way: 'sheet' });
  expect(handOver('facebook', desk)).toEqual({ way: 'download', open: 'https://www.facebook.com/reels/create' });
  expect(handOver('instagram', desk)).toMatchObject({ way: 'download', open: expect.stringContaining('instagram.com') });
  // 2026-12-27: a story can only be posted from the phone app, so a computer hands over with a QR code.
  expect(handOver('instagram', { ...desk, onSite: true }).way).toBe('phone');
  expect(handOver('instagram', { ...phone, onSite: true }).way).toBe('sheet');
  expect(handOver('instagram', { canShareFile: false, touch: true, onSite: true }).way).toBe('download');
  expect(handOver('facebook', { ...desk, onSite: true }).way).toBe('download');
  expect(handOver('line', desk)).toEqual({ way: 'download', open: undefined });
  expect(handOver('x', { canShareFile: false, touch: true }).way).toBe('download');
});

// 2026-12-23: on 5G the first frames wait for most of the map, and a phone was given up on after 15 seconds.
describe('when a film takes too long', () => {
  const paced = (...steps: [number, number][]) => steps.reduce((all, [count, ms]) => { for (let i = 0; i < count; i++) all.push(all.at(-1)! + ms); return all; }, [0]);
  it('does not judge a slow start', () => {
    expect(tooSlow(paced([20, 2000]), 600, 300000)).toBe(false);              // 40 s for the first 20 frames
    expect(tooSlow(paced([30, 2000], [40, 100]), 600, 300000)).toBe(false);   // then it runs quickly
  });
  it('stops when the pace stays hopeless or the time is used up', () => {
    expect(tooSlow(paced([40, 1700]), 600, 300000)).toBe(true);
    expect(tooSlow(paced([590, 600]), 600, 300000)).toBe(true);
  });
  // 2026-12-27: coming down to the streets is the heaviest part. The cloud gave up on 11 of 12 films there; the one it kept took 58 minutes.
  it('lets the cloud job use all of its time, whatever the first frames cost', () => {
    expect(tooSlow(paced([60, 8000]), 1600, 150 * 60000)).toBe(false);
    expect(tooSlow(paced([60, 8000], [1200, 7500]), 1600, 150 * 60000)).toBe(true);
  });
});
