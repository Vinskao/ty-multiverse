import { createFlyoverMap, type FlyoverMap } from './runFlyoverMap';
import { formatSplitPace } from './runDetail';
import { momentAt, validRoute, type RunRoute } from './runFlyover';

/** Page used only by scripts/render-run-video.mjs: a still camera on the map that the recorder steps one frame at a time. */
const TURN_PER_FRAME = 0.06;
const el = (id: string) => document.getElementById(id)!;

function numbers(route: RunRoute, progress: number, whole: boolean) {
  const now = momentAt(route.segments, progress);
  const hasHeight = route.segments.some(s => s.alt.some(a => a !== null));
  const pace = whole ? route.seconds / route.km : now.paceS;
  const height = whole ? route.ascentM : now.altitudeM;
  const rows: string[][] = [[whole ? '平均配速' : '配速', pace === null || !Number.isFinite(pace) ? '—' : formatSplitPace(pace), '/公里']];
  if (height !== null && (whole || hasHeight)) rows.push([whole ? '爬升' : '海拔', String(Math.round(height)), '公尺']);
  rows.push([whole ? '總距離' : '距離', (whole ? route.km : now.distanceM / 1000).toFixed(1), '公里']);
  const stats = el('stats');
  stats.style.setProperty('--columns', String(rows.length));
  stats.replaceChildren(...rows.map(texts => {
    const item = document.createElement('div');
    texts.forEach((text, i) => { const part = document.createElement(i ? 'dd' : 'dt'); part.textContent = text; item.append(part); });
    return item;
  }));
}

async function start() {
  const id = new URLSearchParams(location.search).get('id') ?? '';
  const response = await fetch(`${import.meta.env.PUBLIC_TYMB_URL}/health-data/routes/${encodeURIComponent(id)}`);
  const route = (await response.json()).data;
  if (!validRoute(route)) throw new Error('Unreadable route');
  el('day').textContent = route.day;
  const map: FlyoverMap = await createFlyoverMap(el('map'), route.segments, true);
  return {
    day: route.day, km: route.km,
    async frame(progress: number, mode: 'overview' | 'flight') {
      if (mode === 'overview') {
        map.show(momentAt(route.segments, 1), false);
        map.overview(false);
        numbers(route, 1, true);
      } else {
        map.show(momentAt(route.segments, progress), true, TURN_PER_FRAME);
        numbers(route, progress, false);
      }
      await map.settle();
    },
  };
}

(window as any).__renderRun = start();
