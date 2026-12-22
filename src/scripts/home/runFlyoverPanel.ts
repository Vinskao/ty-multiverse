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
  /** The visitor asked for less motion: the route stays still and can be replayed with the button. */
  calm: () => boolean;
};
const appLang = () => (window as any).AppLang;
const defaults: FlyoverDeps = {
  fetch: (...args) => fetch(...args),
  lang: () => (appLang()?.get() === 'zh' ? 'zh' : 'en'),
  onLang: callback => { appLang()?.onChange(callback); },
  // The map code is only downloaded when the first card comes into view.
  map: async (container, route, zh) => (await import('./runFlyoverMap')).createFlyoverMap(container, route.segments, zh),
  calm: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
};

const SHARE_NETWORKS: [string, (url: string, text: string) => string][] = [
  ['Facebook', url => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`],
  ['Threads', (url, text) => `https://www.threads.net/intent/post?text=${encodeURIComponent(`${text} ${url}`)}`],
  ['LINE', url => `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}`],
  ['X', (url, text) => `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`],
];

const duration = (seconds: number) => {
  const whole = Math.round(seconds);
  const [h, m, s] = [Math.floor(whole / 3600), Math.floor((whole % 3600) / 60), whole % 60];
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s).padStart(2, '0')}`;
};

/** Without WebGL: draw the same route on a flat surface. */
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
    settle: async () => {},
    destroy() { container.replaceChildren(); },
  };
}

/** The flight over a whole run lasts this long; the finished route is shown for a moment before it starts. */
const REPLAY_MS = 45000;
const OVERVIEW_MS = 1400;

type Card = { el: HTMLElement; open: () => Promise<void>; close: () => void; relabel: () => void };

/**
 * One card per run on the home page. The list is requested on load; a card's route and map only when the card
 * comes into view, and the map is freed again when it leaves, so a long list never holds many WebGL contexts.
 */
export function initRunFlyover(root: ParentNode = document, base: string = import.meta.env.PUBLIC_TYMB_URL, deps: FlyoverDeps = defaults): void {
  const box = root.querySelector<HTMLElement>('[data-run-flyover]');
  if (!box || !base || box.dataset.bound) return;
  box.dataset.bound = 'true';
  const status = box.querySelector<HTMLElement>('[data-rf-status]')!;
  const list = box.querySelector<HTMLElement>('[data-rf-cards]')!;
  const t = (zh: string, en: string) => (deps.lang() === 'zh' ? zh : en);
  const cards = new Map<Element, Card>();
  /** Every run after the newest sits in one folded group under it; nothing in it loads or plays until it is opened. */
  let older: HTMLDetailsElement | null = null;
  let olderTitle: HTMLElement | null = null;
  let olderCount = 0;
  let listMessage: 'loading' | 'empty' | 'failed' | '' = 'loading';
  let disposed = false;

  const get = async (path: string) => {
    const response = await deps.fetch(`${base}/health-data/${path}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()).data;
  };

  const makeCard = (run: RouteSummary): Card => {
    const el = document.createElement('article');
    el.className = 'rf-card';
    el.setAttribute('data-rf-card', run.id);
    const el$ = <T extends HTMLElement>(tag: string, className?: string, parent: HTMLElement = el) => {
      const node = document.createElement(tag) as T;
      if (className) node.className = className;
      parent.append(node);
      return node;
    };
    const heading = el$('div', 'rf-card-heading');
    el$('h4', '', heading).textContent = run.day;
    const summary = el$<HTMLTimeElement>('time', '', heading);
    summary.dateTime = `PT${Math.round(run.seconds)}S`;
    el.id = `run-${run.id}`;
    const share = el$<HTMLButtonElement>('button', 'rf-share', heading);
    share.type = 'button';
    share.setAttribute('aria-haspopup', 'true');
    share.setAttribute('aria-expanded', 'false');
    const menu = el$('div', 'rf-share-menu');
    menu.hidden = true;
    let copied = 0;
    const link = () => `${location.origin}${location.pathname}#run-${run.id}`;
    const text = () => t(`${run.day} 跑了 ${formatNumber(run.km, 'decimal')} 公里，來看路線`, `A ${formatNumber(run.km, 'decimal')} km run on ${run.day}: see the route`);
    const closeMenu = () => { menu.hidden = true; share.setAttribute('aria-expanded', 'false'); };
    const copy = async () => {
      try { await navigator.clipboard.writeText(link()); } catch { return; }
      clearTimeout(copied);
      copied = window.setTimeout(() => { copied = 0; label(); }, 2000);
      label();
    };
    const buildMenu = () => {
      const items = SHARE_NETWORKS.map(([name, href]) => {
        const a = document.createElement('a');
        a.href = href(link(), text());
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = name;
        a.addEventListener('click', closeMenu);
        return a;
      });
      const copyButton = document.createElement('button');
      copyButton.type = 'button';
      copyButton.className = 'rf-share-copy';
      copyButton.textContent = t('複製連結', 'Copy link');
      copyButton.addEventListener('click', () => { void copy(); closeMenu(); });
      menu.replaceChildren(...items, copyButton);
    };
    share.addEventListener('click', async () => {
      // Phones and some desktops have their own share sheet, which reaches every installed app.
      if (typeof navigator.share === 'function') {
        try { await navigator.share({ title: run.day, text: text(), url: link() }); } catch { /* closed without sharing */ }
        return;
      }
      if (menu.hidden) { buildMenu(); menu.hidden = false; share.setAttribute('aria-expanded', 'true'); } else closeMenu();
    });
    el.addEventListener('keydown', event => { if (event.key === 'Escape' && !menu.hidden) { closeMenu(); share.focus(); } });
    document.addEventListener('click', event => { if (!menu.hidden && !el.contains(event.target as Node)) closeMenu(); });
    const note = el$('p', 'health-status rf-card-status');
    note.hidden = true;
    const stage = el$('div', 'rf-stage');
    const canvas = el$('div', 'rf-map', stage);
    canvas.setAttribute('role', 'group');
    const stats = el$('dl', 'rf-stats', stage);
    const replay = el$<HTMLButtonElement>('button', 'rf-replay', stage);
    replay.type = 'button';
    replay.hidden = true;

    let route: RunRoute | null = null;
    let map: FlyoverMap | null = null;
    let progress = 1;
    let playing = false;
    let frame = 0;
    let last = 0;
    let wait = 0;
    /** Changes on every opening and closing, so a late answer for a card that has left the screen is dropped. */
    let ticket = 0;
    let opening = false;
    let message: 'loading' | 'failed' | 'flat' | '' = '';

    const hasHeight = () => !!route?.segments.some(s => s.alt.some(a => a !== null));
    const numbers = () => {
      if (!route) { stats.replaceChildren(); return; }
      const whole = !playing && (progress <= 0 || progress >= 1);
      const now = momentAt(route.segments, progress);
      const pace = whole ? route.seconds / route.km : now.paceS;
      const height = whole ? route.ascentM : now.altitudeM;
      const rows: string[][] = [[whole ? t('平均配速', 'Average pace') : t('配速', 'Pace'), pace === null || !Number.isFinite(pace) ? '—' : formatSplitPace(pace), t('/公里', '/km')]];
      // A file without heights would show a dash all the way, so the column is left out.
      if (height !== null && (whole || hasHeight())) rows.push([whole ? t('爬升', 'Climb') : t('海拔', 'Elevation'), String(Math.round(height)), t('公尺', 'm')]);
      rows.push([whole ? t('總距離', 'Distance') : t('距離', 'Distance'), formatNumber(whole ? route.km : now.distanceM / 1000, 'decimal', { digits: 1 }), t('公里', 'km')]);
      stats.style.setProperty('--rf-columns', String(rows.length));
      stats.replaceChildren(...rows.map(texts => {
        const item = document.createElement('div');
        texts.forEach((text, i) => {
          const part = document.createElement(i ? 'dd' : 'dt');
          part.textContent = text;
          item.append(part);
        });
        return item;
      }));
    };
    const label = () => {
      summary.textContent = `${formatNumber(run.km, 'decimal')} km · ${duration(run.seconds)}`;
      note.textContent = { '': '', loading: t('載入路線中…', 'Loading the route…'), failed: t('路線暫時無法載入，捲動後會再試一次。', 'The route could not be loaded. Scroll away and back to retry.'),
        flat: t('顯示簡化路線。', 'Showing a simplified route.') }[message];
      note.hidden = !message;
      replay.textContent = t('重播', 'Replay');
      replay.hidden = !route || !map || playing;
      note.setAttribute('aria-busy', String(message === 'loading'));
      share.textContent = copied ? t('已複製連結', 'Link copied') : t('分享', 'Share');
      share.setAttribute('aria-label', t(`分享 ${run.day} 的路線`, `Share the route of ${run.day}`));
      if (!menu.hidden) buildMenu();
      canvas.setAttribute('aria-label', t(`${run.day} 跑步路線地圖`, `Map of the run on ${run.day}`));
    };

    const draw = (follow: boolean) => {
      if (!route) return;
      map?.show(momentAt(route.segments, progress), follow);
      numbers();
    };
    const stop = () => {
      playing = false;
      cancelAnimationFrame(frame);
      clearTimeout(wait);
    };
    const tick = (now: number) => {
      if (!playing) return;
      progress = Math.min(1, progress + Math.min(100, now - last) / REPLAY_MS);
      last = now;
      if (progress >= 1) stop();
      draw(playing);
      if (!playing) { map?.overview(true); label(); return; }
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!route || !map || playing) return;
      progress = 0;
      playing = true;
      last = performance.now();
      draw(false);
      frame = requestAnimationFrame(tick);
      label();
    };
    replay.addEventListener('click', start);
    const close = () => {
      ticket++;
      opening = false;
      stop();
      map?.destroy();
      map = null;
      progress = 1;
      message = '';
      numbers();
      label();
    };
    const open = async () => {
      if (map || opening) return;
      opening = true;
      const mine = ++ticket;
      message = 'loading';
      label();
      try {
        if (!route) {
          const loaded = await get(`routes/${encodeURIComponent(run.id)}`);
          if (mine !== ticket) return;
          if (!validRoute(loaded)) throw new Error('Unreadable route');
          route = loaded;
        }
        let made: FlyoverMap;
        let flat = false;
        try {
          made = await deps.map(canvas, route, deps.lang() === 'zh');
        } catch (error) {
          if (mine !== ticket) return;
          console.warn('3D map unavailable', error);
          flat = true;
          made = flatMap(canvas, route);
        }
        if (mine !== ticket) { made.destroy(); return; }
        map = made;
        message = flat ? 'flat' : '';
        // Show the whole route without playback.
        progress = 1;
        draw(false);
        map.overview(false);
        if (!deps.calm()) wait = window.setTimeout(start, OVERVIEW_MS);
      } catch (error) {
        if (mine !== ticket) return;
        console.warn('Run route failed', error);
        message = 'failed';
      } finally {
        if (mine === ticket) { opening = false; label(); }
      }
    };

    label();
    return { el, open, close, relabel: () => { label(); numbers(); } };
  };

  const label = () => {
    if (olderTitle) olderTitle.textContent = t(`更早的紀錄（${olderCount} 筆）`, `Earlier runs (${olderCount})`);
    status.textContent = { '': '', loading: t('載入跑步紀錄中…', 'Loading your runs…'), empty: t('還沒有路線紀錄。', 'No routes yet.'),
      failed: t('路線清單暫時無法載入。', 'The list of routes could not be loaded.') }[listMessage];
    status.hidden = !listMessage;
    status.setAttribute('aria-busy', String(listMessage === 'loading'));
  };

  const seen = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
    for (const entry of entries) {
      const card = cards.get(entry.target);
      if (!card) continue;
      if (entry.isIntersecting) { card.el.classList.add('is-visible'); void card.open(); } else card.close();
    }
  }, { rootMargin: '120px 0px' });
  const checkVisible = () => {
    for (const card of cards.values()) {
      const rect = card.el.getBoundingClientRect();
      if (!card.el.closest('details:not([open])') && rect.bottom >= -120 && rect.top <= window.innerHeight + 120) {
        card.el.classList.add('is-visible'); void card.open();
      } else card.close();
    }
  };
  if (!seen) {
    window.addEventListener('scroll', checkVisible, { passive: true });
    window.addEventListener('resize', checkVisible);
  }

  const stopAll = () => {
    disposed = true;
    seen?.disconnect();
    window.removeEventListener('scroll', checkVisible);
    window.removeEventListener('resize', checkVisible);
    cards.forEach(card => card.close());
  };
  document.addEventListener('astro:before-swap', stopAll, { once: true });
  deps.onLang(() => { label(); cards.forEach(card => card.relabel()); });
  label();

  void (async () => {
    try {
      const runs = await get('routes') as RouteSummary[];
      if (disposed) return;
      listMessage = runs.length ? '' : 'empty';
      label();
      if (runs.length > 1) {
        older = document.createElement('details');
        older.className = 'rf-older';
        olderTitle = document.createElement('summary');
        olderCount = runs.length - 1;
        older.append(olderTitle);
        older.addEventListener('toggle', () => { if (!seen) checkVisible(); });
      }
      const olderList = document.createElement('div');
      olderList.className = 'rf-cards';
      older?.append(olderList);
      runs.forEach((run, index) => {
        const card = makeCard(run);
        cards.set(card.el, card);
        (index === 0 ? list : olderList).append(card.el);
        seen?.observe(card.el);
      });
      if (older) list.append(older);
      label();
      // A shared link ends in #run-<id>: bring that card into view, which also opens it.
      const hash = location.hash || '';
      const target = hash.startsWith('#run-') ? document.getElementById(hash.slice(1)) : null;
      if (target) {
        if (older?.contains(target)) older.open = true;
        target.scrollIntoView?.({ block: 'center' });
      }
      // Older browsers use the same viewport check on scroll.
      if (!seen) checkVisible();
    } catch (error) {
      if (disposed) return;
      console.warn('Run routes unavailable', error);
      listMessage = 'failed';
      label();
    }
  })();
}
