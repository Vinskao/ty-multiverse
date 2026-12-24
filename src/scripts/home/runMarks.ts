// What is worth pointing at on the route of a run: medals for records, the fastest kilometres, the top, start and finish.
// Pure calculations (docs/RUN_FLYOVER_PLAN.md); the page (runFlyoverMap.ts) and the video (runFilm.ts) draw them alike.
import { formatNumber } from '../format/numbers';
import type { LngLat, RouteSegment, RunRoute } from './runFlyover';
import { REPLAY_S, storyState } from './runShare';

/** The best values of all this person's workouts, as /health-data/summary and /my-runs/stats give them. */
export type PersonalBest = { key: string; value: number; day: string };
export type Road = { zh: string; en: string | null };
export type RoadLine = Road & { points: LngLat[] };
type Fact = { key: string; value: number };
export type RunMark = {
  /** split: a round distance is reached (5, 10 km …); 1k and 5k: where the fastest stretch of that length ends. */
  kind: 'split' | '1k' | '5k' | 'whole' | 'top';
  /** The distance of a split. */
  km?: number;
  /** A personal record that this run still holds. */
  record: boolean;
  /** Share of the shown route (0 to 1) at which the mark is reached, as in momentAt(). */
  progress: number;
  position: LngLat;
  facts: Fact[];
  /** The way of the stretch, to find the name of its road. */
  path: LngLat[];
  road?: Road;
};

const HILLY_M = 100;
const at = (s: RouteSegment, i: number): LngLat => [s.lon[i], s.lat[i]];

/** The quickest stretch of a length: seconds, and the points it runs between. Never across a hidden part. */
function fastest(segments: RouteSegment[], metres: number) {
  let best: { seconds: number; segment: number; from: number; to: number } | null = null;
  segments.forEach((s, segment) => {
    let to = 0;
    for (let from = 0; from < s.d.length; from++) {
      while (to < s.d.length - 1 && s.d[to] - s.d[from] < metres) to++;
      const covered = s.d[to] - s.d[from];
      if (covered < metres) break;
      const seconds = ((s.t[to] - s.t[from]) * metres) / covered;
      if (!best || seconds < best.seconds) best = { seconds, segment, from, to };
    }
  });
  return best as { seconds: number; segment: number; from: number; to: number } | null;
}

function progressAt(segments: RouteSegment[], segment: number, index: number): number {
  const shown = segments.map(s => s.d[s.d.length - 1] - s.d[0]);
  const before = shown.slice(0, segment).reduce((sum, m) => sum + m, 0);
  return (before + segments[segment].d[index] - segments[segment].d[0]) / (shown.reduce((sum, m) => sum + m, 0) || 1);
}

export function runMarks(route: RunRoute, activity = 'Running', bests: PersonalBest[] = []): RunMark[] {
  const { segments, km, seconds, day } = route;
  /** Two runs can share a day, so the value has to be the one of this run as well. */
  const holds = (key: string, value: number) => bests.some(best => best.key === key && best.day === day && Math.abs(best.value - value) <= value * 0.01);
  const marks: RunMark[] = [];
  const running = activity === 'Running';
  if (running) {
    // Counted from the start with the breaks, like the fastest stretches; the film's own clock leaves breaks out, so the text says it.
    for (let split = 5; split <= km; split += split < 20 ? 5 : 10) {
      const segment = segments.findIndex(s => s.d[0] <= split * 1000 && s.d[s.d.length - 1] >= split * 1000);
      if (segment < 0) continue;
      const index = segments[segment].d.findIndex(m => m >= split * 1000);
      const progress = progressAt(segments, segment, index);
      const value = segments[segment].t[index];
      const rested = value - storyState(route, progress).seconds > 10;
      marks.push({ kind: 'split', km: split, record: false, progress, position: at(segments[segment], index), facts: [{ key: rested ? 'splitWithBreaks' : 'split', value }], path: [] });
    }
    for (const [kind, metres, enough, key] of [['1k', 1000, 2, 'fastest1kS'], ['5k', 5000, 6, 'fastest5kS']] as const) {
      const found = km >= enough ? fastest(segments, metres) : null;
      if (!found) continue;
      const s = segments[found.segment];
      marks.push({ kind, record: holds(key, found.seconds), progress: progressAt(segments, found.segment, found.to), position: at(s, found.to),
        facts: [{ key: kind, value: found.seconds }], 
        // Five kilometres follow many roads, so only the single kilometre is named after one.
        path: kind === '1k' ? s.lon.slice(found.from, found.to + 1).map((lon, i): LngLat => [lon, s.lat[found.from + i]]) : [] });
    }
  }
  if ((route.ascentM ?? 0) >= HILLY_M) {
    let top: { alt: number; segment: number; index: number } | null = null;
    segments.forEach((s, segment) => s.alt.forEach((alt, index) => { if (alt !== null && (!top || alt > top.alt)) top = { alt, segment, index }; }));
    const peak = top as { alt: number; segment: number; index: number } | null;
    if (peak) marks.push({ kind: 'top', record: false, progress: progressAt(segments, peak.segment, peak.index), position: at(segments[peak.segment], peak.index),
      facts: [{ key: 'top', value: peak.alt }], path: [] });
  }
  const pace = seconds / km;
  const whole: Fact[] = [];
  if (running) {
    if (km >= 21.0975 && holds('fastestHalfPace', pace)) whole.push({ key: 'fastestHalfPace', value: pace });
    if (km >= 10 && holds('fastest10kPace', pace)) whole.push({ key: 'fastest10kPace', value: pace });
    if (holds('longestRunKm', km)) whole.push({ key: 'longestRunKm', value: km });
  }
  if (activity === 'Hiking' && holds('longestHikeKm', km)) whole.push({ key: 'longestHikeKm', value: km });
  if (route.ascentM && holds('mostAscentM', route.ascentM)) whole.push({ key: 'mostAscentM', value: route.ascentM });
  if (whole.length) {
    const end = segments[segments.length - 1];
    marks.push({ kind: 'whole', record: true, progress: 1, position: at(end, end.d.length - 1), facts: whole, path: [] });
  }
  return marks.sort((a, b) => a.progress - b.progress);
}

