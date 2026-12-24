import { describe, expect, it } from 'vitest';
import type { RouteSegment, RunRoute } from '../../src/scripts/home/runFlyover';
import { bannerAt, markText, markView, placeMarks, roadOf, routeEnds, runMarks, streetName } from '../../src/scripts/home/runMarks';

/** Invented positions going east; pace(m) is the pace in seconds a kilometre at that metre. */
const segment = (from: number, to: number, pace: (m: number) => number = () => 400, alt: (m: number) => number | null = () => null): RouteSegment => {
  const d = Array.from({ length: (to - from) / 10 + 1 }, (_, i) => from + i * 10);
  let sum = 0;
  const t = d.map((m, i) => (sum += i ? pace(m) / 100 : 0));
  return { d, t, lon: d.map(m => 20 + m / 1e5), lat: d.map(() => 10), alt: d.map(alt), hr: d.map(() => null) };
};
const run = (km: number, segments: RouteSegment[], over: Partial<RunRoute> = {}): RunRoute =>
  ({ id: 'a', day: '2026-01-02', km, seconds: km * 400, ascentM: null, segments, ...over });
const quick = (m: number) => (m > 3000 && m <= 4000 ? 300 : 400);

describe('marks of a run', () => {
  it('finds the fastest kilometre and five kilometres and where they end', () => {
    const marks = runMarks(run(8, [segment(0, 8000, quick)]), 'Running');
    const km = marks.find(mark => mark.kind === '1k')!;
    expect(km.progress).toBeCloseTo(0.5, 2);
    expect(km.facts).toEqual([{ key: '1k', value: expect.closeTo(300, 0) }]);
    expect(km.position[0]).toBeCloseTo(20.04, 3);
    expect(km.record).toBe(false);
    expect(marks.find(mark => mark.kind === '5k')!.facts[0].value).toBeCloseTo(1900, 0);
  });
  it('marks 5 and 10 km exactly where they are reached, with the time since the start', () => {
    const splits = runMarks(run(12, [segment(0, 12000)]), 'Running').filter(mark => mark.kind === 'split');
    expect(splits.map(mark => mark.km)).toEqual([5, 10]);
    expect(splits[0].progress).toBeCloseTo(5 / 12, 3);
    expect(markText(splits[0], true)).toEqual({ badge: '5K', head: '跑到 5 公里', body: ['出發後 33:20'] });
    expect(markText(splits[1], false)).toEqual({ badge: '10K', head: '10 km reached', body: ['1:06:40 after the start'] });
    const long = runMarks(run(42.2, [segment(0, 42200)]), 'Running').filter(mark => mark.kind === 'split');
    expect(long.map(mark => mark.km)).toEqual([5, 10, 15, 20, 30, 40]);
  });
  it('says when the time holds a break', () => {
    const rest = segment(0, 8000, m => (m === 3000 ? 30000 : 400));
    const [split] = runMarks(run(8, [rest], { seconds: 3200 }), 'Running').filter(mark => mark.kind === 'split');
    expect(markText(split, true).body).toEqual(['出發後 38:16（含休息）']);
    expect(markText(split, false).body).toEqual(['38:16 after the start, with breaks']);
  });
  it('counts a distance from the real start, and leaves it out inside a hidden part', () => {
    const cut = runMarks(run(12, [segment(300, 4000), segment(6000, 11700)]), 'Running').filter(mark => mark.kind === 'split');
    expect(cut.map(mark => mark.km)).toEqual([10]);
    expect(cut[0].position[0]).toBeCloseTo(20.1, 4);
  });
  it('never joins two segments into one stretch', () => {
    const marks = runMarks(run(3, [segment(0, 900, () => 200), segment(1500, 3000)]), 'Running');
    expect(marks.find(mark => mark.kind === '1k')!.facts[0].value).toBeCloseTo(400, 0);
  });
  it('gives a medal only for a record this very run holds', () => {
    const route = run(12, [segment(0, 12000, quick)]);
    const medals = (prs: any[]) => runMarks(route, 'Running', prs).filter(mark => mark.record).map(mark => mark.facts.map(fact => fact.key)).flat();
    expect(medals([{ key: 'fastest10kPace', value: 400, day: '2026-01-02' }, { key: 'longestRunKm', value: 12, day: '2026-01-02' }])).toEqual(['fastest10kPace', 'longestRunKm']);
    expect(medals([{ key: 'fastest1kS', value: 300.4, day: '2026-01-02' }])).toEqual(['1k']);
    expect(medals([{ key: 'fastest1kS', value: 300.4, day: '2026-01-01' }, { key: 'longestRunKm', value: 12, day: '2026-01-01' }])).toEqual([]);
    // Two runs on the same day: the record belongs to the other one.
    expect(medals([{ key: 'fastest10kPace', value: 370, day: '2026-01-02' }, { key: 'fastest1kS', value: 280, day: '2026-01-02' }])).toEqual([]);
  });
  it('puts the records of the whole run together at its end', () => {
    const marks = runMarks(run(12, [segment(0, 12000)]), 'Running', [{ key: 'fastest10kPace', value: 400, day: '2026-01-02' }, { key: 'longestRunKm', value: 12, day: '2026-01-02' }]);
    expect(marks.filter(mark => mark.progress === 1)).toHaveLength(1);
  });
  it('marks the top of a hilly outing, and no pace for a hike', () => {
    const hill = segment(0, 8000, () => 900, m => 500 - Math.abs(m - 2000) / 10);
    expect(runMarks(run(8, [hill], { ascentM: 400 }), 'Hiking').map(mark => mark.kind)).toEqual(['top']);
    expect(runMarks(run(8, [hill], { ascentM: 20 }), 'Hiking')).toEqual([]);
    expect(runMarks(run(8, [hill], { ascentM: 400 }), 'Hiking')[0].progress).toBeCloseTo(0.25, 2);
  });
  it('leaves a very short run alone', () => {
    expect(runMarks(run(0.6, [segment(0, 600)]), 'Running')).toEqual([]);
  });
  it('shows start and finish only where the run really started and finished', () => {
    expect(routeEnds(run(8, [segment(0, 7990)]))).toMatchObject({ start: [20, 10], finish: expect.anything() });
    expect(routeEnds(run(8, [segment(300, 7700)]))).toEqual({ start: null, finish: null });
  });
});

