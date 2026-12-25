import { expect, it } from 'vitest';
import { fearFrom, fearLevel, fearReading, isEstimate, withLive, type Close } from '../../src/scripts/tools/fear';

const day = (n: number) => new Date(Date.UTC(2026, 9, n)).toISOString().slice(0, 10);
const closes: Close[] = Array.from({ length: 41 }, (_, i) => ({ date: day(i + 1), value: 10 + i / 4 }));

it('takes the two gauges out of the snapshot, oldest first, and drops empty values', () => {
  const history = [...closes].reverse().map(c => ({ period: c.date, value: String(c.value) }));
  const fear = fearFrom({ indicators: [{ code: 'TW_VIX', history: [...history, { period: day(60), value: '' }] }, { code: 'US_VIX', history: history.slice(0, 5) }] });
  expect(fear.tw).toEqual(closes);
  expect(fear.us).toBeNull(); // five closes say nothing
  expect(fearFrom(null)).toEqual({ tw: null, us: null });
});

it('lets the live number replace the close of its own day and never go back in time', () => {
  const last = closes.at(-1)!;
  expect(withLive(closes, { value: 30, asOf: `${last.date}T13:00:00+08:00` })).toHaveLength(closes.length);
  expect(withLive(closes, { value: 30, asOf: day(42) }).at(-1)).toEqual({ date: day(42), value: 30 });
  expect(withLive(closes, { value: 30, asOf: day(2) })).toBe(closes);
  expect(withLive(closes, { value: 0, asOf: day(42) })).toBe(closes);
  expect(withLive(closes, null)).toBe(closes);
});

it('calls a Taiwan day an estimate only after the last close the exchange published to us', () => {
  expect(isEstimate('tw', '2026-12-24')).toBe(false);
  expect(isEstimate('tw', '2026-12-28')).toBe(true);
  expect(isEstimate('us', '2026-12-28')).toBe(false);
});

it('says how many earlier days were calmer', () => {
  const reading = fearReading(withLive(closes, { value: 15, asOf: day(42) }));
  expect(reading).toMatchObject({ value: 15, days: 41, calmer: 49, level: 'normal' });
  expect(reading.dailyMove).toBeCloseTo(0.945, 2);
});

it.each([[14.9, 'calm'], [15, 'normal'], [20, 'warm'], [25, 'fear'], [30, 'high']])('%d is %s, as the page explains', (value, level) => { expect(fearLevel(value)).toBe(level); });
