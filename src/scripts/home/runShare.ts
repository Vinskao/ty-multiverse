import { momentAt, routeBounds, routeLines, type LngLat, type RunRoute } from './runFlyover';

/** One address per run, so a shared link opens (and previews) that run: src/pages/run/[id].astro. */
export const runPath = (id: string) => `/run/${encodeURIComponent(id)}`;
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
  return {
    now, lines: routeLines(route.segments, now),
    km: done ? route.km : now.distanceM / 1000,
    seconds: done ? route.seconds : route.seconds * movingSeconds(route, now.segment, now.index) / (movingSeconds(route) || 1),
    pace: done ? route.seconds / route.km : now.paceS,
  };
}