/** The first and last metres are cut from most routes to protect a home; then there is no start or finish to show. */
export function routeEnds(route: RunRoute): { start: LngLat | null; finish: LngLat | null } {
  const first = route.segments[0];
  const last = route.segments[route.segments.length - 1];
  const end = last.d.length - 1;
  return { start: first.d[0] <= 50 ? at(first, 0) : null, finish: route.km * 1000 - last.d[end] <= 60 ? at(last, end) : null };
}

const clock = (seconds: number) => {
  const s = Math.round(seconds);
  const two = (n: number) => String(n).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
};

export type MarkText = { badge: string; head: string; body: string[] };
export function markText(mark: RunMark, zh: boolean): MarkText {
  const road = mark.road && (zh ? mark.road.zh : mark.road.en);
  const words: Record<string, (value: number) => string> = {
    split: v => (zh ? `出發後 ${clock(v)}` : `${clock(v)} after the start`),
    splitWithBreaks: v => (zh ? `出發後 ${clock(v)}（含休息）` : `${clock(v)} after the start, with breaks`),
    '1k': v => (zh ? `1 公里 ${clock(v)}` : `1 km in ${clock(v)}`),
    '5k': v => (zh ? `5 公里 ${clock(v)}` : `5 km in ${clock(v)}`),
    top: v => (zh ? `海拔 ${Math.round(v)} 公尺` : `${Math.round(v)} m above sea level`),
    fastest10kPace: v => (zh ? `10 公里以上最快 ${clock(v)} /公里` : `Fastest over 10 km, ${clock(v)} /km`),
    fastestHalfPace: v => (zh ? `半馬以上最快 ${clock(v)} /公里` : `Fastest half marathon, ${clock(v)} /km`),
    longestRunKm: v => (zh ? `最長跑步 ${formatNumber(v, 'decimal')} 公里` : `Longest run, ${formatNumber(v, 'decimal')} km`),
    longestHikeKm: v => (zh ? `最長健行 ${formatNumber(v, 'decimal')} 公里` : `Longest hike, ${formatNumber(v, 'decimal')} km`),
    mostAscentM: v => (zh ? `爬升最多 ${Math.round(v)} 公尺` : `Most climbing, ${Math.round(v)} m`),
  };
  return {
    badge: mark.record ? 'PR' : { split: `${mark.km}K`, '1k': '★', '5k': '★', top: '▲', whole: 'PR' }[mark.kind],
    head: mark.kind === 'split' ? (zh ? `跑到 ${mark.km} 公里` : `${mark.km} km reached`) : mark.record ? (zh ? '個人紀錄' : 'Personal record') : mark.kind === 'top' ? (zh ? '最高點' : 'Highest point') : (zh ? '這次最快' : 'Fastest in this run'),
    body: mark.facts.map(fact => words[fact.key](fact.value) + (road ? ` · ${road}` : '')),
  };
}

/** The street people know: its sections and the paths beside it all carry the one name. */
export function streetName({ zh, en }: Road): Road {
  const street = zh.replace(/[(（].*?[)）]/g, '').replace(/(自行車道|人行道|慢車道)$/, '').replace(/[一二三四五六七八九十]+段$/, '').trim();
  return { zh: street || zh, en: en && (en.replace(/\b(Section|Sec\.?)\s*\d+\b,?/i, '').replace(/\s+/g, ' ').replace(/^[ ,]+|[ ,]+$/g, '') || en) };
}

