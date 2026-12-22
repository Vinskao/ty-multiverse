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

type Seen = { target: Element; isIntersecting: boolean };

const setup = (routes: RunRoute[], over: Partial<FlyoverDeps> = {}) => {
  document.body.innerHTML = '<section data-run-flyover><p data-rf-status></p><div data-rf-cards></div></section>';
  const maps: { show: any; overview: any; destroy: any }[] = [];
  let lang: 'zh' | 'en' = 'zh';
  let changed = () => {};
  const fetcher = vi.fn(async (url: string) => {
    const id = url.split('/routes/')[1];
    return { ok: true, json: async () => ({ data: id ? routes.find(r => r.id === id) : routes.map(({ segments, ...rest }) => rest) }) };
  });
  const makeMap = vi.fn(async () => {
    const map = { show: vi.fn(), overview: vi.fn(), destroy: vi.fn() };
    maps.push(map); return map;
  });
  initRunFlyover(document, 'https://x/tymb', { fetch: fetcher as any, lang: () => lang, onLang: callback => { changed = callback; }, map: makeMap, calm: () => true, ...over });
  /** The runs after the newest are folded away; opening the group is what loads them. */
  const openOlder = async () => {
    await vi.waitFor(() => expect(document.querySelector('details.rf-older')).not.toBeNull());
    const group = document.querySelector('details.rf-older') as HTMLDetailsElement;
    group.open = true;
    group.dispatchEvent(new Event('toggle'));
  };
  return { maps, makeMap, fetcher, openOlder, english: () => { lang = 'en'; changed(); } };
};

