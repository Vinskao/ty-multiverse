// The camera along a run: down in the streets soon after the start, at the medals and before the finish, high up in between.
// The page and the video share it (docs/RUN_FLYOVER_PLAN.md, 「鏡頭」).
import type { RunRoute } from './runFlyover';
import type { RunMark } from './runMarks';
import { REPLAY_S } from './runShare';

/** Metres per second along the route while the camera is down in the street: slow enough to see the houses. */
const STREET_SPEED = 32;
const STREET_ZOOM = 17.9;
/** Half the length of a slow stretch. */
const HOLD_M = 45;
/** Metres per second gained for every metre away from it. Growing like this, the camera rises at a steady 1.4 zoom levels a second. */
const GAIN = 1;
/** The camera eases into and out of every rise over about this many seconds. */
const EASE_S = 0.5;
/** Stops closer together than this would only make the camera bounce. */
const APART_M = 900;
/** Many runs begin and end at home: near both ends the houses are never seen from closer than this. */
const HOME_ZOOM = 15.6;
const HOME_M = 250;
/** The first and last descent, far enough from the ends to go all the way down. */
const FIRST_M = 500;
const STEP_M = 5;
const PITCH = { high: 58, street: 68 };

/** The ground passes over the picture at about the same pace at every height: twice as fast, one zoom level further up. */
export const zoomFor = (speed: number) => Math.min(STREET_ZOOM, Math.max(12.5, 15.9 - Math.log2(Math.max(1, speed) / 133)));

const RANK: Record<RunMark['kind'], number> = { top: 3, '1k': 2, '5k': 1, split: 0, whole: -1 };
/** Where the camera comes down: after the start, before the finish and at the best one or two medals between them. */
export function flightStops(marks: Pick<RunMark, 'kind' | 'progress' | 'record'>[], metres: number): number[] {
  const stops = metres < FIRST_M * 2 + APART_M ? [0.5] : [FIRST_M / metres, 1 - FIRST_M / metres];
  const ends = stops.length;
  const best = [...marks].sort((a, b) => Number(b.record) - Number(a.record) || RANK[b.kind] - RANK[a.kind]);
  for (const { progress } of best) {
    if (stops.length - ends >= (metres > 8000 ? 1 : 2)) break;
    if (Math.min(progress, 1 - progress) * metres >= FIRST_M && stops.every(stop => Math.abs(stop - progress) * metres >= APART_M)) stops.push(progress);
  }
  return stops.sort((a, b) => a - b);
}

export type Flight = {
  /** Share of the run reached after a share of the time. */
  progressAt: (time: number) => number;
  /** The other way round: when a place is reached. */
  timeAt: (progress: number) => number;
  view: (progress: number) => { zoom: number; pitch: number };
};

const smooth = (x: number) => { const v = Math.min(1, Math.max(0, x)); return v * v * (3 - 2 * v); };

export function planFlight(metres: number, stops: number[], seconds = REPLAY_S): Flight {
  const steps = Math.max(20, Math.round(metres / STEP_M));
  const step = metres / steps;
  // A short run goes at one speed all the way. Otherwise the speed up high is what makes the whole flight fit the time.
  const street = Math.min(STREET_SPEED, metres / seconds);
  const free = Array.from({ length: steps }, (_, i) => street + GAIN * Math.max(0, Math.min(...stops.map(stop => Math.abs((i + 0.5) * step - stop * metres))) - HOLD_M));
  const duration = (fast: number) => free.reduce((sum, speed) => sum + step / Math.min(fast, speed), 0);
  let [slowest, fastest] = [street, 20000];
  for (let i = 0; i < 50; i++) { const middle = (slowest + fastest) / 2; if (duration(middle) > seconds) slowest = middle; else fastest = middle; }
  const speeds = free.map(speed => Math.min(fastest, speed));
  const times = [0];
  for (const speed of speeds) times.push(times[times.length - 1] + step / speed);
  const total = times[steps];
  const progressAt = (time: number) => {
    const wanted = Math.min(1, Math.max(0, time)) * total;
    let [lo, hi] = [0, steps];
    while (hi - lo > 1) { const middle = (lo + hi) >> 1; if (times[middle] <= wanted) lo = middle; else hi = middle; }
    return Math.min(1, (lo + (wanted - times[lo]) / (times[hi] - times[lo])) / steps);
  };
  const timeAt = (progress: number) => {
    const at = Math.min(1, Math.max(0, progress)) * steps;
    const i = Math.min(steps - 1, Math.floor(at));
    return Math.min(1, (times[i] + (times[i + 1] - times[i]) * (at - i)) / total);
  };
  // The height by time, averaged twice, so that no rise begins or ends with a jerk.
  const ticks = seconds * 20;
  const reach = Math.round(EASE_S * 20);
  let zooms = Array.from({ length: ticks + 1 }, (_, i) => {
    const at = progressAt(i / ticks);
    const nearest = HOME_ZOOM + (STREET_ZOOM - HOME_ZOOM) * smooth((Math.min(at, 1 - at) * metres - HOME_M) / (FIRST_M - HOME_M));
    return Math.min(nearest, zoomFor(speeds[Math.min(steps - 1, Math.floor(at * steps))]));
  });
  for (let turn = 0; turn < 2; turn++) zooms = zooms.map((_, i) => {
    const near = zooms.slice(Math.max(0, i - reach), i + reach + 1);
    return near.reduce((sum, zoom) => sum + zoom, 0) / near.length;
  });
  return {
    progressAt, timeAt,
    view(progress) {
      const at = timeAt(progress) * ticks;
      const i = Math.min(ticks - 1, Math.floor(at));
      const zoom = zooms[i] + (zooms[i + 1] - zooms[i]) * (at - i);
      return { zoom, pitch: PITCH.high + (PITCH.street - PITCH.high) * smooth((zoom - 14.5) / (STREET_ZOOM - 14.5)) };
    },
  };
}

const shownMetres = (route: Pick<RunRoute, 'segments'>) => route.segments.reduce((sum, s) => sum + s.d[s.d.length - 1] - s.d[0], 0);
export const flightOf = (route: Pick<RunRoute, 'segments'>, marks: RunMark[]): Flight => planFlight(shownMetres(route), flightStops(marks, shownMetres(route)));
/** The medals with the time at which they are passed, for everything that is shown for some seconds (markView, bannerAt). */
export const timedMarks = (flight: Flight, marks: RunMark[]): RunMark[] => marks.map(mark => ({ ...mark, progress: flight.timeAt(mark.progress) }));