const NEAR_M = 25;
/** The road that most of a stretch follows; undefined when it follows none (a park, a track). */
export function roadOf(path: LngLat[], roads: RoadLine[]): Road | undefined {
  if (!path.length) return undefined;
  const squeeze = 111320 * Math.cos((path[0][1] * Math.PI) / 180);
  const flat = ([lon, lat]: LngLat) => [(lon - path[0][0]) * squeeze, (lat - path[0][1]) * 110574];
  const lines = roads.map(road => ({ road: streetName(road), points: road.points.map(flat) }));
  const votes = new Map<string, { road: Road; count: number }>();
  const samples = path.filter((_, i) => i % 5 === 0).map(flat);
  for (const [x, y] of samples) {
    let best = NEAR_M;
    let name: Road | null = null;
    for (const { road, points } of lines) for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1];
      const [dx, dy] = [points[i][0] - ax, points[i][1] - ay];
      const share = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      const away = Math.hypot(x - ax - share * dx, y - ay - share * dy);
      if (away < best) { best = away; name = road; }
    }
    if (!name) continue;
    // A cycle path often has no English name while the street beside it does.
    const vote = votes.get(name.zh) ?? { road: { zh: name.zh, en: name.en ?? lines.find(({ road }) => road.zh === name.zh && road.en)?.road.en ?? null }, count: 0 };
    vote.count++;
    votes.set(name.zh, vote);
  }
  const [first] = [...votes.values()].sort((a, b) => b.count - a.count);
  return first && first.count >= samples.length * 0.3 ? first.road : undefined;
}

const POP_S = 0.45;
const BANNER_S = 3.2;
const AHEAD = { size: 0.8, opacity: 0.6 };
/**
 * How a medal and its label are seen. Over the whole route all of them are complete. During the flight those still ahead
 * wait small and faint, so nobody thinks the run has none (2026-12-24), and each one lights up when it is passed.
 */
export function markView(mark: Pick<RunMark, 'progress'>, progress: number, near: number): { size: number; opacity: number; label: number } {
  if (progress <= 0) return { size: 1 - (1 - AHEAD.size) * near, opacity: 1 - (1 - AHEAD.opacity) * near, label: 1 - near };
  if (progress >= 1) return { size: 1, opacity: 1, label: 1 - near };
  const since = (progress - mark.progress) * REPLAY_S;
  if (since < 0) return { ...AHEAD, label: 0 };
  const share = Math.min(1, since / POP_S);
  // Grows a little beyond its size and settles.
  return { size: AHEAD.size + (1 - AHEAD.size) * share + 0.35 * Math.sin(Math.PI * share), opacity: 1, label: 0 };
}

/** The mark just passed, announced large for a moment: at its own place the text would be gone within a second. Marks close together take turns. */
export function bannerAt<T extends Pick<RunMark, 'progress'>>(marks: T[], progress: number): { mark: T; seen: number } | null {
  if (progress >= 1) return null;
  let free = 0;
  for (const mark of marks) {
    if (mark.progress >= 1) break;
    const from = Math.max(free, mark.progress * REPLAY_S);
    const since = progress * REPLAY_S - from;
    if (since < 0) return null;
    if (since < BANNER_S) return { mark, seen: Math.min(1, since / 0.3, (BANNER_S - since) / 0.3) };
    free = from + BANNER_S;
  }
  return null;
}

type Box = { x: number; y: number; width: number; height: number };
/** Where each medal and its label go on the picture: no label leaves the area or covers another; without room it is left out (null). */
export function placeMarks(spots: Box[], area: { left: number; top: number; right: number; bottom: number }, radius: number): { x: number; y: number; label: Box | null }[] {
  const gap = radius * 0.35;
  const discs: { x: number; y: number }[] = [];
  for (const spot of spots) {
    const disc = { x: spot.x, y: spot.y };
    while (discs.some(other => Math.hypot(other.x - disc.x, other.y - disc.y) < radius * 2)) disc.y -= radius * 0.5;
    discs.push(disc);
  }
  const taken: Box[] = discs.map(disc => ({ x: disc.x - radius, y: disc.y - radius, width: radius * 2, height: radius * 2 }));
  const apart = (a: Box, b: Box) => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
  return spots.map(({ width, height }, i) => {
    const { x, y } = discs[i];
    if (!width) return { x, y, label: null };
    const middle = Math.min(area.right - width, Math.max(area.left, x - width / 2));
    const [right, left] = [x + radius + gap, x - radius - gap - width];
    const [above, below] = [y - radius - gap - height, y + radius + gap];
    const choices = [[right, y - height / 2], [left, y - height / 2], [middle, above], [middle, below], [right, above], [left, above], [right, below], [left, below]];
    const label = choices.map(([lx, ly]) => ({ x: lx, y: ly, width, height })).find(box =>
      box.x >= area.left && box.y >= area.top && box.x + width <= area.right && box.y + height <= area.bottom && taken.every(other => apart(box, other))) ?? null;
    if (label) taken.push(label);
    return { x, y, label };
  });
}
