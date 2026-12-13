import { describe, expect, it } from 'vitest';
import { bottomSignal, bottomSignalView } from '../../src/scripts/market/bottomSignal';

type Rows = [string, number][];
const series = (code: string, rows: Rows) => ({ code, history: rows.map(([period, value]) => ({ period, value: String(value) })) });
const pmi = (before: number, now: number) => series('TW_PMI', [['2026-10', before], ['2026-11', now]]);
// Real readings of December 2026.
const fed = series('DFEDTARU', [['2026-06-01', 3.75], ['2026-09-16', 3.75], ['2026-09-17', 4], ['2026-12-10', 4.25], ['2026-12-12', 4.25]]);
const paused = series('DFEDTARU', [['2018-09-27', 2.25], ['2018-12-20', 2.5], ['2019-04-15', 2.5]]);
const scenarioSeries = [
    series('CUUR0000SA0', [['2025-11', 324.122], ['2026-11', 336.04]]),
    series('LNS14000000', [['2026-05', 4.3], ['2026-11', 4.0]]),
    series('T10Y2Y', [['2026-12-11', 0.14]]),
    series('BAA10Y', [['2026-12-10', 1.56]]),
    series('US_VIX', [['2026-12-11', 23.25]]),
];
const signal = (...indicators: ReturnType<typeof series>[]) => bottomSignal({ indicators })!;

describe('bear-market bottom signal', () => {
    it('fires when the Fed has not hiked for 100 days and Taiwan PMI rises', () => {
        const s = signal(pmi(47, 48), paused);
        expect([s.pmi.met, s.fed.met, s.level, s.fed.lastHike]).toEqual([true, true, 'strong', '2018-12-20']);
    });
    it('is not met three days after a hike while PMI falls', () => {
        const s = signal(pmi(62.5, 58.6), fed);
        expect([s.pmi.met, s.fed.met, s.level, s.fed.daysSince]).toEqual([false, false, 'none', 2]);
    });
    it('is partial when only PMI rises', () => {
        expect(signal(pmi(47, 48), fed).level).toBe('partial');
    });
    it('returns nothing when a required series is missing', () => {
        expect(bottomSignal({ indicators: [fed] })).toBeNull();
    });
});

describe('Fed long-bond buying row', () => {
    const weekly = (code: string, first: number, last: number) =>
        series(code, Array.from({ length: 14 }, (_, i) => [`2026-${String(i + 1).padStart(2, '0')}`, i === 13 ? last : first]));
    const run = (notes: [number, number], mbs: [number, number]) =>
        signal(pmi(62.5, 58.6), fed, weekly('WSHONBNL', ...notes), weekly('WSHOMCB', ...mbs));

    it('is not crisis easing on the December 2026 readings', () => {
        const s = run([3620.8, 3618.8], [1913.6, 1869.6]);
        expect([Math.round(s.buying!.change), s.buying!.met, s.level]).toEqual([-46, false, 'none']);
    });
    it('flags 100bn of long-bond buying in 13 weeks without changing the verdict', () => {
        const s = run([3600, 3690], [1900, 1915]);
        expect([s.buying!.met, s.level]).toEqual([true, 'none']);
        expect(bottomSignalView(s, 'zh').rows[2].sideLabel).toBe('危機級寬鬆');
    });
    it('is omitted until the backend sends both series', () => {
        const s = signal(pmi(62.5, 58.6), fed);
        expect([s.buying, bottomSignalView(s, 'en').rows.length]).toEqual([null, 2]);
    });
});

describe('bear scenario comparison', () => {
    it('places December 2026 nearest to 2018, then 2022, then 2008', () => {
        const s = signal(pmi(62.5, 58.6), fed, ...scenarioSeries).scenarios!;
        expect(s.current.map((v) => Number(v.toFixed(2)))).toEqual([0.5, 3.68, -0.3, 0.14, 1.56, 23.25]);
        expect(s.ranking.map((r) => r.year)).toEqual(['2018', '2022', '2008']);
    });
    it('is left out when a factor is missing', () => {
        expect(signal(pmi(1, 2), fed).scenarios).toBeNull();
    });
    it('words both parts in both languages', () => {
        const s = signal(pmi(62.5, 58.6), fed, ...scenarioSeries);
        expect(bottomSignalView(s, 'zh').badge).toBe('尚未出現');
        expect(bottomSignalView(s, 'en').scenarios!.headline).toContain('2018');
        expect(bottomSignalView(s, 'zh').scenarios!.rows).toHaveLength(6);
    });
});
