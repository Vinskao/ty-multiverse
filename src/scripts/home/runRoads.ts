// Names of the roads a run follows, read from the same free map tiles the 3D map uses for its place names.
import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
import type { LngLat } from './runFlyover';
import { roadOf, type RoadLine, type RunMark } from './runMarks';

const TILES = 'https://tiles.openfreemap.org/planet';
const ZOOM = 14;
/** A run stays within a few tiles; this only stops a very long tour from downloading half a country. */
const MOST_TILES = 12;

const tileOf = ([lon, lat]: LngLat): [number, number] => {
  const s = Math.sin((lat * Math.PI) / 180);
  return [Math.floor((lon / 360 + 0.5) * 2 ** ZOOM), Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 2 ** ZOOM)];
};

export function roadLines(tile: ArrayBuffer, x: number, y: number): RoadLine[] {
  const layer = new VectorTile(new PbfReader(new Uint8Array(tile))).layers.transportation_name;
  const lines: RoadLine[] = [];
  for (let i = 0; layer && i < layer.length; i++) {
    const feature = layer.feature(i);
    const { name, 'name:en': en, class: kind } = feature.properties as Record<string, string | undefined>;
    if (!name || kind === 'motorway') continue;
    const { geometry } = feature.toGeoJSON(x, y, ZOOM);
    const parts = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.type === 'MultiLineString' ? geometry.coordinates : [];
    for (const points of parts) lines.push({ zh: name, en: en || (/^[\x20-\x7e]+$/.test(name) ? name : null), points: points as LngLat[] });
  }
  return lines;
}

/** The marks with the names of their roads; without an answer they simply stay without a name. */
export async function nameRoads(marks: RunMark[]): Promise<RunMark[]> {
  const wanted = new Map(marks.flatMap(mark => mark.path).map(p => { const tile = tileOf(p); return [tile.join('/'), tile] as const; }));
  if (!wanted.size || wanted.size > MOST_TILES) return marks;
  try {
    const signal = AbortSignal.timeout(15000);
    const { tiles: [address] } = await (await fetch(TILES, { signal })).json();
    const roads = (await Promise.all([...wanted.values()].map(async ([x, y]) => {
      const answer = await fetch(address.replace('{z}', String(ZOOM)).replace('{x}', String(x)).replace('{y}', String(y)), { signal });
      if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
      return roadLines(await answer.arrayBuffer(), x, y);
    }))).flat();
    return marks.map(mark => ({ ...mark, road: roadOf(mark.path, roads) }));
  } catch (error) {
    console.warn('Road names unavailable', error);
    return marks;
  }
}
