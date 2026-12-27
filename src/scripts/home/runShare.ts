import { momentAt, routeBounds, routeLines, type LngLat, type RunRoute } from './runFlyover';

/** One address per run, so a shared link opens (and previews) that run: src/pages/run/[id].astro. */
export const runPath = (id: string) => `/run/${encodeURIComponent(id)}`;
/** Opens the run on a phone with the share menu ready for one network. */
export const phonePath = (id: string, network: string, zh: boolean) => `${runPath(id)}?share=${network}${zh ? '' : '&lang=en'}`;
/** The QR code of that address; made by the site itself, for Instagram (src/pages/api/run-qr). */
export const qrUrl = (id: string, zh: boolean) => `/api/run-qr/${encodeURIComponent(id)}.svg${zh ? '' : '?lang=en'}`;
export const RUN_PHOTO_URL = '/maya-sawa/site-photo/run';
/** A still from the founder video on /about, until the owner uploads a running photo. */
export const RUN_DEFAULT_PHOTO = '/assets/run-photo-story.jpg';
export const storyPhoto = (uploaded: boolean, stamp: number) => (uploaded ? `${RUN_PHOTO_URL}?v=${stamp}` : RUN_DEFAULT_PHOTO);

type Point = [number, number];
type Box = { x: number; y: number; width: number; height: number };
const mercator = ([lon, lat]: LngLat): Point => {
  const s = Math.sin((lat * Math.PI) / 180);
  return [lon / 360 + 0.5, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)];
};

/** Fits a route into a box of a larger picture and lists the map tiles (Web Mercator) that fill that picture. */
export function pictureView(route: Pick<RunRoute, 'segments'>, width: number, height: number, box: Box) {
  const [southWest, northEast] = routeBounds(route.segments);
  const [west, south] = mercator(southWest);
  const [east, north] = mercator(northEast);
  const scale = Math.min(box.width / Math.max(east - west, 1e-7), box.height / Math.max(south - north, 1e-7), 256 * 2 ** 19);
  const left = (west + east) / 2 - (box.x + box.width / 2) / scale;
  const top = (north + south) / 2 - (box.y + box.height / 2) / scale;
  const project = (p: LngLat): Point => { const [x, y] = mercator(p); return [(x - left) * scale, (y - top) * scale]; };
  const z = Math.max(0, Math.min(19, Math.floor(Math.log2(scale / 256))));
  const count = 2 ** z;
  const size = scale / count;
  const tiles: { z: number; x: number; y: number; at: Point; size: number }[] = [];
  for (let y = Math.floor(top * count); y * size - top * scale < height; y++)
    for (let x = Math.floor(left * count); x * size - left * scale < width; x++)
      tiles.push({ z, x, y, at: [x * size - left * scale, y * size - top * scale], size });
  return { project, tiles };
}

/** The moving part of the story video: the numbers and the drawn line at a share (0 to 1) of the run. */
/** Seconds spent moving up to a point; waiting at a light (under 0.5 m/s) does not count, as in the official time. */
function movingSeconds(route: RunRoute, segment = Infinity, index = Infinity): number {
  let sum = 0;
  route.segments.slice(0, segment + 1).forEach((part, s) => {
    const end = s === segment ? Math.min(index, part.t.length - 1) : part.t.length - 1;
    for (let i = 1; i <= end; i++) {
      const dt = part.t[i] - part.t[i - 1];
      if (dt > 0 && (part.d[i] - part.d[i - 1]) / dt >= 0.5) sum += dt;
    }
  });
  return sum;
}

export function storyState(route: RunRoute, progress: number) {
  const done = progress >= 1;
  const now = momentAt(route.segments, progress);
  const km = done ? route.km : now.distanceM / 1000;
  // The start, the end and private places are not in the route; their metres count at the average speed of the rest.
  const shown = (segment = Infinity, index = Infinity) => route.segments.slice(0, segment + 1)
    .reduce((sum, part, s) => sum + part.d[s === segment ? Math.min(index, part.d.length - 1) : part.d.length - 1] - part.d[0], 0);
  const moving = movingSeconds(route);
  const perMetre = moving / (shown() || 1);
  const until = (seconds: number, metres: number, covered: number) => seconds + Math.max(0, metres - covered) * perMetre;
  const seconds = done ? route.seconds
    : route.seconds * until(movingSeconds(route, now.segment, now.index), now.distanceM, shown(now.segment, now.index)) / (until(moving, route.km * 1000, shown()) || 1);
  // The average so far: the pace of one moment shows 84 minutes a kilometre at a red light.
  return { now, lines: routeLines(route.segments, now), km, seconds, pace: km >= 0.1 && seconds > 0 ? seconds / km : null };
}

