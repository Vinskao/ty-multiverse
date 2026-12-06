/** Per-run detail from TCX uploads: kilometre splits and 100 m curves (never a route), and what they say about fatigue. */
export type Split = { km: number; paceS: number; altDeltaM: number; hr: number | null };
export type RunProfile = { paceS: number[]; hr: (number | null)[]; altM: (number | null)[]; splits: Split[] };
export type RunDetail = { day: string; km: number; seconds: number; avgHr: number | null; maxHr: number | null; ascentM: number | null; profile: RunProfile | null };

/** A split this much slower than the run's median is a walking start or a stop, not running pace. */
const SLOW_FACTOR = 1.3;
const MIN_SPLITS = 5;
const MIN_RUN_KM = 8;
const EXPONENT_RANGE: [number, number] = [1.02, 1.15];

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/**
 * How fast pace falls off along the run, as the local Riegel exponent: pace ~ distance^(e - 1), so
 * e - 1 = (pace slope per km) x (distance in the middle) / (average pace). Null when too few full kilometres remain after the
 * walking start and stops are dropped.
 */
export function fatigueExponent(splits: Split[]): { exponent: number; used: number } | null {
  const full = splits.filter(s => s.km === 1 && Number.isFinite(s.paceS) && s.paceS > 0);
  if (!full.length) return null;
  const limit = SLOW_FACTOR * median(full.map(s => s.paceS));
  const points = splits.flatMap((s, i) => (s.km === 1 && s.paceS > 0 && s.paceS <= limit ? [[i + 0.5, s.paceS]] : []));
  if (points.length < MIN_SPLITS) return null;
  const xMean = points.reduce((sum, [x]) => sum + x, 0) / points.length;
  const yMean = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
  const spread = points.reduce((sum, [x]) => sum + (x - xMean) ** 2, 0);
  const slope = points.reduce((sum, [x, y]) => sum + (x - xMean) * (y - yMean), 0) / spread;
  const raw = 1 + (slope * xMean) / yMean;
  return { exponent: Math.min(EXPONENT_RANGE[1], Math.max(EXPONENT_RANGE[0], raw)), used: points.length };
}

/**
 * The runner's own exponent from recent long runs (weighted by the kilometres used), averaged with the population model so one
 * unusual run cannot swing the prediction. Falls back to the model when there is no usable run.
 */
export function personalExponent(details: RunDetail[] | undefined, today: string, model: number) {
  const first = new Date(Date.parse(today + 'T00:00:00Z') - 89 * 86400000).toISOString().slice(0, 10);
  const fits = (details ?? []).flatMap(run => {
    if (run.day < first || run.day > today || run.km < MIN_RUN_KM || !run.profile) return [];
    const fit = fatigueExponent(run.profile.splits);
    return fit ? [fit] : [];
  });
  const weight = fits.reduce((sum, f) => sum + f.used, 0);
  if (!weight) return { exponent: model, personal: null as number | null, runs: 0 };
  const personal = fits.reduce((sum, f) => sum + f.exponent * f.used, 0) / weight;
  return { exponent: (model + personal) / 2, personal, runs: fits.length };
}

export type SplitRow = { label: string; pace: string; width: number; altitude: string; hr: string };

export function formatSplitPace(secondsPerKm: number): string {
  const total = Math.round(secondsPerKm);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Table rows like the watch app: faster splits get longer bars (width 0-100 against the fastest split). */
export function splitRows(splits: Split[]): SplitRow[] {
  const fastest = Math.min(...splits.map(s => s.paceS));
  return splits.map((s, i) => ({
    label: s.km === 1 ? String(i + 1) : `${i + 1}·${Math.round(s.km * 1000)}m`,
    pace: formatSplitPace(s.paceS),
    width: Math.max(4, Math.round((fastest / s.paceS) * 100)),
    altitude: `${s.altDeltaM > 0 ? '+' : ''}${Math.round(s.altDeltaM)}`,
    hr: s.hr === null ? '—' : String(s.hr),
  }));
}

/** Moving average over a few 100 m points, so the curve is readable; null points stay out of the average. */
export function smooth(values: (number | null)[], radius = 2): (number | null)[] {
  return values.map((value, i) => {
    if (value === null) return null;
    const near = values.slice(Math.max(0, i - radius), i + radius + 1).filter((v): v is number => v !== null);
    return near.reduce((sum, v) => sum + v, 0) / near.length;
  });
}
