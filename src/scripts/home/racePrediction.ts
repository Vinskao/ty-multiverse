import type { Workout } from './healthProgress';
import model from '../../storages/raceModel.json';

export const MARATHON_KM = 42.195;
export const MARATHON_GOAL_SECONDS = 6 * 3600;
const DISTANCES = [10, MARATHON_KM / 2, MARATHON_KM] as const;

export function predictRaceTimes(workouts: Workout[] | undefined, today: string, exponent = model.exponent) {
  const first = new Date(Date.parse(today + 'T00:00:00Z') - 89 * 86400000).toISOString().slice(0, 10);
  let reference: Workout | undefined;
  let best = Infinity;
  for (const run of workouts ?? []) {
    if (run.activity !== 'Running' || run.day < first || run.day > today ||
        !Number.isFinite(run.km) || run.km < 5 ||
        run.seconds === null || !Number.isFinite(run.seconds) || run.seconds <= 0) continue;
    const equivalent10k = run.seconds * (10 / run.km) ** exponent;
    if (equivalent10k < best || (equivalent10k === best && run.day > (reference?.day ?? ''))) {
      reference = run;
      best = equivalent10k;
    }
  }
  if (!reference) return null;

  return {
    reference,
    races: DISTANCES.map(km => {
      const seconds = best * (km / 10) ** exponent;
      return { km, seconds: Math.round(seconds), secondsPerKm: Math.round(seconds / km) };
    }),
  };
}
