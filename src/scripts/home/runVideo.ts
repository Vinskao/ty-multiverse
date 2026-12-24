import { formatNumber } from '../format/numbers';
import { formatSplitPace } from './runDetail';
import { insideTaiwan, routeLines, type LngLat, type RunRoute } from './runFlyover';
import { pictureView, storyState } from './runShare';

/** Story format; every network accepts it. */
export const WIDTH = 1080;
export const HEIGHT = 1920;
const INTRO_S = 0.6;
const RUN_S = 8;
const OUTRO_S = 2.4;
const TOTAL_S = INTRO_S + RUN_S + OUTRO_S;
const AERIAL = (z: number, x: number, y: number) => `https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/${z}/${y}/${x}`;
// Instagram only takes MP4; WebM is the last resort for browsers that cannot record MP4.
const TYPES = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];

export const videoType = () => (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? undefined
  : TYPES.find(type => MediaRecorder.isTypeSupported(type)));

const image = (src: string) => new Promise<HTMLImageElement | null>(resolve => {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = src;
  setTimeout(() => resolve(null), 9000);
});

const clock = (seconds: number) => {
  const s = Math.round(seconds);
  const two = (n: number) => String(n).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
};

const font = (size: number, weight = 700) => `${weight} ${size}px -apple-system, "Noto Sans TC", "PingFang TC", system-ui, sans-serif`;

/** Darkens the top and bottom so the white numbers stay readable on any picture. */
export function drawShade(ctx: CanvasRenderingContext2D) {
  for (const [from, to, y, height] of [['rgba(0,0,0,.72)', 'rgba(0,0,0,0)', 0, 760], ['rgba(0,0,0,0)', 'rgba(0,0,0,.72)', HEIGHT - 520, 520]] as const) {
    const shade = ctx.createLinearGradient(0, y, 0, y + height);
    shade.addColorStop(0, from);
    shade.addColorStop(1, to);
    ctx.fillStyle = shade;
    ctx.fillRect(0, y, WIDTH, height);
  }
}

export function drawRunner(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#7ddb3c';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
}

export function drawNumbers(ctx: CanvasRenderingContext2D, route: RunRoute, state: ReturnType<typeof storyState>, zh: boolean, credit: string) {
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.font = font(230, 800);
  const km = formatNumber(state.km, 'decimal', { digits: 2 });
  ctx.fillText(km, 80, 400);
  const after = 80 + ctx.measureText(km).width + 26;
  ctx.font = font(64);
  ctx.fillText(zh ? '公里' : 'km', after, 400);
  [[zh ? '時間' : 'Time', clock(state.seconds)], [zh ? '配速' : 'Pace', state.pace && Number.isFinite(state.pace) ? `${formatSplitPace(state.pace)} ${zh ? '/公里' : '/km'}` : '—']]
    .forEach(([name, value], i) => {
      ctx.font = font(38, 500);
      ctx.fillText(name, 80 + i * 400, 500);
      ctx.font = font(74);
      ctx.fillText(value, 80 + i * 400, 580);
    });
  ctx.font = font(46);
  ctx.fillText(route.day, 80, HEIGHT - 170);
  ctx.font = font(38, 500);
  ctx.fillText('tymultiverse.cc', 80, HEIGHT - 110);
  if (credit) { ctx.font = font(24, 400); ctx.fillText(credit, 80, HEIGHT - 60, WIDTH - 160); }
}

const GOLD = '#f5b301';
/** A pin with a round medal: gold for a personal record, white for the best of this run. */
export function drawMedal(ctx: CanvasRenderingContext2D, x: number, y: number, foot: number, radius: number, badge: string, record: boolean, scale: number, opacity: number) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = record ? GOLD : '#fff';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, foot);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, radius * scale, 0, Math.PI * 2);
  ctx.shadowColor = 'rgba(0,0,0,.5)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = record ? GOLD : '#fff';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 5;
  ctx.strokeStyle = record ? '#fff' : '#fc5200';
  ctx.stroke();
  ctx.fillStyle = '#1b1300';
  ctx.font = font(radius * 0.86 * scale, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge, x, y + 2);
  ctx.restore();
}

const PAD = 20;
const labelFonts = (size: number) => [font(size * 0.82, 700), font(size, 700)];
export function labelSize(ctx: CanvasRenderingContext2D, head: string, body: string[], size: number) {
  const [small, large] = labelFonts(size);
  ctx.font = small;
  const top = ctx.measureText(head).width;
  ctx.font = large;
  return { width: Math.max(top, ...body.map(line => ctx.measureText(line).width)) + PAD * 2, height: size * 1.3 * (body.length + 0.9) + PAD * 1.2 };
}

