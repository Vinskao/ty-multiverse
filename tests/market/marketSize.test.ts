import { describe, expect, it } from 'vitest';
import { formatMarketMoney, marketSizeView, type MarketSize } from '../../src/scripts/market/marketSize';

const ccl: MarketSize = {
  id: 'ccl', name: { zh: 'CCL 銅箔基板', en: 'Copper clad laminate' },
  latest: { year: 2025, value: 18, currency: 'USD', unit: 'billion', forecastYear: 2030, forecastValue: 29, cagrPct: 10,
    sourceName: 'Prismark', sourceUrl: 'https://example.com/p', sourceDate: '2026-03-01', note: '含高頻高速材料' },
  previous: null,
};
const today = new Date('2026-12-04T00:00:00Z');

describe('formatMarketMoney', () => {
  it('writes Chinese amounts in 億 and 兆', () => {
    expect(formatMarketMoney(18, 'USD', 'billion', 'zh')).toBe('180 億美元');
    expect(formatMarketMoney(1.2, 'USD', 'trillion', 'zh')).toBe('1.2 兆美元');
    expect(formatMarketMoney(300, 'TWD', 'billion', 'zh')).toBe('3,000 億新台幣');
  });
  it('writes English amounts with a suffix', () => {
    expect(formatMarketMoney(18, 'USD', 'billion', 'en')).toBe('US$18B');
    expect(formatMarketMoney(850, 'USD', 'million', 'en')).toBe('US$850M');
    expect(formatMarketMoney(1.2, 'USD', 'trillion', 'en')).toBe('US$1.2T');
    expect(formatMarketMoney(4, 'JPY', 'trillion', 'en')).toBe('JPY 4T');
  });
});

describe('marketSizeView', () => {
  it('gives size, forecast, growth and the source', () => {
    const view = marketSizeView(ccl, 'zh', today)!;
    expect(view.title).toBe('CCL 銅箔基板');
    expect(view.size).toBe('2025 年約 180 億美元');
    expect(view.forecast).toBe('預估 2030 年 290 億美元');
    expect(view.growth).toBe('年複合成長 10%');
    expect(view.source).toEqual({ label: 'Prismark · 2026-03-01', url: 'https://example.com/p' });
    expect(view.stale).toBe(false);
    expect(view.revision).toBeNull();
  });
  it('speaks English when asked', () => {
    const view = marketSizeView(ccl, 'en', today)!;
    expect(view.title).toBe('Copper clad laminate');
    expect(view.size).toBe('About US$18B in 2025');
    expect(view.forecast).toBe('Forecast US$29B by 2030');
    expect(view.growth).toBe('CAGR 10%');
  });
  it('shows how the estimate was revised when the year and currency match', () => {
    const revised = { ...ccl, latest: { ...ccl.latest!, value: 19.8, sourceDate: '2026-11-01' }, previous: ccl.latest };
    expect(marketSizeView(revised, 'zh', today)!.revision).toBe('較上次估計（2026-03-01）上修 10%');
    const lowered = { ...ccl, latest: { ...ccl.latest!, value: 16.2 }, previous: ccl.latest };
    expect(marketSizeView(lowered, 'en', today)!.revision).toBe('Revised down 10% from the earlier estimate (2026-03-01)');
    const otherYear = { ...ccl, latest: { ...ccl.latest!, year: 2026, value: 20 }, previous: ccl.latest };
    expect(marketSizeView(otherYear, 'zh', today)!.revision).toBeNull();
  });
  it('flags estimates older than a year and skips markets without an estimate', () => {
    expect(marketSizeView({ ...ccl, latest: { ...ccl.latest!, sourceDate: '2025-10-01' } }, 'zh', today)!.stale).toBe(true);
    expect(marketSizeView({ ...ccl, latest: null }, 'zh', today)).toBeNull();
  });
  it('only links https sources', () => {
    const bad = { ...ccl, latest: { ...ccl.latest!, sourceUrl: 'javascript:alert(1)' } };
    expect(marketSizeView(bad, 'zh', today)!.source.url).toBeNull();
  });
});

describe('stock page wiring', () => {
  const read = (file: string) => require('node:fs').readFileSync(file, 'utf8') as string;
  it('proxies the API and draws the cards on the research tab, skipping ETFs', () => {
    expect(read('src/pages/api/market/dashboard/market-sizes.ts')).toContain('/market/dashboard/market-sizes');
    const index = read('src/scripts/index.ts');
    expect(index).toContain('/api/market/dashboard/market-sizes?code=');
    expect(index).toMatch(/if \(record\?\.kind !== 'etf'\) renderMarketSizes\(target, sizes\)/);
  });
});
