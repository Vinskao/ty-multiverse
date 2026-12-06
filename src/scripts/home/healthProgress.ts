/** Strava-style "progress" panel: per-sport this-week totals, a 12-week distance line, the weekly streak and this month's active days. */
// best5kSeconds: the fastest consecutive 5 km inside the run (TCX uploads only), so a stop-and-go start does not hide the effort.
export type Workout = { activity: string; day: string; km: number; seconds: number | null; ascentM: number | null; best5kSeconds?: number | null };
export type Sport = 'all' | 'Running' | 'Hiking' | 'Walking' | 'Cycling';
export type DayCell = { day: string; active: boolean; today: boolean; future: boolean; km: number } | null;
export type Progress = {
  week: { km: number; seconds: number; ascentM: number };
  weeks: { start: string; km: number; seconds: number; ascentM: number }[];
  streakWeeks: number;
  streakKm: number;
  streakAverageKm: number;
  month: DayCell[][];
};

export const SPORTS: Sport[] = ['all', 'Running', 'Hiking', 'Walking', 'Cycling'];
export const SPORT_LABELS: Record<Sport, [string, string, string]> = {
  all: ['所有運動', 'All sports', '◎'], Running: ['跑步', 'Running', '👟'], Hiking: ['健行', 'Hiking', '🥾'],
  Walking: ['步行', 'Walking', '🚶'], Cycling: ['騎車', 'Cycling', '🚲'],
};

const DAY = 86400000;
const parse = (day: string) => Date.parse(day.slice(0, 10) + 'T00:00:00Z');
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const monday = (ms: number) => ms - ((new Date(ms).getUTCDay() + 6) % 7) * DAY;
const round = (n: number, digits = 2) => Math.round(n * 10 ** digits) / 10 ** digits;

const totals = (rows: Workout[]) => ({
  km: round(rows.reduce((s, w) => s + (w.km || 0), 0)),
  seconds: Math.round(rows.reduce((s, w) => s + (w.seconds || 0), 0)),
  ascentM: Math.round(rows.reduce((s, w) => s + (w.ascentM || 0), 0)),
});

export function sportsIn(workouts: Workout[]): Sport[] {
  return SPORTS.filter(s => s === 'all' || workouts.some(w => w.activity === s));
}

export function weeklyRunningGoal(workouts: Workout[], today: string) {
  const targetKm = 25;
  const start = monday(parse(today));
  const runs = workouts.filter(w => w.activity === 'Running' && Number.isFinite(w.km) && w.km > 0);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = iso(start + i * DAY);
    if (date > today) return null;
    return totals(runs.filter(w => w.day === date)).km;
  });
  const totalKm = totals(runs.filter(w => w.day >= iso(start) && w.day <= today)).km;
  return { days, totalKm, targetKm, remainingKm: round(Math.max(0, targetKm - totalKm)) };
}

export function progress(workouts: Workout[], sport: Sport, today: string): Progress {
  const now = parse(today);
  const thisWeek = monday(now);
  const mine = workouts.filter(w => parse(w.day) <= now && (sport === 'all' || w.activity === sport));
  const inWeek = mine.filter(w => monday(parse(w.day)) === thisWeek);
  const week = totals(inWeek);
  const weeks = Array.from({ length: 12 }, (_, i) => {
    const start = thisWeek - (11 - i) * 7 * DAY;
    return { start: iso(start), ...totals(mine.filter(w => monday(parse(w.day)) === start)) };
  });

  // Like Strava, the streak counts weeks with any activity; an empty current week does not break it yet.
  const active = new Set(mine.map(w => monday(parse(w.day))));
  let cursor = active.has(thisWeek) ? thisWeek : thisWeek - 7 * DAY;
  let streakWeeks = 0;
  while (active.has(cursor)) { streakWeeks++; cursor -= 7 * DAY; }
  const streakKm = totals(mine.filter(w => parse(w.day) >= cursor + 7 * DAY)).km;
  const streakAverageKm = streakWeeks ? streakKm / streakWeeks : 0;

  const dailyKm = new Map<string, number>();
  for (const w of mine) {
    const day = w.day.slice(0, 10);
    dailyKm.set(day, (dailyKm.get(day) ?? 0) + (w.km || 0));
  }
  const date = new Date(now);
  const first = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
  const last = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0);
  const cells: DayCell[] = Array.from({ length: (new Date(first).getUTCDay() + 6) % 7 }, () => null);
  for (let ms = first; ms <= last; ms += DAY) {
    const day = iso(ms);
    cells.push({ day, active: dailyKm.has(day), today: ms === now, future: ms > now, km: round(dailyKm.get(day) ?? 0) });
  }
  while (cells.length % 7) cells.push(null);
  const month = Array.from({ length: cells.length / 7 }, (_, r) => cells.slice(r * 7, r * 7 + 7));
  return { week, weeks, streakWeeks, streakKm, streakAverageKm, month };
}

export function formatDuration(seconds: number, lang: 'zh' | 'en'): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return lang === 'zh' ? (h ? `${h}小時 ${m}分` : `${m}分`) : (h ? `${h}h ${m}m` : `${m}m`);
}
