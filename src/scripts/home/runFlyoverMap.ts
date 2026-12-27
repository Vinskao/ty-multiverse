import 'maplibre-gl/dist/maplibre-gl.css';
import { Map as MapLibreMap, Marker, setWorkerUrl, type GeoJSONSource, type StyleSpecification } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { insideTaiwan, routeBounds, routeLines, turnTowards, type LngLat, type Moment, type RouteSegment, type RunRoute } from './runFlyover';
import type { Flight } from './runFlight';
import { bannerAt, markText, markView, placeMarks, routeEnds, type RunMark } from './runMarks';

/** Free sources without a key; swap them here. All of them require attribution. */
const AERIAL = 'https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/{z}/{y}/{x}';
const ELEVATION = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const OPEN_MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
// The worker is a separate download; on a slow line 20 s was not enough and visitors got the flat drawing (2026-12-23).
const LOAD_TIMEOUT_MS = 45000;

/** The numbers cover the top of the map. */
const ROOM = { top: 130, bottom: 60, left: 50, right: 50 };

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
  // Houses with their height, where the map knows it; they grow out of the photo as the camera comes down (2026-12-27).
  if (map.getSource('names')) map.addLayer({ id: 'houses', type: 'fill-extrusion', source: 'names', 'source-layer': 'building', minzoom: 15,
    filter: ['!=', ['get', 'hide_3d'], true],
    paint: {
      'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 5], 4, '#d8cbb6', 20, '#efe8dc', 60, '#dfe6ee'],
      'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 15.2, 0, 16.2, ['coalesce', ['get', 'render_height'], 5]],
      'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'], 15.2, 0, 16.2, ['coalesce', ['get', 'render_min_height'], 0]],
      'fill-extrusion-opacity': 0.66,
    } });
  map.addSource('route', { type: 'geojson', data: lineData(routeLines(segments)) });
  map.addSource('done', { type: 'geojson', data: lineData([]) });
  const round = { 'line-cap': 'round' as const, 'line-join': 'round' as const };
  map.addLayer({ id: 'route', type: 'line', source: 'route', layout: round, paint: { 'line-color': '#ffffff', 'line-width': 4 * width, 'line-opacity': 0.55 } });
  map.addLayer({ id: 'done', type: 'line', source: 'done', layout: round, paint: { 'line-color': '#fc5200', 'line-width': 5 * width } });
  // Which way the run went; laps would otherwise be impossible to read.
  if (!map.hasImage('onward')) map.addImage('onward', arrow(), { pixelRatio: 2 });
  map.addLayer({ id: 'onward', type: 'symbol', source: 'route', layout: { 'symbol-placement': 'line', 'symbol-spacing': 110, 'icon-image': 'onward', 'icon-size': 0.8 * width, 'icon-padding': 6 } });
}

/** A small white arrow head pointing right, the direction of the line. */
function arrow(): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.beginPath();
  ctx.moveTo(10, 6); ctx.lineTo(22, 16); ctx.lineTo(10, 26);
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 9; ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.stroke();
  return ctx.getImageData(0, 0, 32, 32);
}

/** Where a place is on the picture; null when it lies behind the camera, where projecting it gives a mirrored point. */
export function onPicture(map: MapLibreMap, [lng, lat]: LngLat): { x: number; y: number } | null {
  const { lng: lng0, lat: lat0 } = map.getCenter();
  const pixels = (512 * 2 ** map.getZoom()) / 360;
  const turn = (map.getBearing() * Math.PI) / 180;
  const ahead = (lng - lng0) * pixels * Math.sin(turn) + ((lat - lat0) / Math.cos((lat0 * Math.PI) / 180)) * pixels * Math.cos(turn);
  if (ahead < -map.getContainer().clientHeight) return null;
  const { x, y } = map.project([lng, lat]);
  return { x, y };
}

