import '../format/today';
import { describe, expect, it } from 'vitest';
import { renderTrendTurn, trendTurnView, type TrendTurn } from '../../src/scripts/market/trendTurn';

const data: TrendTurn = {
  state: 'bear', counts: { bear: 5, bull: 1 }, verdictCount: 4, missing: ['個股廣度（站上均線家數）'],
  levels: {
    date: '2026-12-11', close: 36814.3,
    averages: {
      '20': { label: '月線', level: 38500, distancePct: -4.38, above: false },
      '240': { label: '年線', level: 37758.2, distancePct: -2.5, above: false },
    },
    high60: { date: '2026-10-30', level: 49822 }, low60: { date: '2026-12-11', level: 36814.3 },
  },
  markets: [
    { code: 'US_NASDAQ', name: '那斯達克', nameEn: 'Nasdaq', side: 'bull', date: '2026-12-11', close: 23510.4, order: '多頭排列', orderEn: 'stacked up',
      averages: { '20': { label: '月線', level: 23000, distancePct: 2.2, above: true }, '60': { label: '季線', level: 22000, distancePct: 6.9, above: true }, '240': { label: '年線', level: 20000, distancePct: 17.6, above: true } } },
  ],
  signals: [
    { key: 'annual', name: '年線', side: 'bear', detail: '收盤 36,814，年線 37,758（-2.5%）', detailEn: 'Close 36,814, 240-day line 37,758 (-2.5%)', bearRule: '收盤跌破年線', bullRule: '收盤站回年線之上' },
    { key: 'foreignCash', name: '外資現貨', side: 'bull', detail: '近 5 日 3 買 2 賣', detailEn: '3 buy / 2 sell days', bearRule: '外資連續賣超', bullRule: '外資現貨轉為買超' },
  ],
};

describe('trend turn card', () => {
  it('shows the intraday index instead of an older night session', () => {
    const v = trendTurnView({ ...data,
      night: { price: 37301, pct: 2.13, time: '2026-12-12T04:59', above: [], below: ['年線'] },
      intraday: { price: 37108, pct: 0.8, time: '2026-12-14T12:10', above: [], below: ['年線'] } }, 'zh')!;
    expect(v.night!.text).toBe('盤中加權指數 37,108 (+0.80%) · 12/14 12:10');
    expect(v.night!.note).toContain('仍以 12/11 收盤');
  });

  it('shows the state, the key annual level and every condition with both turn rules (zh)', () => {
    const v = trendTurnView(data, 'zh')!;
    expect(v.badge).toBe('空頭');
    expect(v.summary).toContain('偏空 5 項');
    expect(v.asOf).toBe('加權指數 36,814（12/11 收盤）');
    const annual = v.levels.find((l) => l.key)!;
    expect(annual).toMatchObject({ label: '年線', level: '37,758', distance: '-2.5%', above: false });
    expect(v.levels.map((l) => l.label)).toContain('60 日高 10/30');
    expect(v.rows[0]).toMatchObject({ side: 'bear', sideLabel: '偏空', name: '年線', rule: '轉空：收盤跌破年線｜轉多：收盤站回年線之上' });
    expect(v.missing).toContain('個股廣度');
  });

  it('has an English version of every visible string', () => {
    const v = trendTurnView(data, 'en')!;
    expect(v.badge).toBe('Bear');
    expect(v.levels.find((l) => l.key)!.label).toBe('240-day');
    expect(v.rows[0]).toMatchObject({ name: '240-day line', detail: 'Close 36,814, 240-day line 37,758 (-2.5%)' });
    expect(v.rows[0].rule).toBe('Bear: Close below the 240-day line | Bull: Close back above it');
    expect(JSON.stringify(v)).not.toMatch(/[一-鿿]/);
  });

  it('lists each market with its 20/60/240 alignment', () => {
    const zh = trendTurnView(data, 'zh')!.markets[0];
    expect(zh).toMatchObject({ side: 'bull', sideLabel: '偏多', name: '那斯達克', order: '多頭排列', close: '23,510（12/11）' });
    expect(zh.lines.map((l) => l.label)).toEqual(['月線', '季線', '年線']);
    const en = trendTurnView(data, 'en')!;
    expect(en.marketsTitle).toBe('Moving averages by market');
    expect(en.markets[0]).toMatchObject({ name: 'Nasdaq', order: 'stacked up' });
    expect(en.markets[0].lines[2]).toMatchObject({ label: '240-day', level: '20,000', distance: '+17.6%' });
  });

  it('turning state says how many conditions confirm, and missing data hides the card', () => {
    expect(trendTurnView({ ...data, state: 'turning', counts: { bear: 2, bull: 3 } }, 'zh')!.summary).toBe('偏空 2、偏多 3：同一邊達 4 項才確認轉向');
    expect(trendTurnView({ ...data, state: 'unavailable' }, 'zh')).toBeNull();
    expect(trendTurnView(null, 'en')).toBeNull();
  });
});

