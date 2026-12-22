import { formatNumber } from '../format/numbers';
import { formatSplitPace } from './runDetail';
import { flatProjection, momentAt, routeLines, validRoute, type Moment, type RouteSummary, type RunRoute } from './runFlyover';
import type { FlyoverMap } from './runFlyoverMap';

type Lang = 'zh' | 'en';
export type FlyoverDeps = {
  fetch: typeof fetch;
  lang: () => Lang;
  onLang: (callback: () => void) => void;
  map: (container: HTMLElement, route: RunRoute, zh: boolean) => Promise<FlyoverMap>;
  /** The visitor asked for less motion: show the route, but do not start the replay. */
  calm: () => boolean;
};
const appLang = () => (window as any).AppLang;
const defaults: FlyoverDeps = {
  fetch: (...args) => fetch(...args),
  lang: () => (appLang()?.get() === 'zh' ? 'zh' : 'en'),
  onLang: callback => { appLang()?.onChange(callback); },
  // The map code is only downloaded when a route is opened.
  map: async (container, route, zh) => (await import('./runFlyoverMap')).createFlyoverMap(container, route.segments, zh),
  calm: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
};
const REPLAY_MS = 45000;
const SPEEDS = [1, 2, 4];

/** Without WebGL: the same replay on a flat drawing. */
function flatMap(container: HTMLElement, route: RunRoute): FlyoverMap {
  const ns = 'http://www.w3.org/2000/svg';
  const project = flatProjection(route.segments, 400, 40);
  const path = (moment?: Moment) =>
    routeLines(route.segments, moment).map(line => 'M' + line.map(p => project(p).map(v => v.toFixed(1)).join(',')).join('L')).join('');
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 400 400');
  svg.setAttribute('class', 'rf-flat');
  const add = (tag: string, attrs: Record<string, string>) => {
    const el = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    svg.append(el);
    return el;
  };
  add('path', { d: path(), class: 'rf-flat-route' });
  const done = add('path', { d: '', class: 'rf-flat-done' });
  const dot = add('circle', { r: '7', class: 'rf-flat-dot' });
  container.replaceChildren(svg);
  return {
    show(moment) {
      done.setAttribute('d', path(moment));
      const [x, y] = project(moment.position);
      dot.setAttribute('cx', String(x));
      dot.setAttribute('cy', String(y));
    },
    overview() {},
    destroy() { container.replaceChildren(); },
  };
}