describe('running cards', () => {
  afterEach(() => { document.dispatchEvent(new Event('astro:before-swap')); document.body.innerHTML = ''; vi.restoreAllMocks(); });
  const two = [run('new', '2026-12-22'), run('old', '2026-12-14')];
  it('shows every run in order with its own summary and changes language', async () => {
    const page = setup(two);
    await page.openOlder();
    await vi.waitFor(() => expect(page.maps).toHaveLength(2));
    expect([...document.querySelectorAll('.rf-card h4')].map(x => x.textContent)).toEqual(['2026-12-22', '2026-12-14']);
    expect(document.body.textContent).toContain('平均配速5:00');
    expect(document.body.textContent).toContain('爬升42');
    page.english();
    expect(document.body.textContent).toContain('Average pace');
  });
  it('loads each run independently without selection controls', async () => {
    const page = setup(two);
    await page.openOlder();
    await vi.waitFor(() => expect(page.maps).toHaveLength(2));
    expect(page.fetcher.mock.calls.map(call => call[0])).toEqual(expect.arrayContaining(['https://x/tymb/health-data/routes/new', 'https://x/tymb/health-data/routes/old']));
    expect(document.querySelector('select')).toBeNull();
  });
  it('frees maps when navigating away', async () => {
    const page = setup(two);
    await page.openOlder();
    await vi.waitFor(() => expect(page.maps).toHaveLength(2));
    document.dispatchEvent(new Event('astro:before-swap'));
    expect(page.maps.every(map => map.destroy.mock.calls.length === 1)).toBe(true);
  });
  it('shows the complete route and summary without a seek control', async () => {
    const page = setup(two);
    await page.openOlder();
    await vi.waitFor(() => expect(page.maps).toHaveLength(2));
    expect(page.maps[0].show.mock.calls[0][0].distanceM).toBe(1300);
    expect(page.maps[0].overview).toHaveBeenCalled();
    expect(document.querySelector('input[type=range]')).toBeNull();
  });
  it('has no playback or speed controls regardless of motion preference', async () => {
    const page = setup(two, { calm: () => false });
    await page.openOlder();
    await vi.waitFor(() => expect(page.maps).toHaveLength(2));
    expect(document.querySelector('[data-rf-play], [data-rf-speed]')).toBeNull();
  });
  it('draws the route flat when the map is unavailable', async () => {
    const page = setup(two, { map: async () => { throw new Error('no WebGL'); } });
    await page.openOlder();
    await vi.waitFor(() => expect(document.querySelectorAll('.rf-flat')).toHaveLength(2));
    expect(document.body.textContent).toContain('簡化路線');
  });
  it('says so when there is no route or the server fails', async () => {
    setup([]);
    await vi.waitFor(() => expect(document.body.textContent).toContain('還沒有路線紀錄'));
    document.dispatchEvent(new Event('astro:before-swap'));
    setup(two, { fetch: vi.fn(async () => ({ ok: false, status: 503 })) as any });
    await vi.waitFor(() => expect(document.body.textContent).toContain('暫時無法載入'));
  });
  it('shares one run with the system sheet when there is one', async () => {
    const share = vi.fn(async () => {});
    vi.stubGlobal('navigator', { share });
    setup(two);
    await vi.waitFor(() => expect(document.querySelectorAll('.rf-share')).toHaveLength(2));
    (document.querySelectorAll('.rf-share')[1] as HTMLButtonElement).click();
    await vi.waitFor(() => expect(share).toHaveBeenCalled());
    expect((share.mock.calls[0] as any)[0].url).toMatch(/#run-old$/);
    expect(document.querySelector('.rf-share-menu:not([hidden])')).toBeNull();
    vi.unstubAllGlobals();
  });
  it('offers social links and copying when there is no system sheet', async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    setup(two);
    await vi.waitFor(() => expect(document.querySelectorAll('.rf-share')).toHaveLength(2));
    const button = document.querySelector('.rf-share') as HTMLButtonElement;
    button.click();
    const links = [...document.querySelectorAll<HTMLAnchorElement>('.rf-share-menu a')];
    expect(links.map(a => a.textContent)).toEqual(['Facebook', 'Threads', 'LINE', 'X']);
    expect(links.every(a => a.rel.includes('noopener') && decodeURIComponent(a.href).includes('#run-new'))).toBe(true);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    (document.querySelector('.rf-share-copy') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(button.textContent).toBe('已複製連結'));
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/#run-new$/));
    vi.unstubAllGlobals();
  });
  it('closes the share menu on Escape and on a click elsewhere', async () => {
    vi.stubGlobal('navigator', {});
    setup(two);
    await vi.waitFor(() => expect(document.querySelectorAll('.rf-share')).toHaveLength(2));
    const menu = document.querySelector('.rf-share-menu') as HTMLElement;
    (document.querySelector('.rf-share') as HTMLButtonElement).click();
    expect(menu.hidden).toBe(false);
    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(menu.hidden).toBe(true);
    (document.querySelector('.rf-share') as HTMLButtonElement).click();
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(menu.hidden).toBe(true);
    vi.unstubAllGlobals();
  });
  it('shows the finished route first, then flies it once by itself unless less motion is asked for', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const page = setup(two, { calm: () => false });
      await page.openOlder();
    await vi.waitFor(() => expect(page.maps).toHaveLength(2));
      const replay = document.querySelector('.rf-replay') as HTMLButtonElement;
      expect(replay.hidden).toBe(false);
      expect(page.maps[0].overview).toHaveBeenCalledWith(false);
      vi.advanceTimersByTime(2000);
      expect(replay.hidden).toBe(true);
      expect(document.querySelector('.rf-stats')!.textContent).toContain('配速');
      expect(document.querySelector('.rf-stats')!.textContent).not.toContain('平均');
    } finally { vi.useRealTimers(); }
  });
  it('stays still with less motion, and the replay button starts the flight', async () => {
    const page = setup(two);
    await page.openOlder();
    await vi.waitFor(() => expect(page.maps).toHaveLength(2));
    const replay = document.querySelector('.rf-replay') as HTMLButtonElement;
    expect(replay.hidden).toBe(false);
    expect(document.querySelector('.rf-stats')!.textContent).toContain('平均配速');
    replay.click();
    expect(replay.hidden).toBe(true);
    expect(page.maps[0].show.mock.calls.at(-1)![0].distanceM).toBe(300);
  });
  it('loads only the newest run; the rest wait in a folded group until it is opened', async () => {
    const page = setup(two);
    await vi.waitFor(() => expect(page.maps).toHaveLength(1));
    const group = document.querySelector('details.rf-older') as HTMLDetailsElement;
    expect(group.open).toBe(false);
    expect(group.querySelector('summary')!.textContent).toBe('更早的紀錄（1 筆）');
    expect(group.querySelectorAll('[data-rf-card]')).toHaveLength(1);
    await new Promise(r => setTimeout(r, 100));
    expect(page.maps).toHaveLength(1);
    expect(page.fetcher.mock.calls.filter(c => String(c[0]).includes('/routes/'))).toHaveLength(1);
    await page.openOlder();
    await vi.waitFor(() => expect(page.maps).toHaveLength(2));
    page.english();
    expect(group.querySelector('summary')!.textContent).toBe('Earlier runs (1)');
  });
  it('has no folded group when there is only one run', async () => {
    const page = setup([two[0]]);
    await vi.waitFor(() => expect(page.maps).toHaveLength(1));
    expect(document.querySelector('details.rf-older')).toBeNull();
  });
});