describe('night session', () => {
  it('shows the futures night price against the averages without touching the verdict', () => {
    const data = {
      state: 'bear', counts: { bear: 4, bull: 0 }, signals: [],
      levels: { date: '2026-12-11', close: 36814, averages: { '5': { label: '週線', level: 38438, distancePct: -4.2, above: false } },
        high60: { date: '2026-10-06', level: 49823 }, low60: { date: '2026-11-20', level: 36033 } },
      night: { price: 37301, pct: 2.13, time: '2026-12-12T04:59', above: [], below: ['週線'] },
    } as const;
    const zh = trendTurnView(data as never, 'zh')!;
    expect(zh.night!.text).toBe('台指期夜盤 37,301 (+2.13%) · 12/12 04:59');
    expect(zh.night!.note).toContain('低於週線');
    expect(trendTurnView(data as never, 'en')!.night!.note).toContain('Below: 5-day');
    expect(trendTurnView({ ...data, night: null } as never, 'zh')!.night).toBeNull();
  });
});

describe('markets card: numbers or chart', () => {
  it('places the close and the three averages on one scale so their order is visible', () => {
    const m = trendTurnView(data, 'zh')!.markets[0];
    expect(m.chart.close).toBeCloseTo(1, 5);
    expect(m.chart.marks.map((x) => x.label)).toEqual(['月線', '季線', '年線']);
    const pos = m.chart.marks.map((x) => x.pos);
    expect(pos[0]).toBeGreaterThan(pos[1]);
    expect(pos[1]).toBeGreaterThan(pos[2]);
    expect(pos[2]).toBeCloseTo(0, 5);
  });

  it('labels the two modes in both languages', () => {
    expect(trendTurnView(data, 'zh')!.modeLabels).toEqual({ numbers: '數字', chart: '圖' });
    expect(trendTurnView(data, 'en')!.modeLabels).toEqual({ numbers: 'Numbers', chart: 'Chart' });
  });

  it('renders either the numbers or the chart, with a switch that shows the active mode', () => {
    const view = trendTurnView(data, 'zh')!;
    const root = document.createElement('div');
    renderTrendTurn(root, view, 'numbers');
    expect(root.querySelector('.trend-turn-lines')).not.toBeNull();
    expect(root.querySelector('.trend-turn-chart')).toBeNull();
    expect(root.querySelector('[data-mode="numbers"]')!.getAttribute('aria-pressed')).toBe('true');
    renderTrendTurn(root, view, 'chart');
    expect(root.querySelector('.trend-turn-lines')).toBeNull();
    expect(root.querySelectorAll('.trend-turn-chart').length).toBe(view.markets.length);
    expect(root.querySelector('[data-mode="chart"]')!.getAttribute('aria-pressed')).toBe('true');
  });
});

// 2026-12-23: "25,017 (12/21)" at 01:45 on 12/23 read as a stale number while New York was still trading.
it('gives a market that is still trading its time instead of a date', () => {
  const averages = Object.fromEntries(['20', '60', '240'].map(w => [w, { label: w, level: 1, distancePct: 1, above: true }]));
  const market = { code: 'US_SOX', name: '費城半導體', nameEn: 'SOX', side: 'bull' as const, date: '2026-12-22', close: 9560.8, averages, order: '多頭排列', orderEn: 'stacked up', quotedAt: '2026-12-22T17:53:00+00:00', live: true };
  const levels = { date: '2026-12-22', close: 1, averages, high60: { date: '2026-12-01', level: 1 }, low60: { date: '2026-12-01', level: 1 } };
  const data = { state: 'bull' as const, levels, markets: [market], signals: [], counts: { bear: 0, bull: 0 } };
  expect(trendTurnView(data as any, 'zh')!.markets[0].close).toBe('9,561（盤中，台北 01:53）');
  expect(trendTurnView({ ...data, markets: [{ ...market, live: false }] } as any, 'en')!.markets[0].close).toBe('9,561 (Dec 22 close)');
});

it('keeps the card inside a phone screen: a wide table scrolls by itself instead of widening the card', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync('src/styles/index.css', 'utf8');
  expect(css).toMatch(/\.trend-turn, \.signal-more\[open\] \{ grid-template-columns:minmax\(0, 1fr\); \}/);
});
