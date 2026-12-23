import sharp from 'sharp';
import glyphs from '../../storages/runImageGlyphs.json';
import { routeLines, validRoute, type RouteSummary, type RunRoute } from '../../scripts/home/runFlyover';
import { pictureView } from '../../scripts/home/runShare';
import defaultCard from '../../assets/run-photo-card.jpg?inline';

const SITE = 'https://tymultiverse.cc';
const tymb = () => new URL((import.meta.env.PUBLIC_TYMB_URL || '/tymb').replace(/\/$/, ''), SITE).href;
const maya = process.env.MAYA_SAWA_INTERNAL_URL || import.meta.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa';
export const RUN_ID = /^[0-9a-f-]{36}$/i;
export const RUN_IMAGE = { width: 1200, height: 630 };

async function read(path: string, mayBeMissing = false): Promise<unknown> {
  const response = await fetch(`${tymb()}/health-data/${path}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (mayBeMissing && response.status === 404) return null;
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()).data;
}

/** null when the run does not exist or is private; throws when the backend is down. `member`: shared by somebody other than the founder. */
export async function findRun(id: string): Promise<(RouteSummary & { member?: boolean }) | null> {
  if (!RUN_ID.test(id)) return null;
  const runs = await read('routes') as RouteSummary[];
  const known = runs.find(run => run.id === id);
  if (known) return known;
  const shared = await readRoute(id);
  return shared && { id: shared.id, day: shared.day, km: shared.km, seconds: shared.seconds, ascentM: shared.ascentM, member: true };
}

export async function readRoute(id: string): Promise<RunRoute | null> {
  const route = await read(`routes/${encodeURIComponent(id)}`, true);
  return validRoute(route) ? route : null;
}

export const clock = (seconds: number) => {
  const s = Math.round(seconds);
  const two = (n: number) => String(n).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
};
export const pace = (run: Pick<RouteSummary, 'km' | 'seconds'>) => clock(run.seconds / run.km);

/** Text as outlines: the server image has no fonts installed. Characters outside the small set are left out. */
function text(value: string, x: number, y: number, size: number, weight: number): string {
  const scale = size / glyphs.unitsPerEm;
  let at = 0;
  const parts = [...value].flatMap(char => {
    const glyph = (glyphs.glyphs as unknown as Record<string, [number, string]>)[char];
    if (!glyph) return [];
    const drawn = `<path transform="translate(${at} 0)" d="${glyph[1]}"/>`;
    at += glyph[0];
    return [drawn];
  });
  return `<g transform="translate(${x} ${y}) scale(${scale} ${-scale})" fill="#fff" stroke="#fff" stroke-width="${weight / scale}" stroke-linejoin="round">${parts.join('')}</g>`;
}

export function runImageSvg(route: RunRoute, overPhoto: boolean): string {
  const { width, height } = RUN_IMAGE;
  // Over a photo the route stays small in the corner, so the person is not covered.
  const view = pictureView(route, width, height, overPhoto ? { x: 975, y: 405, width: 185, height: 185 } : { x: 660, y: 90, width: 450, height: 450 });
  const path = routeLines(route.segments).map(line => 'M' + line.map(p => view.project(p).map(v => v.toFixed(1)).join(',')).join('L')).join('');
  const [first, last] = [routeLines(route.segments)[0][0], routeLines(route.segments).at(-1)!.at(-1)!].map(view.project);
  const shade = overPhoto
    ? '<linearGradient id="s"><stop offset="0" stop-color="#000" stop-opacity=".78"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>'
    : '<linearGradient id="s" x2="1" y2="1"><stop offset="0" stop-color="#131b2c"/><stop offset="1" stop-color="#2b3d5f"/></linearGradient>';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs>${shade}</defs><rect width="${width}" height="${height}" fill="url(#s)"/>
<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${path}" stroke="#000" stroke-opacity=".4" stroke-width="18"/><path d="${path}" stroke="#fc5200" stroke-width="10"/></g>
<circle cx="${first[0]}" cy="${first[1]}" r="11" fill="#fff"/><circle cx="${last[0]}" cy="${last[1]}" r="14" fill="#7ddb3c" stroke="#fff" stroke-width="4"/>
${text(route.day, 70, 120, 44, 0.6)}${text(`${route.km.toFixed(2)} km`, 66, 330, 150, 4)}${text(clock(route.seconds), 70, 440, 66, 1.6)}${text(`${pace(route)} /km`, 330, 440, 66, 1.6)}${text('TY Multiverse', 70, 560, 40, 0.8)}</svg>`;
}

/** The uploaded running photo, or else the still from the founder video. */
async function photo(): Promise<Buffer> {
  try {
    const response = await fetch(`${maya}/site-photo/run`, { signal: AbortSignal.timeout(5000) });
    if (response.ok) return Buffer.from(await response.arrayBuffer());
  } catch { /* the default below */ }
  return Buffer.from(defaultCard.slice(defaultCard.indexOf(',') + 1), 'base64');
}

/** `member`: the founder's photo does not belong behind another person's run, so the picture is plain. */
export async function runImage(route: RunRoute, member = false): Promise<Buffer> {
  if (member) return sharp(Buffer.from(runImageSvg(route, false))).png({ palette: true }).toBuffer();
  const back = await photo();
  const overlay = Buffer.from(runImageSvg(route, true));
  return sharp(back).resize(RUN_IMAGE.width, RUN_IMAGE.height, { fit: 'cover', position: 'attention' }).composite([{ input: overlay }]).png({ palette: true }).toBuffer();
}
