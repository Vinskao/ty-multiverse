import { formatNumber } from '../format/numbers';
import { formatSplitPace } from './runDetail';
import { flatProjection, momentAt, routeLines, validRoute, type Moment, type RouteSummary, type RunRoute } from './runFlyover';
import { flightOf, timedMarks, type Flight } from './runFlight';
import type { FlyoverMap } from './runFlyoverMap';
import { runMarks, type PersonalBest, type RunMark } from './runMarks';
import { iconPaths } from '../../components/IconPaths';
import { handOver, NETWORKS, qrUrl, REPLAY_S, RUN_PHOTO_URL, runPath, storyPhoto, type NetworkId } from './runShare';
// Part of the page code on purpose: loaded on demand, its file is gone for a tab opened before an update.
import { filmArrives, keepFilm, makeOrReceive, olderFilm, storedFilm, tellWhere, type FilmPlace } from './runFilmStore';
import { photoToJpeg, recordRunVideo, videoType } from './runVideo';

type Lang = 'zh' | 'en';
export type OwnRun = RouteSummary & { shared?: boolean; activity?: string };
/** The signed-in person's own runs, shown instead of the founder's public ones (src/scripts/home/myRuns.ts). */
export type MineSource = {
  /** The founder's runs are public already, so they have no sharing or delete buttons here. */
  founder: boolean;
  /** The run exists only in this tab (page /tools/run-video): no address, nothing to publish or delete, and the site is never asked for a film of it. */
  local?: boolean;
  runs: OwnRun[];
  route: (id: string) => Promise<unknown>;
  /** This person's best values; without them no medal is given. */
  bests?: () => Promise<PersonalBest[]>;
  share: (id: string, shared: boolean) => Promise<unknown>;
  remove: (id: string) => Promise<unknown>;
  removed: () => void;
};
export type FlyoverDeps = {
  fetch: typeof fetch;
  lang: () => Lang;
  onLang: (callback: () => void) => void;
  map: (container: HTMLElement, route: RunRoute, zh: boolean, light: boolean) => Promise<FlyoverMap>;
  roads: (marks: RunMark[]) => Promise<RunMark[]>;
  /** Waits before another try at the 3D map. */
  retryMs?: number[];
  /** The visitor asked for less motion: the route stays still and can be replayed with the button. */
  calm: () => boolean;
};
const appLang = () => (window as any).AppLang;
const defaults: FlyoverDeps = {
  fetch: (...args) => fetch(...args),
  lang: () => (appLang()?.get() === 'zh' ? 'zh' : 'en'),
  onLang: callback => { appLang()?.onChange(callback); },
  // The map code is only downloaded when the first card comes into view.
  map: async (container, route, zh, light) => (await import('./runFlyoverMap')).createFlyoverMap(container, route, zh, light),
  roads: async marks => (await import('./runRoads')).nameRoads(marks).catch(() => marks),
  calm: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
};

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
    destroy() { container.replaceChildren(); },
  };
}

const RETRY_MS = [2000, 8000, 20000];
const hasWebGL = () => { try { return Boolean(document.createElement('canvas').getContext('webgl2')); } catch { return false; } };
const token = () => { try { return localStorage.getItem('token') || localStorage.getItem('accessToken'); } catch { return null; } };

/** This browser belongs to the owner, also while signed out: only the owner is told where a film is kept. */
const OWNER_HERE = 'run-film-owner';
const ownersBrowser = () => { try { return localStorage.getItem(OWNER_HERE) === '1'; } catch { return false; } };

/** The flight over a whole run lasts this long; the finished route is shown for a moment before it starts. */
const OVERVIEW_MS = 1400;

