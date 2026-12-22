/** Pure calculations of the run replay (docs/RUN_FLYOVER_PLAN.md): no DOM and no map, so they can be tested. */
export type RouteSummary = { id: string; day: string; km: number; seconds: number; ascentM: number | null };
/** Parallel arrays, one entry about every 10 m; separate segments are never joined by a line. */
export type RouteSegment = { t: number[]; d: number[]; lat: number[]; lon: number[]; alt: (number | null)[]; hr: (number | null)[] };
export type RunRoute = RouteSummary & { segments: RouteSegment[] };
export type LngLat = [number, number];
export type Moment = { position: LngLat; distanceM: number; altitudeM: number | null; paceS: number | null; bearing: number; segment: number; index: number };

const PACE_WINDOW_M = 100;
const LOOK_M = 120;

export function validRoute(value: unknown): value is RunRoute {
  const segments = (value as RunRoute | null)?.segments;
  return Array.isArray(segments) && segments.length > 0
    && segments.every(s => s?.t?.length > 1 && (['d', 'lat', 'lon', 'alt', 'hr'] as const).every(key => s[key]?.length === s.t.length));
}

export function bearingBetween([lon1, lat1]: LngLat, [lon2, lat2]: LngLat): number {
  const rad = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * rad) * Math.cos(lat2 * rad);
  const x = Math.cos(lat1 * rad) * Math.sin(lat2 * rad) - Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos((lon2 - lon1) * rad);
  return (Math.atan2(y, x) / rad + 360) % 360;
}

/** Turns part of the way towards a heading, always the short way round (350 to 10 passes north). */
export function turnTowards(from: number, to: number, share: number): number {
  const delta = ((to - from + 540) % 360) - 180;
  return (from + delta * share + 360) % 360;
}

/** Index of the last point at or before a distance. */
function indexAt(d: number[], metres: number): number {
  let lo = 0;
  let hi = d.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (d[mid] <= metres) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

function positionAt(s: RouteSegment, metres: number): LngLat {
  const i = Math.min(indexAt(s.d, metres), s.d.length - 2);
  const share = Math.min(1, Math.max(0, (metres - s.d[i]) / (s.d[i + 1] - s.d[i] || 1)));
  return [s.lon[i] + (s.lon[i + 1] - s.lon[i]) * share, s.lat[i] + (s.lat[i + 1] - s.lat[i]) * share];
}

/** Where the runner is at a share (0 to 1) of the shown route, and the numbers to display there. Hidden parts are skipped. */
export function momentAt(segments: RouteSegment[], progress: number): Moment {
  const shown = segments.map(s => s.d[s.d.length - 1] - s.d[0]);
  let left = Math.min(1, Math.max(0, progress)) * shown.reduce((sum, m) => sum + m, 0);
  let segment = 0;
  while (segment < segments.length - 1 && left > shown[segment]) left -= shown[segment++];
  const s = segments[segment];
  const end = s.d[s.d.length - 1];
  const metres = Math.min(end, s.d[0] + left);
  const index = indexAt(s.d, metres);
  const from = Math.min(indexAt(s.d, Math.max(s.d[0], metres - PACE_WINDOW_M)), s.d.length - 2);
  const to = Math.max(index, from + 1);
  const run = s.d[to] - s.d[from];
  return {
    position: positionAt(s, metres), distanceM: metres, altitudeM: s.alt[index],
    paceS: run > 0 ? ((s.t[to] - s.t[from]) / run) * 1000 : null,
    // Looking from a little behind to a little ahead keeps the camera calm on small wiggles.
    bearing: bearingBetween(positionAt(s, Math.max(s.d[0], metres - LOOK_M / 2)), positionAt(s, Math.min(end, metres + LOOK_M))),
    segment, index,
  };
}

/** Lines to draw: everything, or only what has been run up to a moment. */
export function routeLines(segments: RouteSegment[], until?: Moment): LngLat[][] {
  const lines = segments.map(s => s.lon.map((lon, i): LngLat => [lon, s.lat[i]]));
  if (!until) return lines;
  return [...lines.slice(0, until.segment), [...lines[until.segment].slice(0, until.index + 1), until.position]];
}

export function routeBounds(segments: RouteSegment[]): [LngLat, LngLat] {
  const range = (values: number[]) => values.reduce(([lo, hi], v) => [Math.min(lo, v), Math.max(hi, v)], [Infinity, -Infinity]);
  const [west, east] = range(segments.flatMap(s => s.lon));
  const [south, north] = range(segments.flatMap(s => s.lat));
  return [[west, south], [east, north]];
}

/** The NLSC aerial photos only cover Taiwan and its islands. */
export function insideTaiwan(segments: RouteSegment[]): boolean {
  const [[west, south], [east, north]] = routeBounds(segments);
  return west >= 118 && east <= 122.3 && south >= 21.7 && north <= 26.5;
}

/** Flat drawing for browsers without WebGL: projects positions into a square box, keeping the shape. */
export function flatProjection(segments: RouteSegment[], size: number, pad: number): (p: LngLat) => [number, number] {
  const [[west, south], [east, north]] = routeBounds(segments);
  const squeeze = Math.cos((((south + north) / 2) * Math.PI) / 180);
  const width = (east - west) * squeeze;
  const height = north - south;
  const scale = (size - 2 * pad) / (Math.max(width, height) || 1);
  return ([lon, lat]) => [size / 2 + ((lon - west) * squeeze - width / 2) * scale, size / 2 - (lat - south - height / 2) * scale];
}