/** Wires the collapsed "route replay" block. Nothing is requested before it is opened, and closing it frees the map. */
export function initRunFlyover(root: ParentNode = document, base: string = import.meta.env.PUBLIC_TYMB_URL, deps: FlyoverDeps = defaults): void {
  const box = root.querySelector<HTMLDetailsElement>('[data-run-flyover]');
  if (!box || !base || box.dataset.bound) return;
  box.dataset.bound = 'true';
  const part = <T extends HTMLElement = HTMLElement>(name: string) => box.querySelector<T>(`[data-rf-${name}]`)!;
  const status = part('status');
  const stage = part('stage');
  const canvas = part('map');
  const controls = part('controls');
  const pick = part<HTMLSelectElement>('pick');
  const play = part<HTMLButtonElement>('play');
  const speed = part<HTMLButtonElement>('speed');
  const seek = part<HTMLInputElement>('seek');
  const stats = part('stats');

  let runs: RouteSummary[] = [];
  let selected = '';
  let route: RunRoute | null = null;
  let map: FlyoverMap | null = null;
  let progress = 0;
  let playing = false;
  let rate = SPEEDS[0];
  let frame = 0;
  let last = 0;
  let onScreen = true;
  /** Changes on every opening, closing and choice, so a late answer for an earlier run is dropped. */
  let ticket = 0;
  let message: 'loading' | 'empty' | 'failed' | 'flat' | '' = '';
  const t = (zh: string, en: string) => (deps.lang() === 'zh' ? zh : en);

  const label = () => {
    status.textContent = {
      '': '',
      loading: t('載入路線中…', 'Loading the route…'),
      empty: t('還沒有可以回放的路線。', 'No route to replay yet.'),
      failed: t('路線暫時無法載入，請收合後再展開。', 'The route could not be loaded. Close and reopen this section.'),
      flat: t('這個瀏覽器無法顯示 3D 地圖，改用平面路線。', 'The 3D map is not available here, so the route is drawn flat.'),
    }[message];
    status.hidden = !message;
    status.setAttribute('aria-busy', String(message === 'loading'));
    part('pick-label').textContent = t('選擇跑步', 'Choose a run');
    play.textContent = playing ? t('暫停', 'Pause') : progress >= 1 ? t('重播', 'Replay') : t('播放', 'Play');
    speed.textContent = `${rate}×`;
    speed.setAttribute('aria-label', t(`播放速度 ${rate} 倍`, `Playback speed ${rate}×`));
    seek.setAttribute('aria-label', t('播放進度', 'Replay position'));
    canvas.setAttribute('aria-label', t('跑步路線地圖', 'Map of the run'));
    for (const button of [play, speed, seek]) button.disabled = !route;
  };

  const numbers = () => {
    if (!route) return;
    const whole = !playing && (progress <= 0 || progress >= 1);
    const now = momentAt(route.segments, progress);
    const pace = whole ? route.seconds / route.km : now.paceS;
    const height = whole ? route.ascentM : now.altitudeM;
    const rows = [
      [whole ? t('平均配速', 'Average pace') : t('配速', 'Pace'), pace === null || !Number.isFinite(pace) ? '—' : formatSplitPace(pace), t('/公里', '/km')],
      [whole ? t('爬升', 'Climb') : t('海拔', 'Elevation'), height === null ? '—' : String(Math.round(height)), t('公尺', 'm')],
      [whole ? t('總距離', 'Distance') : t('距離', 'Distance'), (whole ? route.km : now.distanceM / 1000).toFixed(1), t('公里', 'km')],
    ];
    stats.replaceChildren(...rows.map(texts => {
      const item = document.createElement('div');
      texts.forEach((text, i) => {
        const el = document.createElement(i ? 'dd' : 'dt');
        el.textContent = text;
        item.append(el);
      });
      return item;
    }));
  };

  const draw = (follow: boolean) => {
    if (!route) return;
    map?.show(momentAt(route.segments, progress), follow);
    seek.value = String(Math.round(progress * 1000));
    numbers();
  };
  const stop = () => {
    playing = false;
    cancelAnimationFrame(frame);
  };
  const tick = (now: number) => {
    if (!playing) return;
    // A map scrolled out of view waits instead of draining the battery (a hidden tab gets no frames at all).
    if (onScreen) {
      progress = Math.min(1, progress + (Math.min(100, now - last) * rate) / REPLAY_MS);
      if (progress >= 1) stop();
      draw(playing);
      if (!playing) {
        map?.overview();
        label();
        return;
      }
    }
    last = now;
    frame = requestAnimationFrame(tick);
  };
  const start = () => {
    if (!route || playing) return;
    if (progress >= 1) progress = 0;
    playing = true;
    last = performance.now();
    draw(false);
    frame = requestAnimationFrame(tick);
    label();
  };

  const close = () => {
    ticket++;
    stop();
    map?.destroy();
    map = null;
    route = null;
    progress = 0;
    message = '';
    stage.hidden = true;
  };
  const get = async (path: string) => {
    const response = await deps.fetch(`${base}/health-data/${path}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()).data;
  };
  /** Runs one loading step; a failure is shown unless something newer has replaced it. */
  const load = async (work: (current: () => boolean) => Promise<void>) => {
    close();
    const mine = ticket;
    const current = () => mine === ticket;
    message = 'loading';
    label();
    try {
      await work(current);
    } catch (error) {
      if (!current()) return;
      console.warn('Run route failed', error);
      close();
      message = 'failed';
      label();
      return;
    }
    if (current()) label();
  };
  const showRun = async (current: () => boolean) => {
    const loaded = await get(`routes/${selected}`);
    if (!current()) return;
    if (!validRoute(loaded)) throw new Error('Unreadable route');
    stage.hidden = false;
    let made: FlyoverMap;
    let flat = false;
    try {
      made = await deps.map(canvas, loaded, deps.lang() === 'zh');
    } catch (error) {
      if (!current()) return;
      console.warn('3D map unavailable', error);
      flat = true;
      made = flatMap(canvas, loaded);
    }
    if (!current()) { made.destroy(); return; }
    route = loaded;
    map = made;
    message = flat ? 'flat' : '';
    draw(false);
    if (!deps.calm()) start();
  };
  const open = () => load(async current => {
    const list = await get('routes') as RouteSummary[];
    if (!current()) return;
    runs = list;
    controls.hidden = !runs.length;
    if (!runs.length) { message = 'empty'; return; }
    selected = runs[0].id;
    pick.replaceChildren(...runs.map(run => {
      const option = document.createElement('option');
      option.value = run.id;
      option.textContent = `${run.day} · ${formatNumber(run.km, 'decimal')} km`;
      return option;
    }));
    pick.value = selected;
    await showRun(current);
  });

  box.addEventListener('toggle', () => {
    if (box.open) void open();
    else close();
  });
  pick.addEventListener('change', () => { selected = pick.value; void load(showRun); });
  play.addEventListener('click', () => {
    if (!playing) { start(); return; }
    stop();
    label();
    numbers();
  });
  speed.addEventListener('click', () => { rate = SPEEDS[(SPEEDS.indexOf(rate) + 1) % SPEEDS.length]; label(); });
  seek.addEventListener('input', () => { stop(); progress = Number(seek.value) / 1000; draw(false); label(); });
  if (typeof IntersectionObserver !== 'undefined') {
    new IntersectionObserver(entries => { onScreen = entries[entries.length - 1].isIntersecting; }).observe(stage);
  }
  document.addEventListener('astro:before-swap', close, { once: true });
  deps.onLang(() => { label(); numbers(); });
  label();
  if (box.open) void open();
}
