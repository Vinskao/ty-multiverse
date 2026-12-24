import { beforeEach, expect, it, vi } from 'vitest';
import { readRouteFile, RouteFileError } from '../../src/scripts/tools/routeFile';
import { initRunVideo, localSource, SAMPLE_ROUTE } from '../../src/scripts/tools/runVideoPage';
vi.mock('../../src/scripts/analytics/readerEvents', () => ({ trackReaderEvent: vi.fn() }));

const start = Date.parse('2026-12-20T06:00:00Z');
const point = (i: number, time = true) => `<trkpt lat="${25 + i * 0.0003}" lon="121.5"><ele>${10 + i * 3}</ele>${time ? `<time>${new Date(start + i * 10_000).toISOString()}</time>` : ''}<extensions><g:hr>${120 + i}</g:hr></extensions></trkpt>`;
const gpx = (points: string) => `\uFEFF<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1" xmlns:g="urn:g"><trk><trkseg>${points}</trkseg></trk></gpx>`;
const run = gpx(Array.from({ length: 40 }, (_, i) => point(i)).join(''));
const problem = (content: string) => { try { readRouteFile(content); return null; } catch (error) { return error instanceof RouteFileError ? error.problem : 'other'; } };

it('reads a GPX file in the browser: distance, time, climb and heart rate', () => {
  const route = readRouteFile(run);
  expect(route.km).toBeCloseTo(1.3, 1);
  expect(route.seconds).toBe(390);
  expect(route.ascentM).toBeGreaterThan(100);
  expect(route.segments[0].hr[0]).toBe(120);
  expect(route.id).toMatch(/^local-/);
});

it('reads the distance a TCX file states', () => {
  const at = (i: number) => `<Trackpoint><Time>${new Date(start + i * 10_000).toISOString()}</Time><Position><LatitudeDegrees>${25 + i * 0.0003}</LatitudeDegrees><LongitudeDegrees>121.5</LongitudeDegrees></Position><DistanceMeters>${i * 30}</DistanceMeters><HeartRateBpm><Value>130</Value></HeartRateBpm></Trackpoint>`;
  const route = readRouteFile(`<TrainingCenterDatabase><Track>${Array.from({ length: 41 }, (_, i) => at(i)).join('')}</Track></TrainingCenterDatabase>`);
  expect(route.km).toBe(1.2);
  expect(route.segments[0].hr[0]).toBe(130);
});

it('says what is wrong with a file that cannot become a video', () => {
  expect(problem('hello')).toBe('unreadable');
  expect(problem('<html/>')).toBe('unreadable');
  expect(problem(gpx(''))).toBe('no-route');
  expect(problem(gpx(Array.from({ length: 40 }, (_, i) => point(i, false)).join('')))).toBe('no-time');
  expect(problem(gpx(point(0) + point(1)))).toBe('too-short');
});

it('drops a point the watch threw far away', () => {
  const jump = `<trkpt lat="26" lon="122"><time>${new Date(start + 101_000).toISOString()}</time></trkpt>`;
  expect(readRouteFile(gpx(Array.from({ length: 40 }, (_, i) => point(i) + (i === 10 ? jump : '')).join(''))).km).toBeCloseTo(1.3, 1);
});

const form = () => {
  document.body.innerHTML = '<div><button data-run-pick></button><input type="file" data-run-file /><p data-run-note></p><div data-run-flyover></div></div>';
  return document.body.firstElementChild as HTMLElement;
};
beforeEach(() => { document.documentElement.lang = 'zh-TW'; });

it('shows the sample first and then the visitor’s own run, which never leaves the browser', async () => {
  const fetched = vi.spyOn(globalThis, 'fetch');
  const drop = vi.fn(), begin = vi.fn(() => drop), root = form();
  initRunVideo(root, begin as never);
  expect(begin).toHaveBeenCalledTimes(1);
  const cards = root.querySelector<HTMLElement>('[data-run-flyover]')!;
  // One chosen hike, not the newest run: that one may start at the founder's door.
  expect(cards.dataset).toMatchObject({ rfOnly: SAMPLE_ROUTE });
  expect(cards.dataset.rfNewest).toBeUndefined();
  const input = root.querySelector('input')!;
  Object.defineProperty(input, 'files', { value: [{ size: run.length, text: async () => run }] });
  Object.defineProperty(input, 'value', { value: '', writable: true });
  input.dispatchEvent(new Event('change'));
  await vi.waitFor(() => expect(begin).toHaveBeenCalledTimes(2));
  expect(drop).toHaveBeenCalledTimes(1);
  expect(cards.dataset.rfOnly).toBeUndefined();
  expect((begin.mock.calls as any)[1][3]).toMatchObject({ local: true, founder: false });
  expect(root.querySelector('p')!.textContent).toContain('路線好了');
  expect(fetched).not.toHaveBeenCalled();
});

it('gives the panel the same run back', async () => {
  const route = readRouteFile(run);
  const source = localSource(route);
  expect(await source.route(route.id)).toBe(route);
  expect(source.runs[0]).toMatchObject({ id: route.id, km: route.km });
});
