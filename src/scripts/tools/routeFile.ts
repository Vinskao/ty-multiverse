// Reads a GPX or TCX file inside the browser (page /tools/run-video). The rules follow RunRoute.java in the backend: a point about
// every 10 m, no GPS jumps, a new line after a long hole. Nothing is sent anywhere.
import type { RouteSegment, RunRoute } from '../home/runFlyover';

export type RouteProblem = 'unreadable' | 'no-route' | 'no-time' | 'too-short';
export class RouteFileError extends Error {
  constructor(readonly problem: RouteProblem) { super(problem); }
}

type Point = { t: number; d: number; lat: number; lon: number; alt: number | null; hr: number | null };
const STEP_M = 10;
const MAX_GAP_M = 150;
/** Faster than a bicycle downhill: the position jumped. */
const MAX_SPEED_MS = 30;
const MIN_M = 100;
/** Smaller ups and downs are noise of the height sensor. */
const CLIMB_STEP_M = 3;

function metres(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

const all = (node: Document | Element, name: string) => [...node.getElementsByTagNameNS('*', name)];
const text = (node: Element, name: string) => node.getElementsByTagNameNS('*', name)[0]?.textContent?.trim() ?? '';
const number = (value: string | null | undefined) => (value === null || value === undefined || value.trim() === '' || !Number.isFinite(Number(value)) ? null : Number(value));
const seconds = (value: string) => { const at = Date.parse(value); return Number.isNaN(at) ? null : at / 1000; };

function readPoints(xml: Document): { points: Point[]; places: number } {
  const tcx = all(xml, 'Trackpoint');
  const nodes = tcx.length ? tcx : all(xml, 'trkpt');
  let places = 0;
  let last = null as Point | null;
  const points: Point[] = [];
  for (const node of nodes) {
    const lat = number(tcx.length ? text(node, 'LatitudeDegrees') : node.getAttribute('lat'));
    const lon = number(tcx.length ? text(node, 'LongitudeDegrees') : node.getAttribute('lon'));
    // 0,0 is what a watch writes before it has a fix.
    if (lat === null || lon === null || Math.abs(lat) > 90 || Math.abs(lon) > 180 || (lat === 0 && lon === 0)) continue;
    places++;
    const t = seconds(text(node, tcx.length ? 'Time' : 'time'));
    if (t === null) continue;
    const here = { lat, lon }, before: Point | null = last;
    if (before && t <= before.t) continue;
    const moved: number = before ? metres(before, here) : 0;
    if (before && moved > MAX_SPEED_MS * (t - before.t)) continue;
    const written = tcx.length ? number(text(node, 'DistanceMeters')) : null;
    const beat = tcx.length ? node.getElementsByTagNameNS('*', 'HeartRateBpm')[0] : null;
    const hr = number(tcx.length ? (beat ? text(beat, 'Value') : '') : text(node, 'hr'));
    last = { t, d: written !== null && (!before || written >= before.d) ? written : (before?.d ?? 0) + moved, lat, lon,
      alt: number(text(node, tcx.length ? 'AltitudeMeters' : 'ele')), hr: hr && hr > 0 ? Math.round(hr) : null };
    points.push(last);
  }
  return { points, places };
}

function climb(points: Point[]): number | null {
  const heights = points.map(p => p.alt).filter((a): a is number => a !== null);
  if (heights.length < 2) return null;
  let base = heights[0];
  let sum = 0;
  for (const height of heights) {
    if (height - base >= CLIMB_STEP_M) { sum += height - base; base = height; } else if (base - height >= CLIMB_STEP_M) base = height;
  }
  return Math.round(sum);
}

/** The day where the person ran, as the device understands it. */
const localDay = (t: number) => { const at = new Date(t * 1000); return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`; };

export function readRouteFile(content: string): RunRoute {
  const xml = new DOMParser().parseFromString(content.replace(/^\uFEFF/, '').trimStart(), 'application/xml');
  if (xml.getElementsByTagName('parsererror').length) throw new RouteFileError('unreadable');
  const { points, places } = readPoints(xml);
  if (!places) throw new RouteFileError(all(xml, 'gpx').length || all(xml, 'TrainingCenterDatabase').length ? 'no-route' : 'unreadable');
  if (points.length < 2) throw new RouteFileError('no-time');
  const [first, end] = [points[0], points[points.length - 1]];
  if (end.d - first.d < MIN_M) throw new RouteFileError('too-short');

  const segments: RouteSegment[] = [];
  let current: RouteSegment | null = null;
  let kept: Point | null = null;
  const add = (p: Point) => {
    current!.t.push(Math.round(p.t - first.t));
    current!.d.push(Math.round(p.d - first.d));
    current!.lat.push(Math.round(p.lat * 1e5) / 1e5);
    current!.lon.push(Math.round(p.lon * 1e5) / 1e5);
    current!.alt.push(p.alt === null ? null : Math.round(p.alt * 10) / 10);
    current!.hr.push(p.hr);
    kept = p;
  };
  points.forEach((p, i) => {
    if (kept && p.d - kept.d < STEP_M && !(i === points.length - 1 && p.d > kept.d)) return;
    if (!current || (kept && metres(kept, p) > MAX_GAP_M)) segments.push(current = { t: [], d: [], lat: [], lon: [], alt: [], hr: [] });
    add(p);
  });
  const drawn = segments.filter(s => s.t.length > 1);
  if (!drawn.length) throw new RouteFileError('too-short');
  return { id: `local-${Math.round(first.t)}`, day: localDay(first.t), km: Math.round((end.d - first.d) / 10) / 100, seconds: Math.round(end.t - first.t), ascentM: climb(points), segments: drawn };
}
