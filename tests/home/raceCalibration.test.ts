import { describe, expect, it } from 'vitest';
import { calibrateRaceExponent, calibrationSamples, type CalibrationSample } from '../../src/scripts/home/raceCalibration';

const samples = Array.from({ length: 12 }, (_, i): CalibrationSample => ({
  day: `2026-11-${String(i + 1).padStart(2, '0')}`,
  km: 20,
  seconds: 1600 * 4 ** 1.12,
  runs: [{ day: '2026-10-25', km: 5, seconds: 1600 }],
}));

describe('weekly race calibration', () => {
  it('uses earlier shorter runs only and holds out whole workout dates', () => {
    const run = { activity: 'Running', km: 5, seconds: 1600, day: '2026-10-25', ascentM: null };
    const target = { ...run, km: 20, day: '2026-11-01', seconds: 7600 };
    expect(calibrationSamples([
      run, target, { ...target, km: 18 }, { ...run, day: target.day },
      { ...run, day: '2026-11-02' }, { ...run, day: '2026-10-26', activity: 'Hiking' },
    ], '2026-11-03')).toEqual([{ ...target, runs: [run] }]);
  });
  it('accepts an exponent learned from earlier runs only when later runs also improve', () => {
    expect(calibrateRaceExponent(samples, { exponent: 1.06 })).toEqual({
      exponent: 1.12, validatedThrough: '2026-11-12',
    });
  });

  it('retains the current model when validation regresses, has too few samples or repeats', () => {
    const current = { exponent: 1.06 };
    const later = samples.map((sample, i) => i < 8 ? sample : { ...sample, seconds: 1600 * 4 ** 1.06 });
    expect(calibrateRaceExponent(later, current)).toBeNull();
    expect(calibrateRaceExponent(samples.slice(1), current)).toBeNull();
    expect(calibrateRaceExponent(samples, { ...current, validatedThrough: '2026-11-09' })).toBeNull();
  });
});
