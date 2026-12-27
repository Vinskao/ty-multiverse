import { Map as MapLibreMap, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { BufferTarget, canEncodeVideo, CanvasSource, Mp4OutputFormat, Output } from 'mediabunny';
import { insideTaiwan, routeBounds, routeLines, turnTowards, type LngLat, type RunRoute } from './runFlyover';
import { dressMap, lineData, onPicture, runMapStyle } from './runFlyoverMap';
import { bannerAt, markText, markView, placeMarks, routeEnds, type RunMark } from './runMarks';
import { flightOf, timedMarks } from './runFlight';
import { filmPatience, FLIGHT_S, flightAt, isPatient, storyState, tooSlow } from './runShare';
import { drawEnd, drawLabel, drawMedal, drawNumbers, drawRunner, drawShade, HEIGHT, labelSize, WIDTH } from './runVideo';

const FPS = 30;
/** About 25 MB a film; the site takes 30 (maya-sawa api/run_film.py). The camera moves slowly, so this is enough. */
const BITRATE = 3_500_000;
/** The map is laid out at half size with two pixels per point, so names and lines keep their usual size. */
const SCALE = 2;
const LOAD_MS = 25000;
/** One slow tile must not stop the film: after this long the frame is taken with what has arrived. */
const FRAME_MS = 2500;
/** The cloud job has time: it waits until the picture is really complete. */
const PATIENT_FRAME_MS = 20000;
/** Medals and their words, in points of the finished picture. */
const MEDAL = 36;
const LABEL = 32;
const BANNER = 50;

const pause = (ms: number) => new Promise<void>(done => setTimeout(done, ms));

/**
 * Films the 3D flight of a run in this browser. Every frame waits for its map tiles and gets its own time stamp, so a
 * slow phone takes longer but the film never stutters. Rejects when the browser cannot do it (no WebGL, no H.264 encoder).
 */
export async function filmRun(route: RunRoute, zh: boolean, onProgress: (share: number) => void, signal: AbortSignal, marks: RunMark[] = []): Promise<File> {
  if (typeof VideoEncoder === 'undefined' || !await canEncodeVideo('avc', { width: WIDTH, height: HEIGHT, bitrate: BITRATE })) throw new Error('No H.264 encoder');
  signal.throwIfAborted();
  setWorkerUrl(workerUrl);
  const { segments } = route;
  const holder = document.createElement('div');
  holder.setAttribute('aria-hidden', 'true');
  holder.style.cssText = `position:fixed;left:-10000px;top:0;width:${WIDTH / SCALE}px;height:${HEIGHT / SCALE}px;pointer-events:none`;
  document.body.append(holder);
  const map = new MapLibreMap({ container: holder, style: runMapStyle(segments, zh), bounds: routeBounds(segments), maxPitch: 75, pixelRatio: SCALE,
    interactive: false, attributionControl: false, fadeDuration: 0 });
  let output: Output | null = null;
  try {
    await new Promise<void>((resolve, reject) => {
      setTimeout(() => reject(new Error('Map timed out')), LOAD_MS);
      map.once('style.load', () => resolve());
    });
    dressMap(map, segments, 1.6);
    for (const layer of map.getStyle().layers) if (layer.type === 'raster') map.setPaintProperty(layer.id, 'raster-fade-duration', 0);

    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d', { alpha: false })!;
    const target = new BufferTarget();
    output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
    const video = new CanvasSource(canvas, { codec: 'avc', bitrate: BITRATE });
    output.addVideoTrack(video, { frameRate: FPS });
    await output.start();

    // The numbers cover the top, so the whole route is fitted into the space under them.
    const wide = map.cameraForBounds(routeBounds(segments), { padding: { top: 330, bottom: 150, left: 85, right: 85 } })!;
    const far = { center: wide.center as { lng: number; lat: number }, zoom: wide.zoom!, pitch: 45 };
    const flight = flightOf(route, marks);
    const timed = timedMarks(flight, marks);
    const mix = (a: number, b: number, share: number) => a + (b - a) * share;
    const credit = insideTaiwan(segments) ? '影像：內政部國土測繪中心　地形：Terrain Tiles　地名與建築：© OpenMapTiles © OpenStreetMap'
      : 'Map: © OpenMapTiles © OpenStreetMap　Terrain: Terrain Tiles';
    const done = map.getSource<GeoJSONSource>('done')!;
    const frames = Math.round(FLIGHT_S * FPS);
    const total = storyState(route, 1);
    let lost = false;
    map.on('webglcontextlost', () => { lost = true; });
    const taken: number[] = [performance.now()];
    const patience = filmPatience();
    const frameMs = isPatient(patience) ? PATIENT_FRAME_MS : FRAME_MS;
    let heading: number | null = null;
    const words = timed.map(mark => ({ mark, ...markText(mark, zh) }));
    const sizes = words.map(({ mark, head, body }) => (mark.kind === 'split' ? { width: 0, height: 0 } : labelSize(ctx, head, body, LABEL)));
    const ends = routeEnds(route);
    const at = (position: LngLat) => { const p = onPicture(map, position); return p && { x: p.x * SCALE, y: p.y * SCALE }; };
    /** time: the share of the 45 seconds, as in timedMarks. */
    const drawMarks = (time: number, near: number) => {
      for (const [name, position] of Object.entries(ends)) { const p = position && at(position); if (p) drawEnd(ctx, p.x, p.y, name === 'finish'); }
      const seen = words.flatMap((word, i) => {
        const p = at(word.mark.position);
        const view = markView(word.mark, time, near);
        return p ? [{ ...word, p, view, size: sizes[i] }] : [];
      });
      const places = placeMarks(seen.map(({ p, size }) => ({ x: p.x, y: p.y - 74, ...size })), { left: 40, top: 640, right: WIDTH - 40, bottom: HEIGHT - 250 }, MEDAL);
      seen.forEach(({ badge, mark, p, view }, i) => drawMedal(ctx, places[i].x, places[i].y, p.y, MEDAL, badge, mark.record, view.size, view.opacity));
      seen.forEach(({ head, body, mark, view }, i) => { const box = places[i].label; if (box) drawLabel(ctx, box.x, box.y, head, body, LABEL, mark.record, view.label); });
      const now = near > 0 ? bannerAt(timed, time) : null;
      if (now) {
        const { head, body, mark } = words[timed.indexOf(now.mark)];
        const { height } = labelSize(ctx, head, body, BANNER);
        drawLabel(ctx, 80, HEIGHT - 260 - height, head, body, BANNER, mark.record, now.seen);
      }
    };
    for (let i = 0; i < frames; i++) {
      signal.throwIfAborted();
      if (lost) throw new Error('The phone ran out of graphics memory');
      if (tooSlow(taken, frames, patience)) throw new Error('Too slow to film');
      const { time, near } = flightAt((i / (frames - 1)) * FLIGHT_S);
      const progress = flight.progressAt(time);
      const state = storyState(route, progress);
      heading = heading === null ? state.now.bearing : turnTowards(heading, state.now.bearing, 0.05);
      const [lng, lat] = state.now.position;
      const view = flight.view(progress);
      const zoom = Math.max(far.zoom, view.zoom);
      // The runner stays in the picture on the way down: each level closer doubles whatever distance is left.
      const over = 1 - (1 - near) * 2 ** ((far.zoom - zoom) * near);
      map.jumpTo({ center: [mix(far.center.lng, lng, over), mix(far.center.lat, lat, over)], zoom: mix(far.zoom, zoom, near),
        pitch: mix(far.pitch, view.pitch, near), bearing: turnTowards(0, heading, near) });
      if (i === 0 || (progress > 0 && progress < 1) || state.km === route.km) await done.setData(lineData(progress > 0 ? routeLines(segments, state.now) : []));
      const until = performance.now() + (i === 0 ? LOAD_MS : frameMs);
      const complete = () => map.areTilesLoaded() && map.isSourceLoaded('done');
      map.redraw();
      // Waiting must not draw: on a slow machine the drawing itself kept the tiles from being unpacked (2026-12-23).
      while (!complete() && performance.now() < until) {
        while (!complete() && performance.now() < until) await pause(8);
        map.redraw();   // the finished tiles; this may ask for more
      }
      // Taken in the same task as the drawing: a WebGL canvas is empty afterwards.
      ctx.drawImage(map.getCanvas(), 0, 0, WIDTH, HEIGHT);
      drawShade(ctx);
      drawMarks(time, near);
      const runner = map.project(state.now.position);
      drawRunner(ctx, runner.x * SCALE, runner.y * SCALE, 16);
      // Networks use the first frame as the cover, so the film opens with the result and then counts up.
      drawNumbers(ctx, route, progress > 0 ? state : total, zh, credit);
      await video.add(i / FPS, 1 / FPS);
      taken.push(performance.now());
      onProgress((i + 1) / frames);
    }
    await output.finalize();
    return new File([target.buffer!], `run-${route.day}.mp4`, { type: 'video/mp4' });
  } catch (error) {
    await output?.cancel().catch(() => { /* already closed */ });
    throw error;
  } finally {
    map.remove();
    holder.remove();
  }
}
