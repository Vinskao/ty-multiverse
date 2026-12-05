import type { Workout } from './healthProgress';

type TimedRun = { day: string; km: number; seconds: number };
export type CalibrationSample = TimedRun & { runs: TimedRun[] };
type RaceModel = { exponent: number; validatedThrough?: string };
const DAY_MS = 86400000;
const BASELINE = 1.06;
const HOLDOUT = 4;
const MIN_TRAINING = 8;

export function calibrationSamples(workouts: Workout[], today: string): CalibrationSample[] {
  const recent = (days: number) => new Date(Date.parse(today + 'T00:00:00Z') - days * DAY_MS).toISOString().slice(0, 10);
  const runs = workouts.filter((run): run is Workout & TimedRun =>
    run.activity === 'Running' && /^\d{4}-\d{2}-\d{2}$/.test(run.day) && run.day <= today &&
    Number.isFinite(run.km) && run.km >= 5 &&
    run.seconds !== null && Number.isFinite(run.seconds) && run.seconds > 0);
  const targets = new Map<string, TimedRun>();
  for (const run of runs) {
    if (run.day < recent(179) || run.km < 10) continue;
    const previous = targets.get(run.day);
    if (!previous || run.km > previous.km || (run.km === previous.km && run.seconds < previous.seconds)) {
      targets.set(run.day, run);
    }
  }
  return [...targets.values()].sort((a, b) => a.day.localeCompare(b.day)).flatMap(target => {
    const first = new Date(Date.parse(target.day + 'T00:00:00Z') - 89 * DAY_MS).toISOString().slice(0, 10);
    const anchors = runs.filter(run => run.day >= first && run.day < target.day && target.km >= 1.3 * run.km);
    return anchors.length ? [{ ...target, runs: anchors }] : [];
  });
}

function meanRelativeError(samples: CalibrationSample[], exponent: number) {
  return samples.reduce((sum, target) => {
    const predicted = Math.min(...target.runs.map(run => run.seconds * (target.km / run.km) ** exponent));
    return sum + Math.abs(predicted / target.seconds - 1);
  }, 0) / samples.length;
}

export function calibrateRaceExponent(samples: CalibrationSample[], current: RaceModel): RaceModel | null {
  if (samples.length < MIN_TRAINING + HOLDOUT) return null;
  const training = samples.slice(0, -HOLDOUT);
  const validation = samples.slice(-HOLDOUT);
  if (validation[0].day <= (current.validatedThrough ?? '')) return null;

  let exponent = current.exponent;
  let bestError = meanRelativeError(training, exponent);
  for (let hundredths = 102; hundredths <= 120; hundredths++) {
    const candidate = hundredths / 100;
    const error = meanRelativeError(training, candidate);
    if (error < bestError) {
      exponent = candidate;
      bestError = error;
    }
  }
  const threshold = 0.95 * Math.min(meanRelativeError(validation, current.exponent), meanRelativeError(validation, BASELINE));
  if (exponent === current.exponent || meanRelativeError(validation, exponent) >= threshold) return null;
  return { exponent, validatedThrough: validation[HOLDOUT - 1].day };
}
