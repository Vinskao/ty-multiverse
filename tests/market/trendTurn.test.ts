import { describe, expect, it } from 'vitest';
import { trendTurnView, type TrendTurn } from '../../src/scripts/market/trendTurn';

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
  signals: [
    { key: 'annual', name: '年線', side: 'bear', detail: '收盤 36,814，年線 37,758（-2.5%）', detailEn: 'Close 36,814, 240-day line 37,758 (-2.5%)', bearRule: '收盤跌破年線', bullRule: '收盤站回年線之上' },
    { key: 'foreignCash', name: '外資現貨', side: 'bull', detail: '近 5 日 3 買 2 賣', detailEn: '3 buy / 2 sell days', bearRule: '外資連續賣超', bullRule: '外資現貨轉為買超' },
  ],
};

describe('trend turn card', () => {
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

  it('turning state says how many conditions confirm, and missing data hides the card', () => {
    expect(trendTurnView({ ...data, state: 'turning', counts: { bear: 2, bull: 3 } }, 'zh')!.summary).toBe('偏空 2、偏多 3：同一邊達 4 項才確認轉向');
    expect(trendTurnView({ ...data, state: 'unavailable' }, 'zh')).toBeNull();
    expect(trendTurnView(null, 'en')).toBeNull();
  });
});
