import { describe, expect, it } from 'vitest';
import { fatigueExponent, personalExponent, smooth, splitRows, type RunDetail, type Split } from '../../src/scripts/home/runDetail';

const split = (paceS: number, altDeltaM = 0, hr: number | null = null, km = 1): Split => ({ km, paceS, altDeltaM, hr });
// The real 10 km run from the watch app: a walking start (9:38, 9:31) then 6:10 fading to 7:06.
const real = [578, 571, 370, 383, 398, 407, 465, 455, 424, 426].map((p, i) => split(p, [-3, 1, -1, 2, 2, -1, 4, -9, 2, 0][i], [104, 130, 147, 155, 160, 166, 155, 149, 158, 159][i]));

describe('fatigue exponent from kilometre splits', () => {
  it('is the Riegel exponent that matches how fast pace falls off', () => {
    // 6:00 then 10 s slower every km: slope 10 s/km, middle distance 5, average pace 405 -> 1 + 10 * 5 / 405
    const fade = Array.from({ length: 10 }, (_, i) => split(360 + 10 * i));
    expect(fatigueExponent(fade)!.exponent).toBeCloseTo(1 + (10 * 5) / 405, 3);
  });
  it('is clamped, and a perfectly even run still counts as a fit', () => {
    expect(fatigueExponent(Array.from({ length: 8 }, () => split(400)))!.exponent).toBe(1.02);
    expect(fatigueExponent(Array.from({ length: 8 }, (_, i) => split(300 + 60 * i)))!.exponent).toBe(1.15);
  });
  it('ignores the walking start and stops, using only the kilometres actually run', () => {
    const fit = fatigueExponent(real)!;
    expect(fit.used).toBe(8);
    expect(fit.exponent).toBeGreaterThan(1.08);
    expect(fit.exponent).toBeLessThan(1.15);
  });
  it('needs five usable kilometres and ignores a short last piece', () => {
    expect(fatigueExponent([split(400), split(405), split(410), split(415)])).toBeNull();
    expect(fatigueExponent([...Array.from({ length: 4 }, (_, i) => split(400 + i)), split(300, 0, null, 0.4)])).toBeNull();
  });
});

describe('personal exponent', () => {
  const run = (day: string, km: number, splits: Split[] | null): RunDetail => ({ day, km, seconds: km * 400, avgHr: null, maxHr: null, ascentM: null,
    profile: splits && { paceS: [], hr: [], altM: [], splits } });
  it('averages the personal fit with the population model, and falls back to the model without data', () => {
    const fit = fatigueExponent(real)!.exponent;
    const result = personalExponent([run('2026-12-05', 10, real)], '2026-12-06', 1.06);
    expect(result.exponent).toBeCloseTo((1.06 + fit) / 2, 6);
    expect(result).toMatchObject({ personal: fit, runs: 1 });
    expect(personalExponent(undefined, '2026-12-06', 1.06)).toEqual({ exponent: 1.06, personal: null, runs: 0 });
  });
  it('skips short runs, runs without a profile and runs older than 90 days', () => {
    const none = [run('2026-12-05', 5, real), run('2026-12-05', 10, null), run('2026-06-01', 10, real)];
    expect(personalExponent(none, '2026-12-06', 1.06).runs).toBe(0);
  });
});

describe('split rows and smoothing', () => {
  it('formats pace, gives faster splits longer bars and signs the altitude change', () => {
    const rows = splitRows(real);
    expect(rows[2]).toEqual({ label: '3', pace: '6:10', width: 100, altitude: '-1', hr: '147' });
    expect(rows[0]).toMatchObject({ pace: '9:38', altitude: '-3', hr: '104' });
    expect(rows[0].width).toBeLessThan(rows[1].width + 1);
    expect(splitRows([split(400, 5, null)])[0]).toMatchObject({ altitude: '+5', hr: '—' });
  });
  it('labels a short last piece by its distance', () => {
    expect(splitRows([split(400), split(400, 0, null, 0.4)])[1].label).toBe('2·400m');
  });
  it('smooths a curve and keeps gaps as gaps', () => {
    expect(smooth([0, 10, 0], 1)).toEqual([5, 10 / 3, 5]);
    expect(smooth([1, null, 3], 1)).toEqual([1, null, 3]);
  });
});