/** How long following the route takes, on the page and in the video alike. */
export const REPLAY_S = 45;
/** The 3D video: the whole route, down to the runner, along the route, and back up to the whole route. */
const FLIGHT = { look: 1, dive: 2.4, run: REPLAY_S, rise: 2.4, end: 2.6 };
export const FLIGHT_S = Object.values(FLIGHT).reduce((sum, s) => sum + s, 0);
const smooth = (x: number) => { const v = Math.min(1, Math.max(0, x)); return v * v * (3 - 2 * v); };

/** time: share of the time along the route (runFlight.ts says where that is); near: 0 sees the whole route, 1 follows the runner. */
export function flightAt(second: number): { time: number; near: number } {
  const start = FLIGHT.look + FLIGHT.dive;
  const stop = start + FLIGHT.run;
  return {
    time: Math.min(1, Math.max(0, (second - start) / FLIGHT.run)),
    near: second < stop ? smooth((second - FLIGHT.look) / FLIGHT.dive) : 1 - smooth((second - stop) / FLIGHT.rise),
  };
}

/** Networks that take the video, with the page a computer can upload it on (LINE has none). */
export const NETWORKS = [
  { id: 'facebook', name: 'Facebook', upload: 'https://www.facebook.com/reels/create' },
  { id: 'instagram', name: 'Instagram', upload: 'https://www.instagram.com/' },
  { id: 'threads', name: 'Threads', upload: 'https://www.threads.com/' },
  { id: 'x', name: 'X', upload: 'https://x.com/compose/post' },
  { id: 'line', name: 'LINE', upload: undefined },
] as const;
export type NetworkId = (typeof NETWORKS)[number]['id'];

/**
 * How the file gets there. No network lets a web page attach a video for the visitor, and a shared address only shows
 * a still picture: a phone gives the file to the app, a computer saves it and opens the upload page.
 * An Instagram story can only be posted from the phone app, so there a computer shows a QR code that carries on on the phone
 * (2026-12-27). That needs a film the site has: `onSite`.
 */
export function handOver(id: NetworkId, device: { canShareFile: boolean; touch: boolean; onSite?: boolean }): { way: 'sheet' | 'download' | 'phone'; open?: string } {
  if (device.canShareFile && device.touch) return { way: 'sheet' };
  const open = NETWORKS.find(network => network.id === id)!.upload;
  return { way: id === 'instagram' && device.onSite && !device.touch ? 'phone' : 'download', open };
}

/** How long making one film may take. The cloud job that films new runs (scripts/film-runs.mjs) allows itself more. */
const PHONE_MS = 600000;
export const filmPatience = () => { try { return Number(localStorage.getItem('run-film-patience')) || PHONE_MS; } catch { return PHONE_MS; } };
/** The cloud job: nobody is waiting, so it is slow but thorough. */
export const isPatient = (patience: number) => patience > PHONE_MS;

/**
 * Whether the rest of the film would take too long. The first seconds download most of the map, so nothing is judged in
 * the first minute, and then only by the pace of the latest frames (2026-12-23: a phone on 5G was given up on after 15 s).
 * The cloud job is judged by the time used alone: coming down to the streets costs far more than the rest of the flight.
 */
export function tooSlow(taken: number[], frames: number, patience: number): boolean {
  const done = taken.length - 1;
  const spent = taken[done] - taken[0];
  if (spent > patience) return true;
  if (spent < 60000 || done < 1 || isPatient(patience)) return false;
  const recent = Math.min(done, 40);
  return spent + ((taken[done] - taken[done - recent]) / recent) * (frames - done) > patience;
}
