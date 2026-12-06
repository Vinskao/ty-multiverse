import type { Workout } from './healthProgress';
import model from '../../storages/raceModel.json';
import { personalExponent, type RunDetail } from './runDetail';

export const MARATHON_KM = 42.195;
export const MARATHON_GOAL_SECONDS = 6 * 3600;
const DISTANCES = [10, MARATHON_KM / 2, MARATHON_KM] as const;
// A fastest 5 km outside this range is a recording error (2:00/km or 12:00/km), not an effort.
const MIN_BEST_5K = 900;
const MAX_BEST_5K = 3600;
export type Reference = Workout & { seconds: number; segment?: true };

/**
 * `details` (kilometre splits of recent long runs) tune the exponent to how this runner actually fades: it is averaged with the
 * population model, so the half and full marathon are not projected as if pace held steady.
 */
export function predictRaceTimes(workouts: Workout[] | undefined, today: string, baseExponent = model.exponent, details?: RunDetail[]) {
  const fit = personalExponent(details, today, baseExponent);
  const exponent = fit.exponent;
  const first = new Date(Date.parse(today + 'T00:00:00Z') - 89 * 86400000).toISOString().slice(0, 10);
  const historyStart = new Date(Date.parse(today + 'T00:00:00Z') - 371 * 86400000).toISOString().slice(0, 10);
  const runs = (workouts ?? []).filter((run): run is Workout & { seconds: number } =>
    run.activity === 'Running' && run.day >= historyStart && run.day <= today &&
    Number.isFinite(run.km) && run.km >= 5 &&
    run.seconds !== null && Number.isFinite(run.seconds) && run.seconds > 0);
  const recent = runs.filter(run => run.day >= first);
  const equivalent10k = (run: typeof runs[number]) => run.seconds * (10 / run.km) ** exponent;
  const best = (candidates: typeof runs) =>
    [...candidates].sort((a, b) => equivalent10k(a) - equivalent10k(b) || b.day.localeCompare(a.day))[0];

  const wholeRun10k = best(recent.filter(run => run.km >= 9.5 && run.km < 20)) ?? best(recent);
  if (!wholeRun10k) return null;
  // The fastest 5 km inside a run: a start with walking and stops no longer hides a good effort.
  const segments: Reference[] = recent.flatMap(run => {
    const five = run.best5kSeconds;
    return typeof five === 'number' && Number.isFinite(five) && five >= MIN_BEST_5K && five <= MAX_BEST_5K
      ? [{ ...run, km: 5, seconds: five, segment: true as const }] : [];
  });
  const segment = best(segments);
  const reference10k: Reference = segment && equivalent10k(segment) < equivalent10k(wholeRun10k) ? segment : wholeRun10k;
  const recentLong = recent.filter(run => run.km >= 20);
  const historicalLong = best(runs.filter(run => run.day < first && run.km >= 20));
  // An older long effort can temper a short-run projection, but cannot make it faster.
  const fallbackLong = historicalLong && equivalent10k(historicalLong) > equivalent10k(reference10k)
    ? historicalLong : reference10k;
  const referenceHalf = best(recentLong) ?? fallbackLong;
  const referenceFull = best(recentLong.filter(run => run.km >= 40)) ?? referenceHalf;
  const references: Reference[] = [reference10k, referenceHalf, referenceFull];

  return {
    exponent: { used: exponent, personal: fit.personal, runs: fit.runs },
    races: DISTANCES.map((km, index) => {
      const reference = references[index];
      const seconds = reference.seconds * (km / reference.km) ** exponent;
      return { km, seconds: Math.round(seconds), secondsPerKm: Math.round(seconds / km), reference };
    }),
  };
}
