import { describe, expect, it } from 'vitest';
import { predictRaceTimes } from '../../src/scripts/home/racePrediction';
import { weeklyRunningGoal } from '../../src/scripts/home/healthProgress';
import type { Workout } from '../../src/scripts/home/healthProgress';

const run: Workout = { activity: 'Running', day: '2026-11-30', km: 10, seconds: 3600, ascentM: null };

describe('predictRaceTimes with run details', () => {
  const fade = (start: number, step: number) => Array.from({ length: 10 }, (_, i) => ({ km: 1, paceS: start + step * i, altDeltaM: 0, hr: null }));
  const detail = (paces: ReturnType<typeof fade>) => ({ day: '2026-12-05', km: 10, seconds: 3600, avgHr: null, maxHr: null, ascentM: null,
    profile: { paceS: [], hr: [], altM: [], splits: paces } });
  const runs = [{ ...run, day: '2026-12-05', km: 10.027, seconds: 4509 }];

  it('projects a longer race slower for a runner who fades than for one who holds pace', () => {
    const base = predictRaceTimes(runs, '2026-12-06', 1.06)!;
    const fading = predictRaceTimes(runs, '2026-12-06', 1.06, [detail(fade(360, 15))])!;
    const steady = predictRaceTimes(runs, '2026-12-06', 1.06, [detail(fade(400, 0))])!;
    expect(fading.exponent.used).toBeGreaterThan(1.06);
    expect(steady.exponent.used).toBeLessThan(1.06);
    expect(fading.races[2].seconds).toBeGreaterThan(base.races[2].seconds);
    expect(steady.races[2].seconds).toBeLessThan(base.races[2].seconds);
    expect(fading.races[0].seconds).toBe(base.races[0].seconds);
  });
  it('is unchanged without details', () => {
    expect(predictRaceTimes(runs, '2026-12-06', 1.06)!.exponent).toEqual({ used: 1.06, personal: null, runs: 0 });
  });
});

describe('predictRaceTimes', () => {
  it('uses a recent 10 km workout and the historical half-distance effort before a faster short run', () => {
    const result = predictRaceTimes([
      { ...run, day: '2026-05-16', km: 22.0623, seconds: 10734.690166950228 },
      { ...run, day: '2026-11-30', km: 6.39, seconds: 2356 },
      { ...run, day: '2026-12-05', km: 10.027, seconds: 4509 },
    ], '2026-12-06', 1.06);
    expect(result?.races.map(race => [race.reference.day, race.seconds, race.secondsPerKm])).toEqual([
      ['2026-12-05', 4496, 450],
      ['2026-05-16', 10238, 485],
      ['2026-05-16', 21345, 506],
    ]);
  });
  it('estimates the three race distances and average pace from a valid run', () => {
    const result = predictRaceTimes([run], '2026-12-05', 1.06);
    expect(result?.races[0].reference).toBe(run);
    expect(result?.races.map(({ km, seconds, secondsPerKm }) => ({ km, seconds, secondsPerKm }))).toEqual([
      { km: 10, seconds: 3600, secondsPerKm: 360 },
      { km: 21.0975, seconds: 7943, secondsPerKm: 376 },
      { km: 42.195, seconds: 16561, secondsPerKm: 392 },
    ]);
  });

  it('selects the best equivalent effort and ignores hiking, short, stale, future and invalid runs', () => {
    const best = { ...run, day: '2026-11-29', km: 5, seconds: 1650 };
    const ignored = [
      { ...run, activity: 'Hiking', seconds: 1500 },
      { ...run, km: 4, seconds: 600 },
      { ...run, day: '2026-09-06', seconds: 1500 },
      { ...run, day: '2026-12-06', seconds: 1500 },
      { ...run, seconds: null },
      { ...run, seconds: 0 },
      { ...run, km: Infinity },
    ];
    expect(predictRaceTimes([run, ...ignored, best], '2026-12-05')?.races[0].reference).toBe(run);
    expect(predictRaceTimes([...ignored, best], '2026-12-05')?.races[0].reference).toBe(best);
    expect(predictRaceTimes(ignored, '2026-12-05')).toBeNull();
    expect(predictRaceTimes(undefined, '2026-12-05')).toBeNull();
  });
});

