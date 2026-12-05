import { describe, expect, it } from 'vitest';
import { predictRaceTimes } from '../../src/scripts/home/racePrediction';
import { weeklyRunningGoal } from '../../src/scripts/home/healthProgress';
import type { Workout } from '../../src/scripts/home/healthProgress';

const run: Workout = { activity: 'Running', day: '2026-11-30', km: 10, seconds: 3600, ascentM: null };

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
