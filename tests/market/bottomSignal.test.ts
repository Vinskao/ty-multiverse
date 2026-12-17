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

// USD/TWD daily closes: `then` twenty trading days ago, `now` today. A lower number is a stronger Taiwan dollar.
const twd = (then: number, now: number) => series('CBC_USD_TWD',
    Array.from({ length: 21 }, (_, i) => [`2026-11-${String(i + 1).padStart(2, '0')}`, i === 20 ? now : then]));

describe('bear-market bottom signal', () => {
    it('fires when the Fed has not hiked for 100 days, Taiwan PMI rises and the Taiwan dollar strengthens', () => {
        const s = signal(pmi(47, 48), paused, twd(32.9, 32.1));
        expect([s.pmi.met, s.fed.met, s.fx!.met, s.level, s.fed.lastHike]).toEqual([true, true, true, 'strong', '2018-12-20']);
    });
    it('is not complete while the Taiwan dollar is still weakening', () => {
        const s = signal(pmi(47, 48), paused, twd(32.947, 33.098));
        expect([s.fx!.met, s.level]).toEqual([false, 'partial']);
        expect(bottomSignalView(s, 'zh').badge).toBe('3 項中 2 項');
        expect(bottomSignalView(s, 'zh').rows[2]).toMatchObject({ name: '新台幣升值', sideLabel: '未成立', detail: '美元兌台幣 33.098（20 個交易日前 32.947）· 2026-11-21' });
        expect(bottomSignalView(s, 'en').rows[2].name).toBe('Taiwan dollar strengthening');
    });
    it('cannot be complete without exchange-rate data, and says so', () => {
        const s = signal(pmi(47, 48), paused);
        expect([s.fx, s.level]).toEqual([null, 'partial']);
        expect(bottomSignalView(s, 'zh').rows[2].detail).toBe('匯率資料暫缺');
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
        expect(bottomSignalView(s, 'zh').rows[3].sideLabel).toBe('危機級寬鬆');
    });
    it('is omitted until the backend sends both series', () => {
        const s = signal(pmi(62.5, 58.6), fed);
        expect([s.buying, bottomSignalView(s, 'en').rows.length]).toEqual([null, 3]);
    });
});

describe('bull-market top signal', () => {
    const monthly = (code: string, values: number[]) =>
        series(code, values.map((v, i) => [`2026-${String(9 + i).padStart(2, '0')}`, v]));
    const run = (headline: number[], electronics: number[], rate = fed) =>
        signal(monthly('TW_PMI', headline), rate, monthly('TW_PMI_ELECTRONICS', electronics));

    it('is complete on the December 2026 readings', () => {
        const s = run([63.4, 62.5, 58.6], [62.6, 60.0, 57.0]);
        expect([s.top!.met, s.top!.level]).toEqual([[true, true, true], 'strong']);
        expect(bottomSignalView(s, 'zh').top!.badge).toBe('見頂訊號');
    });
    it('needs two falls in a row and a recent hike', () => {
        const s = run([60, 62.5, 58.6], [62.6, 60.0, 61.0], paused);
        expect([s.top!.met, s.top!.level]).toEqual([[false, false, false], 'none']);
    });
    it('counts how many conditions are met', () => {
        const s = run([63.4, 62.5, 58.6], [1, 2, 3]);
        expect(bottomSignalView(s, 'zh').top!.badge).toBe('3 項中 2 項');
    });
    it('is omitted until the electronics series arrives', () => {
        expect(signal(pmi(62.5, 58.6), fed).top).toBeNull();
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

describe('watch rows (shown only, never scored)', () => {
    const taiex = (a: number, b: number) => series('TW_TAIEX', [['2026-12-16', a], ['2026-12-17', b]]);
    const usdTwd = (a: number, b: number) => series('CBC_USD_TWD', [['2026-12-16', a], ['2026-12-17', b]]);
    const orders = series('TW_PMI_NEW_ORDERS', [['2026-10', 63.2], ['2026-11', 56.6]]);
    const margin = series('US_MARGIN_DEBT', [['2025-10', 900], ['2026-06', 1500], ['2026-11', 1360]]);
    const gdp = series('GDP', [['2025-10-01', 30000], ['2026-04-01', 31000], ['2026-07-01', 32000]]);
    const base = [pmi(62.5, 58.6), fed];

    it('flags an index rally while the Taiwan dollar falls on the same day', () => {
        const s = signal(...base, taiex(36866.52, 38267.23), usdTwd(33.098, 33.12));
        expect(s.watch.divergence).toMatchObject({ flagged: true, date: '2026-12-17' });
        expect(signal(...base, taiex(36866.52, 38267.23), usdTwd(33.12, 33.0)).watch.divergence!.flagged).toBe(false);
        expect(signal(...base, taiex(36866.52, 36900), usdTwd(33.098, 33.12)).watch.divergence!.flagged).toBe(false);
    });
    it('words new orders and margin debt against GDP, with its rank in the record', () => {
        const s = signal(...base, orders, margin, gdp);
        expect(s.watch.newOrders).toEqual({ period: '2026-11', value: 56.6, change: -6.6 });
        expect(s.watch.leverage!.ratio).toBeCloseTo(4.25, 2);
        expect(s.watch.leverage).toMatchObject({ period: '2026-11', percentile: 67 });
        const rows = bottomSignalView(s, 'zh').watch.rows;
        expect(rows.map((r) => r.name)).toEqual(['PMI 新增訂單', '美股融資餘額／GDP']);
        expect(rows[0].detail).toBe('56.6（-6.6）· 2026-11');
        expect(bottomSignalView(s, 'en').watch.title).toBe('Also watching (not scored)');
    });
    it('changes neither the verdict nor the card when the series are missing', () => {
        const s = signal(...base);
        expect([s.level, bottomSignalView(s, 'zh').watch.rows]).toEqual(['none', []]);
    });
});