describe('predictRaceTimes with the fastest 5 km inside a run', () => {
  // 12/05: a 10 km that began with walking and stops (elapsed 1:15:09); 11/30: a 6.4 km whose fastest 5 km took 29:54.
  const walkedTenK: Workout = { activity: 'Running', day: '2026-12-05', km: 10.03, seconds: 4509, ascentM: null, best5kSeconds: 1962 };
  const fastShort: Workout = { activity: 'Running', day: '2026-11-30', km: 6.39, seconds: 2358, ascentM: null, best5kSeconds: 1794 };

  it('uses the fastest 5 km for the 10 km when it predicts a faster race than the whole run', () => {
    const result = predictRaceTimes([walkedTenK, fastShort], '2026-12-06', 1.06)!;
    expect(result.races[0].reference).toMatchObject({ day: '2026-11-30', km: 5, seconds: 1794, segment: true });
    expect(result.races[0].seconds).toBe(Math.round(1794 * 2 ** 1.06));
  });

  it('keeps an older long run as the check on the half and full marathon', () => {
    const may = { ...walkedTenK, day: '2026-05-16', km: 22.0623, seconds: 10734.690166950228, best5kSeconds: null };
    const result = predictRaceTimes([may, walkedTenK, fastShort], '2026-12-06', 1.06)!;
    expect(result.races[0].reference).toMatchObject({ segment: true });
    expect(result.races[1].reference.day).toBe('2026-05-16');
    expect(result.races[2].reference.day).toBe('2026-05-16');
  });

  it('keeps the whole run when that is the better effort', () => {
    const steady: Workout = { activity: 'Running', day: '2026-12-01', km: 10, seconds: 3000, ascentM: null, best5kSeconds: 1650 };
    const result = predictRaceTimes([steady, fastShort], '2026-12-06', 1.06)!;
    expect(result.races[0].reference).toBe(steady);
    expect(result.races[0].seconds).toBe(3000);
  });

  it('ignores a fastest 5 km that is impossible or missing', () => {
    const broken = [1_018 * 60, 113 * 60, 600, 899, 3601, 0, -5, NaN, null, undefined]
      .map(best5kSeconds => ({ ...fastShort, seconds: 5000, best5kSeconds } as Workout));
    const reference = predictRaceTimes(broken, '2026-12-06', 1.06)?.races[0].reference;
    expect(reference).toMatchObject({ seconds: 5000 });
    expect(reference).not.toHaveProperty('segment');
  });

  it('only counts the fastest 5 km of a run that was at least 5 km long, inside the 90-day window', () => {
    expect(predictRaceTimes([{ ...fastShort, km: 4.9 }, { ...fastShort, day: '2026-08-01' }], '2026-12-06')).toBeNull();
  });
});

describe('weeklyRunningGoal', () => {
  it('sums only recorded runs from Monday through today and shows the distance left', () => {
    const workouts = [
      { ...run, day: '2026-11-29' },
      { ...run, day: '2026-12-01', km: 0.8 },
      { ...run, day: '2026-12-03', km: 3.7 },
      { ...run, day: '2026-12-05', km: 6.4 },
      { ...run, day: '2026-12-05', activity: 'Hiking' },
      { ...run, day: '2026-12-06' },
    ];
    expect(weeklyRunningGoal(workouts, '2026-12-05')).toEqual({
      totalKm: 10.9, remainingKm: 14.1, targetKm: 25,
      days: [0, 0.8, 0, 3.7, 0, 6.4, null],
    });
  });

  it('resets on Monday and never reports a negative remainder', () => {
    expect(weeklyRunningGoal([run], '2026-12-07').remainingKm).toBe(25);
    expect(weeklyRunningGoal([{ ...run, km: 26 }], run.day).remainingKm).toBe(0);
  });
});
