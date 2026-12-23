import { expect, it } from 'vitest';
import { classifyTechnical, reportStock } from '../../src/scripts/market/topicTechnical';

it('keeps same-number stocks in different markets separate', () => {
  expect(reportStock('6857')).toEqual({ code: '6857', market: 'TW' });
  expect(reportStock('6857-JP')).toEqual({ code: '6857', market: 'JP' });
  expect(reportStock('AAPL')).toEqual({ code: 'AAPL', market: 'US' });
  for (const other of ['ANT', 'SPACEX', '285A', '300308']) expect(reportStock(other)).toBeNull();
});

it('requires current aligned history and distinguishes strength from mixed evidence', () => {
  const bars = Array.from({ length: 61 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 8, i + 1)).toISOString().slice(0, 10), close: 100 + i,
  }));
  const benchmark = new Map(bars.map(({ date }) => [date, 100]));
  expect(classifyTechnical(bars, benchmark, '2026-10-31')).toBe('strong');
  expect(classifyTechnical(bars, new Map(bars.map(({ date, close }) => [date, close * close])), '2026-10-31')).toBe('neutral');
  expect(classifyTechnical(bars, benchmark, '2026-11-10')).toBeNull();
  bars.splice(50, 3);   // a halt of three days still leaves enough to judge
  expect(classifyTechnical(bars, benchmark, '2026-10-31')).toBe('strong');
  bars.splice(45, 1);
  expect(classifyTechnical(bars, benchmark, '2026-10-31')).toBeNull();
});

it('still classifies when the stock history lags the index by a day', () => {
  const bars = Array.from({ length: 63 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 8, i + 1)).toISOString().slice(0, 10), close: 100 + i,
  }));
  const benchmark = new Map(bars.map(({ date }) => [date, 100]));
  expect(classifyTechnical(bars.slice(0, -1), benchmark, '2026-11-02')).toBe('strong');
  expect(classifyTechnical(bars.slice(0, -3), benchmark, '2026-11-02')).toBe('strong');
});

it('uses a volume-backed box break only after the next close confirms it', () => {
  const bars = Array.from({ length: 60 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 8, i + 1)).toISOString().slice(0, 10),
    close: i < 38 ? 130 : 100, high: 102, low: 98, volume: 100,
  }));
  const benchmark = new Map(bars.map(({ date }) => [date, 100]));
  bars[58] = { ...bars[58], close: 104, high: 105, volume: 150 };
  bars[59].close = 103;
  expect(classifyTechnical(bars, benchmark, '2026-10-30')).toBe('strong');
  bars[58].volume = 149;
  expect(classifyTechnical(bars, benchmark, '2026-10-30')).toBe('neutral');
  bars[58].volume = 150;
  bars[59].close = 101;
  expect(classifyTechnical(bars, benchmark, '2026-10-30')).toBe('neutral');
});
