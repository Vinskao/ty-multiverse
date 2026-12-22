import { afterEach, describe, expect, it, vi } from 'vitest';
import { bearingBetween, flatProjection, insideTaiwan, momentAt, routeLines, turnTowards, validRoute, type RouteSegment, type RunRoute } from '../../src/scripts/home/runFlyover';
import { initRunFlyover, type FlyoverDeps } from '../../src/scripts/home/runFlyoverPanel';

/** Invented positions: 10 m steps going east at 5:00 /km. */
const segment = (from: number, to: number): RouteSegment => {
  const d = Array.from({ length: (to - from) / 10 + 1 }, (_, i) => from + i * 10);
  return { d, t: d.map(m => m * 0.3), lon: d.map(m => 20 + m / 1e5), lat: d.map(() => 10), alt: d.map(m => m / 100), hr: d.map(() => 140) };
};
const run = (id: string, day: string): RunRoute => ({ id, day, km: 5, seconds: 1500, ascentM: 42, segments: [segment(300, 1300)] });

describe('route calculations', () => {
  it('interpolates position, distance, pace and height along the shown route', () => {
    const now = momentAt([segment(300, 1300)], 0.5);
    expect(now.distanceM).toBeCloseTo(800);
    expect(now.position[0]).toBeCloseTo(20.008);
    expect(now.paceS).toBeCloseTo(300);
    expect(now.altitudeM).toBeCloseTo(8);
    expect(now.bearing).toBeCloseTo(90, 1);
  });
  it('jumps over a hidden part and never draws a line through it', () => {
    const parts = [segment(300, 1300), segment(2300, 3300)];
    expect(momentAt(parts, 0.75)).toMatchObject({ segment: 1, distanceM: 2800 });
    expect(momentAt(parts, 1).distanceM).toBe(3300);
    expect(routeLines(parts)).toHaveLength(2);
    expect(routeLines(parts, momentAt(parts, 0.25))).toHaveLength(1);
  });
  it('has a pace at the very start and clamps out-of-range progress', () => {
    expect(momentAt([segment(300, 1300)], -1).paceS).toBeCloseTo(300);
    expect(momentAt([segment(300, 1300)], 9).distanceM).toBe(1300);
  });
  it('turns the short way round north', () => {
    expect(turnTowards(350, 20, 0.5)).toBeCloseTo(5);
    expect(turnTowards(10, 340, 0.5)).toBeCloseTo(355);
    expect(bearingBetween([0, 0], [0, 1])).toBeCloseTo(0);
  });
  it('uses the Taiwan photos only inside Taiwan', () => {
    const at = (lon: number, lat: number) => [{ ...segment(0, 10), lon: [lon, lon], lat: [lat, lat] }];
    expect(insideTaiwan(at(121, 24))).toBe(true);
    expect(insideTaiwan(at(139.7, 35.6))).toBe(false);
  });
  it('keeps the flat drawing inside its box and refuses unreadable answers', () => {
    const [x, y] = flatProjection([segment(0, 1000)], 400, 30)([20.01, 10]);
    expect(x).toBeCloseTo(370);
    expect(y).toBeCloseTo(200);
    expect(validRoute(run('a', '2026-01-01'))).toBe(true);
    for (const bad of [null, {}, { segments: [] }, { segments: [{ ...segment(0, 100), lat: [1] }] }]) expect(validRoute(bad)).toBe(false);
  });
});

