// Race times from one known result (page /tools/race), with Peter Riegel's endurance formula. Same exponent as the run card on /vitality.
import model from '../../storages/raceModel.json';

export const HALF_KM = 21.0975;
export const FULL_KM = 42.195;
export const RACES = [5, 10, HALF_KM, FULL_KM] as const;
export type RaceRow = { km: number; seconds: number; paceS: number };

/** The slowest and fastest pace that can be a run: 2:00 and 20:00 per kilometre. */
const PACE_RANGE = [120, 1200] as const;

export function raceTimes(km: number, seconds: number, exponent: number = model.exponent): RaceRow[] | null {
  if (!(km >= 1 && km <= 100) || !Number.isFinite(seconds)) return null;
  const pace = seconds / km;
  if (pace < PACE_RANGE[0] || pace > PACE_RANGE[1]) return null;
  return RACES.map(race => {
    const time = seconds * (race / km) ** exponent;
    return { km: race, seconds: Math.round(time), paceS: Math.round(time / race) };
  });
}

/** When an even pace passes every fifth kilometre, the half and the finish of a marathon. */
export function marathonSplits(seconds: number): { km: number; seconds: number }[] {
  return [5, 10, 15, 20, HALF_KM, 25, 30, 35, 40, FULL_KM].map(km => ({ km, seconds: Math.round((seconds * km) / FULL_KM) }));
}

/** "1:50:00", "50:00" or "50" (minutes) to seconds; null when it is not a time. */
export function readTime(text: string): number | null {
  const parts = text.trim().replaceAll('：', ':').split(':');
  if (parts.length > 3 || parts.some(part => !/^\d{1,3}$/.test(part))) return null;
  const numbers = parts.map(Number);
  if (numbers.length === 1) return numbers[0] * 60 || null;
  if (numbers.slice(1).some(n => n > 59)) return null;
  const [s, m, h = 0] = [...numbers].reverse();
  // Two parts are minutes and seconds: 50:00 is fifty minutes. Nobody runs a race in under four minutes, so 1:50 is an hour and fifty.
  const total = numbers.length === 2 && numbers[0] < 4 ? numbers[0] * 3600 + numbers[1] * 60 : h * 3600 + m * 60 + s;
  return total || null;
}

export function showTime(seconds: number): string {
  const [h, m, s] = [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), Math.round(seconds % 60)];
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}