describe('texts', () => {
  const [mark] = runMarks(run(8, [segment(0, 8000, quick)]), 'Running');
  it('names the road in the language of the page', () => {
    const named = { ...mark, road: { zh: '新生南路', en: 'Xinsheng South Road' } };
    expect(markText(named, true)).toMatchObject({ badge: '★', head: '這次最快', body: ['1 公里 5:00 · 新生南路'] });
    expect(markText(named, false)).toMatchObject({ head: 'Fastest in this run', body: ['1 km in 5:00 · Xinsheng South Road'] });
    expect(markText({ ...mark, road: { zh: '新生南路', en: null } }, false).body).toEqual(['1 km in 5:00']);
    expect(markText(mark, true).body).toEqual(['1 公里 5:00']);
  });
  it('says personal record only for a medal', () => {
    expect(markText({ ...mark, record: true }, true)).toMatchObject({ badge: 'PR', head: '個人紀錄' });
  });
});

describe('road names', () => {
  const at = (m: number, side = 0): [number, number] => [20 + m / 1e5, 10 + side];
  it('takes the road most of the stretch runs along', () => {
    const roads = [{ zh: '甲路', en: 'A Road', points: [at(0), at(700)] }, { zh: '乙路', en: null, points: [at(700), at(1000)] }];
    const path = Array.from({ length: 101 }, (_, i) => at(i * 10));
    expect(roadOf(path, roads)).toEqual({ zh: '甲路', en: 'A Road' });
  });
  it('counts the sections and cycle paths of a street as that street', () => {
    expect(streetName({ zh: '新生南路自行車道(東側)', en: null }).zh).toBe('新生南路');
    expect(streetName({ zh: '新生南路三段', en: 'Section 3, Xinsheng South Road' })).toEqual({ zh: '新生南路', en: 'Xinsheng South Road' });
    expect(streetName({ zh: '辛亥路二段', en: 'Xinhai Road Sec. 2' }).en).toBe('Xinhai Road');
    const roads = [{ zh: '新生南路自行車道(東側)', en: null, points: [at(0), at(1000)] }, { zh: '新生南路三段', en: 'Section 3, Xinsheng South Road', points: [at(0, 0.0002), at(1000, 0.0002)] }];
    expect(roadOf([at(0), at(500)], roads)).toEqual({ zh: '新生南路', en: 'Xinsheng South Road' });
  });
  it('stays silent when no road is close', () => {
    expect(roadOf([at(0), at(500)], [{ zh: '遠路', en: null, points: [at(0, 0.01), at(500, 0.01)] }])).toBeUndefined();
  });
});