const setup = (routes: RunRoute[], over: Partial<FlyoverDeps> = {}) => {
  document.body.innerHTML = `<details data-run-flyover><p data-rf-status></p><div data-rf-controls hidden><span data-rf-pick-label></span><select data-rf-pick></select>
    <button data-rf-play></button><button data-rf-speed></button><input type="range" max="1000" data-rf-seek></div>
    <div data-rf-stage hidden><div data-rf-map></div><dl data-rf-stats></dl></div></details>`;
  const map = { show: vi.fn(), overview: vi.fn(), destroy: vi.fn() };
  let lang: 'zh' | 'en' = 'zh';
  let changed = () => {};
  const fetcher = vi.fn(async (url: string, _init?: unknown) => {
    const id = url.split('/routes/')[1];
    return { ok: true, json: async () => ({ data: id ? routes.find(r => r.id === id) : routes.map(({ segments, ...rest }) => rest) }) };
  });
  const makeMap = vi.fn(async () => map);
  initRunFlyover(document, 'https://x/tymb', { fetch: fetcher as any, lang: () => lang, onLang: callback => { changed = callback; }, map: makeMap, calm: () => true, ...over });
  const get = <T extends HTMLElement>(name: string) => document.querySelector<T>(`[data-rf-${name}]`)!;
  return { map, makeMap, fetcher, get, box: document.querySelector('details')!, english: () => { lang = 'en'; changed(); } };
};
const opened = async (routes: RunRoute[], over?: Partial<FlyoverDeps>) => {
  const page = setup(routes, over);
  page.box.open = true;
  await vi.waitFor(() => expect(page.map.show).toHaveBeenCalled());
  return page;
};

describe('route replay panel', () => {
  afterEach(() => { document.body.innerHTML = ''; vi.restoreAllMocks(); });
  const two = [run('new', '2026-12-22'), run('old', '2026-12-14')];

  it('requests nothing while collapsed, then opens the newest run', async () => {
    const page = setup(two);
    expect(page.fetcher).not.toHaveBeenCalled();
    page.box.open = true;
    await vi.waitFor(() => expect(page.map.show).toHaveBeenCalled());
    expect(page.fetcher.mock.calls.map(call => call[0])).toEqual(['https://x/tymb/health-data/routes', 'https://x/tymb/health-data/routes/new']);
    expect(page.get('stats').textContent).toContain('平均配速5:00');
    expect(page.get('stats').textContent).toContain('爬升42');
    page.english();
    expect(page.get('stats').textContent).toContain('Average pace');
    expect(page.get('play').textContent).toBe('Play');
  });
  it('lets any run be chosen and frees the previous map', async () => {
    const page = await opened(two);
    const pick = page.get<HTMLSelectElement>('pick');
    expect([...pick.options].map(o => o.value)).toEqual(['new', 'old']);
    pick.value = 'old';
    pick.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(page.makeMap).toHaveBeenCalledTimes(2));
    expect(page.fetcher).toHaveBeenLastCalledWith('https://x/tymb/health-data/routes/old', expect.anything());
    expect(page.map.destroy).toHaveBeenCalledTimes(1);
    expect(pick.value).toBe('old');
  });
  it('frees the map when collapsed', async () => {
    const page = await opened(two);
    page.box.open = false;
    await vi.waitFor(() => expect(page.map.destroy).toHaveBeenCalledTimes(1));
    expect(page.get('stage').hidden).toBe(true);
  });
  it('seeks to the numbers of that moment', async () => {
    const page = await opened(two);
    const seek = page.get<HTMLInputElement>('seek');
    seek.value = '500';
    seek.dispatchEvent(new Event('input'));
    expect(page.get('stats').textContent).toBe('配速5:00/公里海拔8公尺距離0.8公里');
  });
  it('plays by itself unless less motion is asked for, and can be paused', async () => {
    const page = await opened(two, { calm: () => false });
    expect(page.get('play').textContent).toBe('暫停');
    page.get('play').click();
    expect(page.get('play').textContent).toBe('播放');
    expect((await opened(two)).get('play').textContent).toBe('播放');
  });
  it('draws the route flat when the 3D map is unavailable', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const page = setup(two, { map: async () => { throw new Error('no WebGL'); } });
    page.box.open = true;
    await vi.waitFor(() => expect(page.get('status').textContent).toContain('平面路線'));
    expect(page.get('map').querySelector('svg')).not.toBeNull();
  });
  it('says so when there is no route or the server fails', async () => {
    const empty = setup([]);
    empty.box.open = true;
    await vi.waitFor(() => expect(empty.get('status').textContent).toBe('還沒有可以回放的路線。'));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const down = setup(two, { fetch: vi.fn(async () => ({ ok: false, status: 503 })) as any });
    down.box.open = true;
    await vi.waitFor(() => expect(down.get('status').textContent).toContain('無法載入'));
  });
});