/** `member`: a run of somebody other than the founder. The site keeps no film of it and never shows the founder's photo behind it. */
/** The video of a run, made in this browser as soon as the menu opens: the 3D flight (runFilm.ts), or a photo with the route drawn on it (runVideo.ts). */
function makeStory(run: RouteSummary, route: () => RunRoute | null, t: (zh: string, en: string) => string, pauseMap: () => void, member: boolean, local: boolean, marks: () => Promise<RunMark[]>) {
  const button = (className = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = className; return b; };
  const icons = NETWORKS.map(network => {
    const b = button('rf-network');
    b.dataset.network = network.id;
    b.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${iconPaths[`${network.id}-logo`]}</svg>`;
    b.addEventListener('click', () => choose(network.id));
    return b;
  });
  const make = button();
  const box = document.createElement('div');
  box.className = 'rf-story';
  const note = document.createElement('p');
  note.setAttribute('role', 'status');
  const kept = document.createElement('p');
  kept.className = 'rf-kept';
  kept.setAttribute('role', 'status');
  /** On a computer: carries on on the phone, the only place an Instagram story can be posted from. */
  const qr = document.createElement('img');
  qr.className = 'rf-qr';
  qr.width = qr.height = 176;
  qr.hidden = true;
  let noQr = false;
  qr.addEventListener('error', () => { noQr = true; relabel(); });
  const send = button('rf-primary');
  const save = button();
  const photo = button();
  const photoRow = document.createElement('div');
  photoRow.className = 'rf-photo';
  const thumb = document.createElement('img');
  thumb.alt = '';
  const about = document.createElement('p');
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = 'image/*';
  picker.hidden = true;
  let state: 'idle' | 'looking' | 'making' | 'ready' | 'failed' | 'unsupported' | 'uploading' | 'photo-failed' | 'pick' = 'idle';
  let share = 0;
  let target: NetworkId | null = null;
  let sent = false;
  let place: FilmPlace | '' = '';
  let file: File | null = null;
  let preview: HTMLVideoElement | null = null;
  let owner = false;
  let stamp = 0;
  let look: 'map' | 'photo' = 'map';
  /** A visitor's own picture: used for this video only and never uploaded. */
  let ownPhoto = '';
  /** The 3D flight could not be filmed here, so the route is on the flat aerial photo. */
  let flat = false;
  let why = '';
  let work: AbortController | null = null;
  const looks = (['map', 'photo'] as const).map(kind => {
    const b = button('rf-look');
    b.dataset.look = kind;
    b.addEventListener('click', () => {
      if (look === kind && state !== 'failed' && !flat) return;
      look = kind;
      if (kind === 'photo') void showPhoto();
      void record();
    });
    return b;
  });
  const relabel = () => {
    const busy = state === 'looking' || state === 'making' || state === 'uploading';
    const name = NETWORKS.find(network => network.id === target)?.name;
    const plan = target && file ? device(target) : null;
    icons.forEach((b, i) => {
      const label = t(`分享影片到 ${NETWORKS[i].name}`, `Share the video to ${NETWORKS[i].name}`);
      b.setAttribute('aria-label', label);
      b.title = label;
      b.setAttribute('aria-pressed', String(NETWORKS[i].id === target));
      b.disabled = state === 'unsupported';
    });
    looks.forEach(b => {
      b.textContent = b.dataset.look === 'map' ? t('立體地圖', '3D map') : t('照片', 'Photo');
      b.setAttribute('aria-pressed', String(b.dataset.look === look));
      b.disabled = state === 'uploading' || state === 'unsupported';
    });
    make.textContent = t('重做影片', 'Make it again');
    make.hidden = state !== 'failed';
    send.textContent = plan?.way === 'sheet' ? t(`分享到 ${name}`, `Share to ${name}`) : plan?.open ? t(`下載影片並開啟 ${name}`, `Download and open ${name}`) : t('下載影片', 'Download video');
    save.textContent = t('下載影片', 'Download video');
    photo.textContent = t('選自己的照片', 'Choose my photo');
    about.textContent = member && !ownPhoto ? t('選一張你的照片當背景。照片只用在這支影片，不會上傳。', 'Choose a photo of yours for the background. It is only used in this video and is not uploaded.')
      : owner ? t('目前的背景照片。換掉後，連結預覽圖也會一起換。', 'The current background photo. A new one also changes the link preview.')
      : t('目前的背景照片。你選的照片只用在這支影片，不會上傳。', 'The current background photo. Your picture is only used in this video and is not uploaded.');
    photo.disabled = state === 'uploading';
    photoRow.hidden = look !== 'photo';
    send.hidden = !plan;
    save.hidden = !file || (plan?.way === 'download' && !plan.open);
    const phone = plan?.way === 'phone' && !noQr;
    if (phone) {
      const code = qrUrl(run.id, t('zh', 'en') === 'zh');
      if (qr.getAttribute('src') !== code) qr.src = code;
      qr.alt = t('用手機開啟這支影片的 QR code', 'QR code that opens this video on your phone');
    }
    qr.hidden = !phone;
    send.className = phone ? '' : 'rf-primary';
    kept.hidden = !place || !ownersBrowser();
    kept.setAttribute('aria-busy', String(place === 'saving'));
    kept.textContent = place === 'saving' ? t('正在存到網站，請先別關這一頁…', 'Saving it to the site. Please keep this page open…')
      : place === 'site' ? t('已存到網站，手機和其他電腦直接拿，不用重做。', 'Saved on the site: your phone and other computers get this one, without making it again.')
      : place === 'here' ? t('這支影片只在這台裝置，其他裝置要重做。登入後再按一次「分享」，就會存到網站。', 'This video is only on this device, so others have to make it again. Sign in and press Share again to save it to the site.') : '';
    note.setAttribute('aria-busy', String(busy));
    note.textContent = { idle: t('準備中…', 'Getting ready…'), looking: t('正在讀取做好的影片…', 'Fetching the finished video…'), making: t(`影片製作中 ${Math.round(share * 100)}%，請停在這個畫面。`, `Making the video: ${Math.round(share * 100)}%. Please keep this page open.`),
      ready: sent && plan?.open ? t(`影片已下載。在 ${name} 按「新增影片」，選剛下載的檔案就會播放。`, `The video is saved. On ${name}, add a video and choose the file you just downloaded.`)
        : plan?.way === 'phone' && noQr ? t('限時動態只能用手機發。請用手機打開這次跑步，按「分享」再選 Instagram。', 'Stories can only be posted from a phone. Open this run on your phone, press Share and choose Instagram.')
        : plan?.way === 'phone' ? t('限時動態只能用手機發。用手機相機掃 QR code，按「分享到 Instagram」，再選「限時動態」。要發貼文或 Reels，才用下面的按鈕。', 'Stories can only be posted from a phone. Scan the QR code with your phone, press “Share to Instagram”, then choose Stories. For a post or a reel, use the button below.')
        : flat && member ? t(`這是平面版：${why}。用電腦的瀏覽器開這一頁再按「分享」，可以做立體版。`, `This is the flat version: ${why}. Open this page in a computer browser and share again to get the 3D version.`)
        : flat ? t(`這是平面版：${why}。網站會自動做好立體版，通常在上傳後一兩個小時內；停在這頁會自動換上，或晚點再按「分享」。`, `This is the flat version: ${why}. The site makes the 3D version by itself, usually within an hour or two of a new record. It appears here when ready, or share again later.`)
        : target === 'instagram' && plan?.way === 'sheet' ? t('影片做好了。按「分享到 Instagram」，選 Instagram，再選「限時動態」。', 'The video is ready. Press “Share to Instagram”, choose Instagram, then Stories.')
        : target ? t('影片做好了，按下面的按鈕發出去。', 'The video is ready. Use the button below to post it.')
        : t('影片做好了，選一個要發的地方。', 'The video is ready. Choose where to post it.'),
      failed: t('影片沒有做成，請再試一次。', 'The video could not be made. Please try again.'),
      unsupported: t('這個瀏覽器不能錄製影片，請改用新版 Safari 或 Chrome。', 'This browser cannot record video. Please use a recent Safari or Chrome.'),
      pick: t('先選一張照片，影片會自動開始做。', 'Choose a photo first; the video then starts by itself.'),
      uploading: t('照片上傳中…', 'Uploading the photo…'), 'photo-failed': t('照片沒有上傳成功，請重新登入後再試。', 'The photo was not uploaded. Please sign in again and retry.') }[state];
  };
  const keep = (shown: RunRoute, zh: boolean, film: File, signal: AbortSignal) => {
    if (member || local || !(token() || ownersBrowser())) return;
    void tellWhere(shown, zh, film, token() ? ownerToken : null, now => { if (!signal.aborted) { place = now; relabel(); } });
  };
  const device = (id: NetworkId) => handOver(id, { canShareFile: Boolean(file && navigator.canShare?.({ files: [file] })),
    touch: matchMedia('(pointer: coarse)').matches, onSite: !member && !local && look === 'map' });
  const download = () => {
    if (!file || !preview) return;
    const a = document.createElement('a');
    a.href = preview.src;
    a.download = file.name;
    a.click();
  };
  const deliver = () => {
    if (!file || !target) return;
    const plan = device(target);
    if (plan.way === 'sheet') { void navigator.share({ files: [file] }).catch(() => { /* closed without sharing */ }); return; }
    download();
    if (plan.open) window.open(plan.open, '_blank', 'noopener');
    sent = true;
    relabel();
  };
  /** Browsers only open a sheet or a tab on a tap, so a video finished after the tap waits for the button. */
  const choose = (id: NetworkId) => {
    target = id;
    sent = false;
    if (file && state === 'ready') { relabel(); if (device(id).way !== 'phone') deliver(); } else { relabel(); if (state === 'failed') void record(); }
  };
  const showPhoto = async () => {
    thumb.hidden = member && !ownPhoto;
    if (member) { if (ownPhoto) thumb.src = ownPhoto; return; }
    const found = await fetch(`${RUN_PHOTO_URL}?v=${stamp}`, { method: 'GET' }).then(r => r.ok).catch(() => false);
    thumb.src = ownPhoto || storyPhoto(found, stamp);
  };
  let asking: Promise<void> | null = null;
  /** Only a yes is remembered: just after opening the page the sign-in may still be renewing, and then the answer is no. */
  const askOwner = () => (!member && token() && !owner ? asking ??= checkOwner().finally(() => { asking = null; }) : Promise.resolve());
  const ownerToken = async () => { await askOwner(); return owner ? token() : null; };
  const checkOwner = async () => {
    const answer = await fetch('/api/market/auth-status', { headers: { Authorization: `Bearer ${token()}` }, cache: 'no-store' }).catch(() => null);
    owner = Boolean(answer?.ok);
    if (owner) { try { localStorage.setItem(OWNER_HERE, '1'); } catch { /* storage is off: no message, saving still works */ } }
    relabel();
  };
  const present = (film: File) => {
    if (preview) { URL.revokeObjectURL(preview.src); preview.remove(); }
    file = film;
    preview = document.createElement('video');
    preview.dataset.feedback = 'video:run-film';
    preview.dataset.film = look === 'map' && !flat ? 'map' : 'flat';
    Object.assign(preview, { src: URL.createObjectURL(film), muted: true, loop: true, playsInline: true, autoplay: true, controls: true });
    box.prepend(preview);
    state = 'ready';
  };
  const record = async () => {
    const shown = route();
    if (!shown) return;
    work?.abort();   // another look was chosen while a video was being made
    const mine = work = new AbortController();
    state = look === 'map' ? 'looking' : 'making';
    flat = false;
    share = 0;
    sent = false;
    place = '';
    file = null;
    if (preview) { URL.revokeObjectURL(preview.src); preview.remove(); preview = null; }
    if (look === 'photo' && member && !ownPhoto) { state = 'pick'; relabel(); return; }
    pauseMap();   // recording and a flying 3D map at once starve each other on a phone
    relabel();
    try {
      const zh = t('zh', 'en') === 'zh';
      const progress = (now: number) => {
        if (!mine.signal.aborted && Math.round(now * 100) !== Math.round(share * 100)) { share = now; relabel(); }
      };
      let made: File | null = null;
      let older = false;
      if (look === 'map') {
        try {
          made = local ? null : await storedFilm(shown, zh, mine.signal);
          if (made) {
            keep(shown, zh, made, mine.signal);
          } else if (!local && !member && (made = await olderFilm(shown, zh, mine.signal))) {
            older = true;
          } else {
            state = 'making';
            relabel();
            const { filmRun } = await import('./runFilm');
            const make = async (signal: AbortSignal) => filmRun(shown, zh, progress, signal, await marks());
            const { film, madeHere } = local ? { film: await make(mine.signal), madeHere: false } : await makeOrReceive(shown, zh, mine.signal, make);
            made = film;
            if (madeHere) { void keepFilm(shown, zh, film); keep(shown, zh, film, mine.signal); }
          }
        } catch (error) {
          mine.signal.throwIfAborted();
          console.warn('3D film failed', error);
          flat = true;
          const reason = String((error as Error)?.message);
          why = /slow/i.test(reason) ? t('這支手機算立體地圖太慢', 'this phone is too slow for the 3D map')
            : /memory/i.test(reason) ? t('手機的繪圖記憶體不夠', 'the phone ran out of graphics memory')
            : /encoder/i.test(reason) ? t('這個瀏覽器不能錄立體地圖', 'this browser cannot film the 3D map') : t('立體地圖沒有載入完成', 'the 3D map did not finish loading');
          state = 'making';
        }
      }
      if (!made) {
        if (!videoType()) { state = 'unsupported'; return; }
        const found = look === 'photo' && !ownPhoto && await fetch(`${RUN_PHOTO_URL}?v=${stamp}`, { method: 'GET' }).then(r => r.ok).catch(() => false);
        made = await recordRunVideo(shown, look === 'photo' ? ownPhoto || storyPhoto(found, stamp) : null, zh, progress, mine.signal);
      }
      mine.signal.throwIfAborted();
      present(made);
      // The flat version is only for the meantime: the 3D one takes its place as soon as the site has it.
      if ((flat || older) && !member) void filmArrives(shown, zh, mine.signal).then(film => { flat = false; sent = false; present(film); relabel(); });
    } catch (error) {
      if (mine.signal.aborted) return;
      console.warn('Run video failed', error);
      state = 'failed';
    } finally { if (!mine.signal.aborted) relabel(); }
  };
  make.addEventListener('click', () => { void record(); });
  send.addEventListener('click', deliver);
  save.addEventListener('click', download);
  photo.addEventListener('click', () => picker.click());
  picker.addEventListener('change', async () => {
    const chosen = picker.files?.[0];
    picker.value = '';
    if (!chosen) return;
    if (!owner) {
      if (ownPhoto) URL.revokeObjectURL(ownPhoto);
      ownPhoto = URL.createObjectURL(chosen);
      thumb.src = ownPhoto;
      thumb.hidden = false;
      await record();
      return;
    }
    work?.abort();
    state = 'uploading';
    relabel();
    try {
      const answer = await fetch(RUN_PHOTO_URL, { method: 'PUT', headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'image/jpeg' }, body: await photoToJpeg(chosen) });
      if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
      stamp = Date.now();
      await showPhoto();
      state = 'idle';
      await record();
    } catch (error) {
      console.warn('Photo upload failed', error);
      state = 'photo-failed';
      relabel();
    }
  });
  photoRow.append(thumb, about, photo);
  const side = document.createElement('div');
  side.className = 'rf-story-side';
  side.append(...looks, note, qr, kept, send, save, make);
  box.append(side, photoRow, picker);
  /** Called whenever the open menu is drawn: the first time the route is there, the video starts by itself. */
  return { icons, box, aim: (id: NetworkId) => { target = id; }, show: () => { relabel(); void askOwner(); if (state === 'idle' && !file) void record(); } };
}

type Card = { el: HTMLElement; open: () => Promise<void>; close: () => void; relabel: () => void };

/**
 * One card per run on the home page. The list is requested on load; a card's route and map only when the card
 * comes into view, and the map is freed again when it leaves, so a long list never holds many WebGL contexts.
 * Returns how to take the cards away again, for a page that changes between the sample and the visitor's own runs.
 */
export function initRunFlyover(root: ParentNode = document, base: string = import.meta.env.PUBLIC_TYMB_URL, deps: FlyoverDeps = defaults, source?: MineSource): () => void {
  const box = root.querySelector<HTMLElement>('[data-run-flyover]');
  if (!box || !base || box.dataset.bound) return () => {};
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
  /** A shared address of a run that is not the founder's. */
  let memberRun = false;

  const get = async (path: string) => {
    const response = await deps.fetch(`${base}/health-data/${path}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()).data;
  };

  let bests: Promise<PersonalBest[]> | null = null;
  /** The best values of whoever's runs these are. Somebody else's shared run gets no medals: their other runs are private. */
  const bestsOf = () => (bests ??= (async () => {
    if (source?.bests) return source.bests();
    if (memberRun || (source && !source.founder)) return [];
    return (await get('summary'))?.records?.prs ?? [];
  })().catch(error => { console.warn('Personal records unavailable', error); return []; }));

  const makeCard = (run: OwnRun): Card => {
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
    const link = () => `${location.origin}${runPath(run.id)}`;
    /** What the map and the video point at; road names come from the map tiles, so nothing waits for them but these two. */
    const marks = () => (marked ??= (async () => {
      const found = runMarks(route!, run.activity, await bestsOf());
      return found.length ? deps.roads(found) : found;
    })());
    /** Where the camera comes down, and when each place is reached. */
    const planned = () => (flight ??= flightOf(route!, runMarks(route!, run.activity)));
    const showMarks = () => {
      const here = map;
      if (here?.mark && route) void marks().then(found => {
        if (map !== here) return;
        if (!playing) flight = flightOf(route!, found);   // records are known now; a flight under way keeps its plan
        here.mark!(timedMarks(planned(), found), deps.lang() === 'zh');
      });
    };
    const closeMenu = () => { menu.hidden = true; share.setAttribute('aria-expanded', 'false'); };
    /** Own runs are private until this button makes one public. */
    const owned = source && !source.founder && !source.local ? source : null;
    let ownState: '' | 'saving' | 'failed' | 'press' | 'sure' = '';
    const setShared = async (shared: boolean) => {
      ownState = 'saving';
      label();
      try { await owned!.share(run.id, shared); run.shared = shared; ownState = ''; } catch (error) { console.warn('Sharing not changed', error); ownState = 'failed'; }
      label();
      return !ownState;
    };
    const copy = async () => {
      if (owned && !run.shared && !await setShared(true)) return;
      // Safari only copies right after a tap, and the tap is over once the server has answered.
      try { await navigator.clipboard.writeText(link()); } catch { if (owned) { ownState = 'press'; label(); } return; }
      ownState = '';
      clearTimeout(copied);
      copied = window.setTimeout(() => { copied = 0; label(); }, 2000);
      label();
    };
    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.className = 'rf-share-copy';
    copyButton.addEventListener('click', () => { void copy(); closeMenu(); });
    const buildMenu = () => {
      copyButton.textContent = owned && !run.shared ? t('公開並複製 3D 路線網址', 'Make public and copy the address') : t('複製 3D 路線網址', 'Copy the 3D route address');
      if (!story.box.isConnected) menu.replaceChildren(...story.icons, ...(source?.local ? [] : [copyButton]), story.box);
      story.show();
    };
    const story = makeStory(run, () => route, t, () => { stop(); label(); }, Boolean(owned || source?.local) || memberRun, Boolean(source?.local), marks);
    const openMenu = () => { buildMenu(); menu.hidden = false; share.setAttribute('aria-expanded', 'true'); };
    share.addEventListener('click', () => { if (menu.hidden) openMenu(); else closeMenu(); });
    /** Came for sharing: answering the cookie notice on the way must not close the menu. */
    let pinned = false;
    /** The QR code on a computer leads here: the menu is open and the network chosen, so one tap is left. */
    let handedOver = box.dataset.rfOnly === run.id ? NETWORKS.find(network => network.id === new URLSearchParams(location.search).get('share'))?.id : undefined;
    el.addEventListener('keydown', event => { if (event.key === 'Escape' && !menu.hidden) { closeMenu(); share.focus(); } });
    document.addEventListener('click', event => { if (!menu.hidden && !pinned && !el.contains(event.target as Node)) closeMenu(); });
    const ownRow = owned ? el$('div', 'rf-own') : null;
    const ownText = document.createElement('span');
    ownText.setAttribute('role', 'status');
    const [hide, erase] = [document.createElement('button'), document.createElement('button')];
    hide.type = erase.type = 'button';
    ownRow?.append(ownText, hide, erase);
    hide.addEventListener('click', () => { void setShared(false); });
    erase.addEventListener('click', async () => {
      if (ownState !== 'sure') {
        ownState = 'sure';
        label();
        setTimeout(() => { if (ownState === 'sure') { ownState = ''; label(); } }, 6000);
        return;
      }
      ownState = 'saving';
      label();
      try { await owned!.remove(run.id); } catch (error) { console.warn('Run not deleted', error); ownState = 'failed'; label(); return; }
      close();
      seen?.unobserve(el);
      cards.delete(el);
      el.remove();
      if (older) { olderCount = older.querySelectorAll('.rf-card').length; older.hidden = !olderCount; relabelList(); }
      owned!.removed();
    });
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
    let time = 1;
    let flight: Flight | null = null;
    let playing = false;
    let frame = 0;
    let last = 0;
    let wait = 0;
    let marked: Promise<RunMark[]> | null = null;
    /** Changes on every opening and closing, so a late answer for a card that has left the screen is dropped. */
    let ticket = 0;
    let tries = 0;
    let retry = 0;
    let opening = false;
    let message: 'loading' | 'failed' | 'waiting' | 'flat' | '' = '';
    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'rf-retry';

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
        waiting: t('3D 地圖載入中，先顯示平面路線…', 'Loading the 3D map; here is the flat route meanwhile…'),
        flat: hasWebGL() ? t('3D 地圖載入失敗。', 'The 3D map could not be loaded.')
          : t('這個瀏覽器關閉了 3D 繪圖，請改用 Safari 或 Chrome 開啟。', '3D graphics are off in this browser. Please open the page in Safari or Chrome.') }[message];
      if (message === 'flat') { again.textContent = t('重新載入 3D', 'Load 3D again'); note.append(again); }
      note.hidden = !message;
      replay.textContent = t('重播', 'Replay');
      replay.hidden = !route || !map || playing;
      note.setAttribute('aria-busy', String(message === 'loading' || message === 'waiting'));
      share.textContent = source?.local ? t('做成影片', 'Make a video') : copied ? t('已複製連結', 'Link copied') : t('分享', 'Share');
      if (!source?.local) share.setAttribute('aria-label', t(`分享 ${run.day} 的路線`, `Share the route of ${run.day}`));
      if (!menu.hidden) buildMenu();
      ownText.setAttribute('aria-busy', String(ownState === 'saving'));
      ownText.textContent = { saving: t('儲存中…', 'Saving…'), failed: t('沒有存成功，請再試一次。', 'Not saved. Please try again.'), sure: t('刪除後不能復原。', 'This cannot be undone.'),
        press: t('已公開。再按一次「分享」裡的「複製 3D 路線網址」。', 'It is public now. Press “Copy the 3D route address” under Share once more.'),
        '': run.shared ? t('已公開：有網址的人都看得到，包含起點和終點', 'Public: anyone with the address can see it, start and finish included') : t('只有你看得到。公開後，別人也看得到起點和終點。', 'Only you can see this. Once public, others also see where it starts and ends.') }[ownState];
      hide.textContent = t('改回只有我看得到', 'Make it private');
      hide.hidden = !run.shared;
      erase.textContent = ownState === 'sure' ? t('確定刪除', 'Delete it') : t('刪除', 'Delete');
      hide.disabled = erase.disabled = ownState === 'saving';
      canvas.setAttribute('aria-label', t(`${run.day} 跑步路線地圖`, `Map of the run on ${run.day}`));
    };

    const draw = (follow: boolean) => {
      if (!route) return;
      map?.show(momentAt(route.segments, progress), follow, time, planned().view(progress));
      numbers();
    };
    const stop = () => {
      playing = false;
      cancelAnimationFrame(frame);
      clearTimeout(wait);
    };
    const tick = (now: number) => {
      if (!playing) return;
      time = Math.min(1, time + Math.min(100, now - last) / (REPLAY_S * 1000));
      progress = planned().progressAt(time);
      last = now;
      if (time >= 1) stop();
      draw(playing);
      if (!playing) { map?.overview(true); label(); return; }
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!route || !map || playing) return;
      progress = time = 0;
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
      clearTimeout(retry);
      stop();
      map?.destroy();
      map = null;
      progress = time = 1;
      message = '';
      numbers();
      label();
    };
    /** The site shows runs in 3D: when the map fails, the flat drawing only fills the wait until the next try. */
    const buildMap = async (mine: number): Promise<void> => {
      const layer = document.createElement('div');
      layer.className = 'rf-layer';
      layer.dataset.waiting = '';
      canvas.append(layer);
      try {
        const made = await deps.map(layer, route!, deps.lang() === 'zh', tries > 0);
        if (mine !== ticket) { made.destroy(); layer.remove(); return; }
        map?.destroy();
        delete layer.dataset.waiting;
        map = { ...made, destroy: () => { made.destroy(); layer.remove(); } };
        message = '';
        showMarks();
      } catch (error) {
        layer.remove();
        if (mine !== ticket) return;
        console.warn('3D map unavailable', error);
        if (!map) {
          const flat = document.createElement('div');
          flat.className = 'rf-layer';
          canvas.append(flat);
          const drawn = flatMap(flat, route!);
          map = { ...drawn, destroy: () => flat.remove() };
        }
        const wait3d = (deps.retryMs ?? RETRY_MS)[tries++];
        message = wait3d === undefined ? 'flat' : 'waiting';
        if (wait3d !== undefined) retry = window.setTimeout(() => { void buildMap(mine).then(() => { if (mine === ticket) { draw(false); if (!playing) map?.overview(false); label(); } }); }, wait3d);
      }
    };
    again.addEventListener('click', () => { tries = 0; message = 'waiting'; label(); void buildMap(ticket).then(() => { draw(false); label(); }); });
    const open = async () => {
      if (map || opening) return;
      opening = true;
      const mine = ++ticket;
      message = 'loading';
      label();
      try {
        if (!route) {
          const loaded = await (source ? source.route(run.id) : get(`routes/${encodeURIComponent(run.id)}`));
          if (mine !== ticket) return;
          if (!validRoute(loaded)) throw new Error('Unreadable route');
          route = loaded;
        }
        tries = 0;
        await buildMap(mine);
        if (mine !== ticket) return;
        // Show the whole route without playback.
        progress = time = 1;
        draw(false);
        (map as FlyoverMap | null)?.overview(false);
        if (handedOver) {
          story.aim(handedOver);
          handedOver = undefined;
          pinned = true;
          openMenu();
          menu.scrollIntoView?.({ block: 'center' });
        } else if (!deps.calm()) wait = window.setTimeout(start, OVERVIEW_MS);
      } catch (error) {
        if (mine !== ticket) return;
        console.warn('Run route failed', error);
        message = 'failed';
      } finally {
        if (mine === ticket) { opening = false; label(); }
      }
    };

    label();
    return { el, open, close, relabel: () => { label(); numbers(); showMarks(); } };
  };

  const label = () => {
    if (olderTitle) olderTitle.textContent = t(`更早的紀錄（${olderCount} 筆）`, `Earlier runs (${olderCount})`);
    status.textContent = { '': '', loading: t('載入跑步紀錄中…', 'Loading your runs…'), empty: t('還沒有路線紀錄。', 'No routes yet.'),
      failed: t('路線清單暫時無法載入。', 'The list of routes could not be loaded.') }[listMessage];
    status.hidden = !listMessage;
    status.setAttribute('aria-busy', String(listMessage === 'loading'));
  };

  const relabelList = () => label();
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
      const only = box.dataset.rfOnly;
      let runs = source ? source.runs : await get('routes') as OwnRun[];
      if (box.dataset.rfNewest !== undefined) runs = runs.slice(0, 1);
      if (only) {
        runs = runs.filter(run => run.id === only);
        // Not one of the founder's runs: somebody else may have shared it.
        const shared = runs.length ? null : await get(`routes/${encodeURIComponent(only)}`).catch(error => { if (/404/.test(error.message)) return null; throw error; });
        if (validRoute(shared)) { runs = [shared]; memberRun = true; }
      }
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
  return () => {
    document.removeEventListener('astro:before-swap', stopAll);
    stopAll();
    cards.clear();
    list.replaceChildren();
    delete box.dataset.bound;
  };
}