describe('when a mark is seen', () => {
  const mark = { progress: 0.5 };
  it('shows all at first, keeps those ahead faint during the flight and lights each one up as it is passed', () => {
    const complete = { size: 1, opacity: 1 };
    expect(markView(mark, 0, 0)).toEqual({ ...complete, label: 1 });
    const ahead = markView(mark, 0.49, 1);
    expect(ahead.opacity).toBeGreaterThan(0.4);
    expect(ahead.opacity).toBeLessThan(1);
    expect(markView(mark, 0, 1)).toEqual(ahead);
    expect(markView(mark, 0.505, 1).size).toBeGreaterThan(1);
    const passed = markView(mark, 0.6, 1);
    expect(passed.size).toBeCloseTo(1);
    expect(passed).toMatchObject({ opacity: 1, label: 0 });
    expect(markView(mark, 1, 0)).toEqual({ ...complete, label: 1 });
    expect(markView({ progress: 1 }, 0.99, 1).opacity).toBeLessThan(1);
  });
  it('announces the latest mark for about three seconds', () => {
    const marks = [{ progress: 0.5 }, { progress: 0.53 }, { progress: 1 }];
    expect(bannerAt(marks, 0.49)).toBeNull();
    expect(bannerAt(marks, 0.51)?.mark).toBe(marks[0]);
    // The second is passed meanwhile and waits for its turn.
    expect(bannerAt(marks, 0.56)?.mark).toBe(marks[0]);
    expect(bannerAt(marks, 0.6)?.mark).toBe(marks[1]);
    expect(bannerAt(marks, 0.7)).toBeNull();
    expect(bannerAt(marks, 1)).toBeNull();
  });
});

describe('placing the labels', () => {
  const area = { left: 0, top: 0, right: 390, bottom: 500 };
  const apart = (a: any, b: any) => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
  it('keeps them inside the picture and off each other', () => {
    const spots = [{ x: 380, y: 100 }, { x: 370, y: 110 }, { x: 60, y: 480 }].map(p => ({ ...p, width: 160, height: 40 }));
    const placed = placeMarks(spots, area, 14);
    const labels = placed.map(p => p.label!);
    expect(labels.every(Boolean)).toBe(true);
    for (const l of labels) { expect(l.x).toBeGreaterThanOrEqual(0); expect(l.x + l.width).toBeLessThanOrEqual(390); expect(l.y + l.height).toBeLessThanOrEqual(500); }
    expect(apart(labels[0], labels[1])).toBe(true);
    expect(Math.hypot(placed[0].x - placed[1].x, placed[0].y - placed[1].y)).toBeGreaterThanOrEqual(28);
  });
  it('drops a label that has no room instead of covering another', () => {
    const placed = placeMarks([1, 2, 3].map(() => ({ x: 50, y: 50, width: 90, height: 40 })), { left: 0, top: 0, right: 100, bottom: 100 }, 14);
    expect(placed.some(p => p.label === null)).toBe(true);
  });
});
