import { describe, expect, it } from 'vitest';
import { chartPaths, parseAmount, summaryLines } from '../../src/scripts/palais/brokerAccount';

describe('brokerAccount', () => {
  it('parses amounts copied from the app', () => {
    expect(parseAmount('$10,000.50')).toBe(10000.5);
    expect(parseAmount(' ')).toBeNull();
    expect(parseAmount('-5')).toBeNaN();
    expect(parseAmount('abc')).toBeNaN();
  });

  it('shows time, total, cash and holdings with shares', () => {
    const lines = summaryLines({
      accountMask: '1234', valuedAt: '2026-12-09T13:57:00+00:00', totalValue: 10000, cash: 7500, holdings: 2500, source: 'manual',
    }, 'zh');
    expect(lines.map((l) => l.label)).toEqual(['更新於', '總值', '現金', '持股']);
    expect(lines[0].value).toContain('21:57');
    expect(lines[1].value).toBe('$10,000.00');
    expect(lines[2].value).toBe('$7,500.00 (75.0%)');
    expect(lines[3].value).toBe('$2,500.00 (25.0%)');
  });

  it('draws oldest-first lines on a shared axis, none for a single point', () => {
    const snap = (valuedAt: string, totalValue: number, cash: number) =>
      ({ accountMask: '', valuedAt, totalValue, cash, holdings: totalValue - cash, source: 'manual' });
    const newestFirst = [snap('2026-12-10T00:00:00Z', 200, 100), snap('2026-12-09T00:00:00Z', 100, 50)];
    expect(chartPaths(newestFirst, 100, 10)).toEqual({ total: '0.0,5.0 100.0,0.0', cash: '0.0,7.5 100.0,5.0', max: 200 });
    expect(chartPaths(newestFirst.slice(0, 1))).toBeNull();
  });

  it('omits cash and holdings when cash is unknown', () => {
    const lines = summaryLines({
      accountMask: '', valuedAt: '2026-12-09T13:57:00Z', totalValue: 100, cash: null, holdings: null, source: 'api',
    }, 'en');
    expect(lines.map((l) => l.label)).toEqual(['Updated', 'Total']);
    expect(lines[0].value).toContain('API');
  });
});
