import 'maplibre-gl/dist/maplibre-gl.css';
import { Map as MapLibreMap, Marker, setWorkerUrl, type GeoJSONSource, type StyleSpecification } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { insideTaiwan, routeBounds, routeLines, turnTowards, type LngLat, type Moment, type RouteSegment } from './runFlyover';

/** Free sources without a key; swap them here. All of them require attribution. */
const AERIAL = 'https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/{z}/{y}/{x}';
const ELEVATION = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const OPEN_MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
// The worker is a separate download; on a slow line 20 s was not enough and visitors got the flat drawing (2026-12-23).
const LOAD_TIMEOUT_MS = 45000;

export const runMapStyle = (segments: RouteSegment[], zh: boolean) => (insideTaiwan(segments) ? taiwanStyle(zh) : OPEN_MAP_STYLE);

const taiwanStyle = (zh: boolean): StyleSpecification => ({
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    aerial: { type: 'raster', tiles: [AERIAL], tileSize: 256, maxzoom: 19, attribution: '<a href="https://maps.nlsc.gov.tw/">內政部國土測繪中心</a>' },
    names: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
  },
  layers: [
    { id: 'ground', type: 'background', paint: { 'background-color': '#26334d' } },
    { id: 'aerial', type: 'raster', source: 'aerial' },
    ...(['place', 'park', 'mountain_peak'] as const).map(layer => ({
      id: `names-${layer}`, type: 'symbol' as const, source: 'names', 'source-layer': layer,
      layout: {
        'text-field': (zh ? ['coalesce', ['get', 'name'], ['get', 'name:en']] : ['coalesce', ['get', 'name:en'], ['get', 'name']]) as any,
        'text-font': ['Noto Sans Regular'], 'text-size': layer === 'place' ? 14 : 12,
      },
      paint: { 'text-color': layer === 'park' ? '#b8f0a0' : '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.65)', 'text-halo-width': 1.4 },
    })),
  ],
});

export const lineData = (lines: LngLat[][]) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'MultiLineString' as const, coordinates: lines } });

/** Hills, sky and the two route lines; the page and the video (runFilm.ts) show the same scene. */
export function dressMap(map: MapLibreMap, segments: RouteSegment[], width = 1) {
  // Zoom 11 (about 70 m per pixel) keeps the hills; finer tiles include buildings, whose bumps hide parts of the route.
  map.addSource('elevation', { type: 'raster-dem', tiles: [ELEVATION], encoding: 'terrarium', tileSize: 256, maxzoom: 11,
    attribution: '<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain Tiles</a>' });
  map.setTerrain({ source: 'elevation', exaggeration: 1.2 });
  map.setSky({ 'sky-color': '#26406e', 'horizon-color': '#a9c4e4', 'fog-color': '#c5d5e8', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.85 });
  map.addSource('route', { type: 'geojson', data: lineData(routeLines(segments)) });
  map.addSource('done', { type: 'geojson', data: lineData([]) });
  const round = { 'line-cap': 'round' as const, 'line-join': 'round' as const };
  map.addLayer({ id: 'route', type: 'line', source: 'route', layout: round, paint: { 'line-color': '#ffffff', 'line-width': 4 * width, 'line-opacity': 0.55 } });
  map.addLayer({ id: 'done', type: 'line', source: 'done', layout: round, paint: { 'line-color': '#fc5200', 'line-width': 5 * width } });
}

export type FlyoverMap = {
  /** follow: the next frame of a replay (the camera turns gently); otherwise a jump. */
  show: (moment: Moment, follow: boolean, turn?: number) => void;
  /** The whole route; animate = false jumps there at once (the first view of a card). */
  overview: (animate?: boolean) => void;
  destroy: () => void;
};

/** light: fewer pixels, for a second try on a phone short of graphics memory. Builds the 3D map; rejects when WebGL is missing or the style cannot load, so the caller can draw the flat route instead. */
export function createFlyoverMap(container: HTMLElement, segments: RouteSegment[], zh: boolean, light = false): Promise<FlyoverMap> {
  setWorkerUrl(workerUrl);
  const bounds = routeBounds(segments);
  const map = new MapLibreMap({
    container, style: runMapStyle(segments, zh),
    bounds, fitBoundsOptions: { padding: 50 }, maxPitch: 75, pixelRatio: light ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    attributionControl: { compact: true }, cooperativeGestures: true,
    locale: zh ? {
      'CooperativeGesturesHandler.WindowsHelpText': '按住 Ctrl 並捲動可縮放地圖',
      'CooperativeGesturesHandler.MacHelpText': '按住 ⌘ 並捲動可縮放地圖',
      'CooperativeGesturesHandler.MobileHelpText': '用兩指移動地圖',
    } : undefined,
  });
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { map.remove(); reject(new Error('Map timed out')); }, LOAD_TIMEOUT_MS);
    // The style is ready before the tiles, so one slow tile server cannot block the replay.
    map.once('style.load', () => {
      clearTimeout(timer);
      dressMap(map, segments);
      const dot = document.createElement('span');
      dot.className = 'rf-dot';
      const runner = new Marker({ element: dot }).setLngLat([segments[0].lon[0], segments[0].lat[0]]).addTo(map);
      let bearing = 0;
      let lineDrawn = 0;
      resolve({
        show(moment, follow, turn = 0.03) {
          runner.setLngLat(moment.position);
          const now = performance.now();
          if (!follow || now - lineDrawn > 100) {
            lineDrawn = now;
            map.getSource<GeoJSONSource>('done')?.setData(lineData(routeLines(segments, moment)));
          }
          bearing = follow ? turnTowards(bearing, moment.bearing, turn) : moment.bearing;
          map.jumpTo({ center: moment.position, bearing, pitch: 62, zoom: 15.6 });
        },
        overview(animate = true) { map.fitBounds(bounds, { padding: 60, pitch: 50, bearing: 0, duration: animate ? 2500 : 0 }); },
        destroy() { map.remove(); },
      });
    });
  });
}