/** The dark plate with the words of a mark, beside its medal or as the announcement during the flight. */
export function drawLabel(ctx: CanvasRenderingContext2D, x: number, y: number, head: string, body: string[], size: number, record: boolean, opacity: number) {
  if (opacity <= 0) return;
  const { width, height } = labelSize(ctx, head, body, size);
  const [small, large] = labelFonts(size);
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = 'rgba(10,16,30,.84)';
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 18);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = small;
  ctx.fillStyle = record ? GOLD : '#ffb38a';
  ctx.fillText(head, x + PAD, y + PAD * 0.75);
  ctx.font = large;
  ctx.fillStyle = '#fff';
  body.forEach((line, i) => ctx.fillText(line, x + PAD, y + PAD * 0.75 + size * 1.3 * (i + 0.9)));
  ctx.restore();
}

/** Start: a green dot. Finish: a chequered one. */
export function drawEnd(ctx: CanvasRenderingContext2D, x: number, y: number, finish: boolean) {
  const radius = 17;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = finish ? '#fff' : '#1f9d3a';
  ctx.fill();
  if (finish) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#111';
    const cell = radius / 2;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) ctx.fillRect(x - radius + i * cell, y - radius + j * cell, cell, cell);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  ctx.restore();
}

/** Draws the parts that never change once: the owner's photo, or the aerial photo of the place, or a plain colour. */
async function background(route: RunRoute, photo: HTMLImageElement | null, view: ReturnType<typeof pictureView>) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1b2437';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  let credit = '';
  if (photo) {
    const scale = Math.max(WIDTH / photo.width, HEIGHT / photo.height);
    ctx.drawImage(photo, (WIDTH - photo.width * scale) / 2, (HEIGHT - photo.height * scale) / 2, photo.width * scale, photo.height * scale);
  } else if (insideTaiwan(route.segments)) {
    const tiles = await Promise.all(view.tiles.map(async tile => ({ tile, img: await image(AERIAL(tile.z, tile.x, tile.y)) })));
    for (const { tile, img } of tiles) if (img) ctx.drawImage(img, tile.at[0], tile.at[1], tile.size + 1, tile.size + 1);
    if (tiles.some(t => t.img)) credit = '影像：內政部國土測繪中心';
    ctx.fillStyle = 'rgba(8,14,26,.38)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
  drawShade(ctx);
  return { canvas, credit };
}

/** Records the run as a short vertical video in this browser: nothing is uploaded. */
export async function recordRunVideo(route: RunRoute, photoUrl: string | null, zh: boolean, onProgress: (share: number) => void, signal?: AbortSignal): Promise<File> {
  const type = videoType();
  if (!type) throw new Error('Video recording is not supported');
  const photo = photoUrl ? await image(photoUrl) : null;
  // With a photo the route stays small in the lower part, so the runner is not covered.
  const view = pictureView(route, WIDTH, HEIGHT, photo ? { x: 560, y: 1240, width: 430, height: 430 } : { x: 130, y: 700, width: 820, height: 860 });
  const { canvas: still, credit } = await background(route, photo, view);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const line = (points: LngLat[][], colour: string, width: number) => {
    ctx.beginPath();
    for (const part of points) part.forEach((p, i) => { const [x, y] = view.project(p); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const whole = routeLines(route.segments);
  const total = storyState(route, 1);
  const draw = (second: number) => {
    const progress = Math.min(1, Math.max(0, (second - INTRO_S) / RUN_S));
    const state = storyState(route, progress);
    ctx.drawImage(still, 0, 0);
    const thick = photo ? 9 : 13;
    line(whole, 'rgba(0,0,0,.45)', thick + 6);
    line(whole, 'rgba(255,255,255,.65)', thick - 3);
    line(state.lines, '#fc5200', thick);
    const [x, y] = view.project(state.now.position);
    drawRunner(ctx, x, y, thick * 1.5);
    drawNumbers(ctx, route, progress > 0 ? state : total, zh, credit);   // the first frame is the cover: show the result
  };
  draw(0);
  const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 7_000_000 });
  const parts: Blob[] = [];
  recorder.ondataavailable = event => { if (event.data.size) parts.push(event.data); };
  const stopped = new Promise<void>((resolve, reject) => { recorder.onstop = () => resolve(); recorder.onerror = () => reject(new Error('Recording failed')); });
  recorder.start(1000);
  // Hidden pages stop drawing, so time only counts while frames are drawn.
  await new Promise<void>(resolve => {
    let second = 0;
    let last = performance.now();
    const step = (now: number) => {
      second += Math.min(0.1, (now - last) / 1000);
      last = now;
      draw(second);
      onProgress(Math.min(1, second / TOTAL_S));
      if (second < TOTAL_S && !signal?.aborted) requestAnimationFrame(step); else resolve();
    };
    requestAnimationFrame(step);
  });
  recorder.stop();
  await stopped;
  signal?.throwIfAborted();
  const mime = type.split(';')[0];
  return new File(parts, `run-${route.day}.${mime.endsWith('mp4') ? 'mp4' : 'webm'}`, { type: mime });
}

/** Turns any picture the phone can open into an upright JPEG of at most 1920 px. */
export async function photoToJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('Unreadable photo'))), 'image/jpeg', 0.85));
}
