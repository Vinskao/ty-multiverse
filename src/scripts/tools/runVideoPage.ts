import { initRunFlyover, type MineSource } from '../home/runFlyoverPanel';
import type { RunRoute } from '../home/runFlyover';
import { readRouteFile, RouteFileError, type RouteProblem } from './routeFile';
import { toolUsed } from './start';

const LIMIT_MB = 30;
/** The sample is one hike whose film was published. Never the newest run: strangers come to this page, and runs start near home. */
export const SAMPLE_ROUTE = 'af93f86d-4204-4785-b994-32bf13bd20fc';
const TEXT: Record<RouteProblem | 'too-big' | 'reading' | 'ready', { zh: string; en: string }> = {
  unreadable: { zh: '讀不懂這個檔案，請選 GPX 或 TCX。', en: 'This file cannot be read. Please choose a GPX or TCX file.' },
  'no-route': { zh: '檔案裡沒有路線，可能是室內跑步或只有摘要。請換一個檔案。', en: 'No route in this file: an indoor run or a summary. Please choose another one.' },
  'no-time': { zh: '檔案裡沒有時間，算不出配速。請匯出真的跑過的那一次。', en: 'This file has no times, so there is no pace. Please export a run you have done.' },
  'too-short': { zh: '路線不到 100 公尺，做不出影片。', en: 'The route is under 100 metres, too short for a video.' },
  'too-big': { zh: `檔案超過 ${LIMIT_MB} MB，請換一個。`, en: `The file is over ${LIMIT_MB} MB. Please choose another one.` },
  reading: { zh: '讀取檔案中…', en: 'Reading the file…' },
  ready: { zh: '路線好了。按「做成影片」就會開始，不需要再選什麼。', en: 'Your route is ready. Press “Make a video” to start.' },
};

/** A run that exists only in this tab: no address to copy, nothing to publish or delete, and the site is never asked about it. */
export const localSource = (route: RunRoute): MineSource => ({ founder: false, local: true, runs: [{ id: route.id, day: route.day, km: route.km, seconds: route.seconds, ascentM: route.ascentM }],
  route: async () => route, share: async () => {}, remove: async () => {}, removed: () => {} });

export function initRunVideo(root: HTMLElement, start = initRunFlyover): void {
  const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'zh');
  const [pick, input, note] = [root.querySelector<HTMLButtonElement>('[data-run-pick]')!, root.querySelector<HTMLInputElement>('[data-run-file]')!, root.querySelector<HTMLElement>('[data-run-note]')!];
  const cards = root.querySelector<HTMLElement>('[data-run-flyover]')!;
  const say = (key: keyof typeof TEXT) => { note.textContent = TEXT[key][lang()]; note.setAttribute('aria-busy', String(key === 'reading')); };
  cards.dataset.rfOnly = SAMPLE_ROUTE;
  let drop = start(root);
  pick.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > LIMIT_MB * 1024 * 1024) { say('too-big'); return; }
    say('reading');
    pick.disabled = true;
    try {
      const route = readRouteFile(await file.text());
      drop();
      delete cards.dataset.rfOnly;
      drop = start(root, 'local', undefined, localSource(route));
      say('ready');
      toolUsed('run-video');
    } catch (error) {
      say(error instanceof RouteFileError ? error.problem : 'unreadable');
    } finally { pick.disabled = false; }
  });
}