/** Medals, labels, start and finish over the map, moved with every picture the map draws. */
function markLayer(map: MapLibreMap, container: HTMLElement, route: RunRoute, zh: boolean) {
  const make = (className: string, parent: HTMLElement, text = '') => {
    const el = document.createElement('div');
    el.className = className;
    el.textContent = text;
    parent.append(el);
    return el;
  };
  const layer = make('rf-marks', container);
  const ends = Object.entries(routeEnds(route)).flatMap(([name, position]) => (position ? [{ position, el: make(`rf-end rf-end-${name}`, layer) }] : []));
  const banner = make('rf-banner', layer);
  banner.setAttribute('aria-hidden', 'true');
  let items: { mark: RunMark; medal: HTMLElement; stem: HTMLElement; label: HTMLElement; width: number; height: number }[] = [];
  let said: RunMark | null = null;
  let progress = 1;
  let near = 0;
  const RADIUS = 14;
  const STEM = 26;
  const place = (el: HTMLElement, x: number, y: number) => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
  const draw = () => {
    for (const { position, el } of ends) {
      const p = onPicture(map, position);
      el.hidden = !p;
      if (p) place(el, p.x, p.y);
    }
    const seen = items.map(item => ({ item, p: onPicture(map, item.mark.position), view: markView(item.mark, progress, near) }));
    const drawn = seen.filter(({ p }) => p);
    const spots = placeMarks(drawn.map(({ item, p }) => ({ x: p!.x, y: p!.y - STEM, width: item.width, height: item.height })),
      { left: 8, top: 96, right: container.clientWidth - 8, bottom: container.clientHeight - 30 }, RADIUS);
    for (const { item } of seen) item.medal.hidden = item.stem.hidden = item.label.hidden = true;
    drawn.forEach(({ item, p, view }, i) => {
      const { x, y, label } = spots[i];
      item.medal.hidden = item.stem.hidden = false;
      place(item.medal, x, y);
      // In the same transform, after the move: as a property of its own, scale would shrink the distance too.
      item.medal.style.transform += ` scale(${view.size.toFixed(3)})`;
      item.medal.style.opacity = item.stem.style.opacity = view.opacity.toFixed(2);
      place(item.stem, x, y);
      item.stem.style.height = `${p!.y - y}px`;
      item.label.hidden = !label || !view.label;
      if (label) place(item.label, label.x, label.y);
    });
    const now = near ? bannerAt(items.map(item => item.mark), progress) : null;
    banner.style.opacity = String(now?.seen ?? 0);
    if (now && now.mark !== said) {
      said = now.mark;
      const { head, body } = markText(now.mark, zh);
      banner.classList.toggle('is-record', now.mark.record);
      banner.replaceChildren();
      make('rf-mark-head', banner, head);
      body.forEach(line => make('', banner, line));
    }
  };
  map.on('render', draw);
  return {
    set(marks: RunMark[], chinese: boolean) {
      zh = chinese;
      said = null;
      for (const { medal, stem, label } of items) { medal.remove(); stem.remove(); label.remove(); }
      items = marks.map(mark => {
        const { badge, head, body } = markText(mark, zh);
        const record = mark.record ? ' is-record' : '';
        const stem = make(`rf-stem${record}`, layer);
        const medal = make(`rf-medal${record}`, layer, badge);
        medal.setAttribute('aria-hidden', 'true');
        const label = make(`rf-label${record}`, layer);
        make('rf-mark-head', label, head);
        body.forEach(line => make('', label, line));
        // A distance needs no label: its medal says it already.
        return { mark, medal, stem, label, width: mark.kind === 'split' ? 0 : label.offsetWidth, height: label.offsetHeight };
      });
      draw();
    },
    at(share: number, close: number) { progress = share; near = close; },
  };
}

export type FlyoverMap = {
  /** follow: the next frame of a replay (the camera turns gently); otherwise a jump. time: share of the replay, as in timedMarks. */
  show: (moment: Moment, follow: boolean, time?: number, view?: ReturnType<Flight['view']>) => void;
  /** Medals and fastest stretches; the flat drawing has none. */
  mark?: (marks: RunMark[], zh: boolean) => void;
  /** The whole route; animate = false jumps there at once (the first view of a card). */
  overview: (animate?: boolean) => void;
  destroy: () => void;
};

/** light: fewer pixels, for a second try on a phone short of graphics memory. Builds the 3D map; rejects when WebGL is missing or the style cannot load, so the caller can draw the flat route instead. */
export function createFlyoverMap(container: HTMLElement, route: RunRoute, zh: boolean, light = false): Promise<FlyoverMap> {
  setWorkerUrl(workerUrl);
  const { segments } = route;
  const bounds = routeBounds(segments);
  const map = new MapLibreMap({
    container, style: runMapStyle(segments, zh),
    bounds, fitBoundsOptions: { padding: ROOM }, maxPitch: 75, pixelRatio: light ? 1 : Math.min(window.devicePixelRatio || 1, 2),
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
      const marks = markLayer(map, container, route, zh);
      let bearing = 0;
      let lineDrawn = 0;
      resolve({
        show(moment, follow, time = 1, view = { zoom: 15.6, pitch: 62 }) {
          marks.at(time, 1);
          runner.setLngLat(moment.position);
          const now = performance.now();
          if (!follow || now - lineDrawn > 100) {
            lineDrawn = now;
            map.getSource<GeoJSONSource>('done')?.setData(lineData(routeLines(segments, moment)));
          }
          bearing = follow ? turnTowards(bearing, moment.bearing, 0.03) : moment.bearing;
          map.jumpTo({ center: moment.position, bearing, ...view });
        },
        overview(animate = true) { marks.at(1, 0); map.fitBounds(bounds, { padding: ROOM, pitch: 50, bearing: 0, duration: animate ? 2500 : 0 }); },
        mark: marks.set,
        destroy() { map.remove(); },
      });
    });
  });
}
