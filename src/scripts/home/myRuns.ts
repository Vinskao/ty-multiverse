import { formatNumber } from '../format/numbers';
import { initRunFlyover, type MineSource, type OwnRun } from './runFlyoverPanel';

// The signed-in person's own runs (page /run and the invitation on the home page). Who they are is decided by the server
// from the sign-in alone; the founder's account gets the founder's records, the same ones the phone uploads to.

const LIMIT_MB = 30;
const token = () => { try { return localStorage.getItem('token') || localStorage.getItem('accessToken'); } catch { return null; } };
const appLang = () => (window as any).AppLang;
const t = (zh: string, en: string) => (appLang()?.get() === 'zh' ? zh : en);
const pause = (ms: number) => new Promise(done => setTimeout(done, ms));

export class SignedOut extends Error {}

/** A sign-in renewed just after opening the page arrives a moment later, so a refused call waits for it once. */
export async function callWithSignIn(url: string, init: RequestInit = {}, waitMs = 8000): Promise<Response> {
  const send = (now: string) => fetch(url, { ...init, cache: 'no-store', headers: { Accept: 'application/json', ...init.headers, Authorization: `Bearer ${now}` } });
  const first = token();
  if (!first) throw new SignedOut();
  const answer = await send(first);
  if (answer.status !== 401) return answer;
  for (let waited = 0; waited < waitMs; waited += 500) {
    await pause(500);
    const next = token();
    if (!next) break;
    if (next !== first) {
      const again = await send(next);
      if (again.status === 401) break;
      return again;
    }
  }
  throw new SignedOut();
}

const BASE = import.meta.env.PUBLIC_TYMB_URL || '/tymb';
const address = () => `${BASE}/my-runs`;
async function ask(path = '', init?: RequestInit): Promise<any> {
  const answer = await callWithSignIn(address() + path, init);
  if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
  return (await answer.json()).data;
}
export const listMine = (): Promise<{ founder: boolean; runs: OwnRun[] }> => ask();

const one = (id: string) => `/${encodeURIComponent(id)}`;
export const mineSource = (founder: boolean, runs: OwnRun[], removed: () => void): MineSource => ({
  founder, runs, removed,
  route: id => ask(one(id)),
  share: (id, shared) => ask(`${one(id)}/sharing`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shared }) }),
  remove: id => ask(one(id), { method: 'DELETE' }),
});

export type UploadResult = 'saved' | 'type' | 'unreadable' | 'full' | 'big' | 'indoor' | 'often' | 'failed';
export async function uploadRun(file: File): Promise<UploadResult> {
  if (!/\.tcx$/i.test(file.name)) return 'type';
  if (file.size > LIMIT_MB * 1024 * 1024) return 'big';
  const answer = await callWithSignIn('/api/my-runs', { method: 'POST', body: file, headers: { 'Content-Type': 'application/octet-stream' } });
  if (!answer.ok) return ({ 400: 'unreadable', 409: 'full', 413: 'big', 422: 'indoor', 429: 'often' } as Record<number, UploadResult>)[answer.status] ?? 'failed';
  const saved = (await answer.json().catch(() => null))?.data;
  return saved?.route === 'none' ? 'indoor' : saved?.route === 'failed' ? 'failed' : 'saved';   // only the founder's answer names the route
}

const words = (result: UploadResult) => ({
  saved: t('已存好', 'saved'),
  type: t('這不是 TCX 檔', 'this is not a TCX file'),
  unreadable: t('讀不懂這個檔案', 'the file could not be read'),
  full: t('已經存滿 200 筆，請先刪掉不要的', 'you already have 200 runs; delete some first'),
  big: t(`檔案超過 ${LIMIT_MB} MB`, `the file is over ${LIMIT_MB} MB`),
  indoor: t('沒有戶外路線，或距離太短（頭尾各 300 公尺不顯示）', 'no outdoor route, or too short (300 m at each end is left out)'),
  often: t('這一小時傳太多次了，請晚點再傳', 'too many uploads this hour; try again later'),
  failed: t('網站暫時沒有回應，請再試一次', 'the site did not answer; please try again'),
}[result]);

/** The page /run: a guide and a sample for visitors, their own maps once signed in. */
export function initMyRuns(root: ParentNode = document): void {
  const page = root.querySelector<HTMLElement>('[data-my-runs]');
  if (!page || page.dataset.bound) return;
  page.dataset.bound = 'true';
  const part = <T extends HTMLElement = HTMLElement>(name: string) => page.querySelector<T>(`[data-my-${name}]`)!;
  const [status, guide, tip, result, erase] = [part('status'), part<HTMLDetailsElement>('guide'), part<HTMLDetailsElement>('tip'), part('result'), part<HTMLButtonElement>('erase')];
  const [pick, input] = [part<HTMLButtonElement>('pick'), part<HTMLInputElement>('file')];
  const flyover = page.querySelector<HTMLElement>('[data-run-flyover]')!;
  let state: 'loading' | 'out' | 'expired' | 'in' | 'failed' = 'loading';
  let founder = false;
  let count = 0;
  let uploading: { at: number; of: number } | null = null;
  let results: [string, UploadResult][] = [];
  let erasing: '' | 'sure' | 'busy' | 'failed' = '';
  let drop: () => void = () => {};
  let turn = 0;
  let gone = false;

  const label = () => {
    page.dataset.state = state;
    page.querySelectorAll<HTMLElement>('[data-when]').forEach(element => {
      element.hidden = !element.dataset.when!.split(' ').includes(state === 'expired' ? 'out' : state);
    });
    page.querySelectorAll<HTMLElement>('[data-member]').forEach(element => { element.hidden = state !== 'in' || founder || !count; });
    status.textContent = { loading: t('載入中…', 'Loading…'), out: '', in: founder && count ? t('這是創辦人帳號：手機和這一頁傳的都存在同一份紀錄，並公開在首頁。', 'This is the founder account: the phone and this page write to the same records, which are public on the home page.') : '',
      expired: t('登入已經過期，請再登入一次。', 'Your sign-in has expired. Please sign in again.'),
      failed: t('你的紀錄暫時無法載入，請重新整理再試。', 'Your runs could not be loaded. Please reload the page.') }[state];
    status.hidden = !status.textContent;
    status.setAttribute('aria-busy', String(state === 'loading'));
    part('heading').textContent = state === 'in' && count ? t(`我的紀錄（${count} 筆）`, `My runs (${count})`) : t('範例：創辦人最近一次跑步', 'Example: the founder’s latest run');
    pick.disabled = Boolean(uploading);
    pick.textContent = uploading ? t(`上傳中 ${uploading.at}/${uploading.of}…`, `Uploading ${uploading.at}/${uploading.of}…`) : t('選擇 TCX 檔', 'Choose TCX files');
    pick.setAttribute('aria-busy', String(Boolean(uploading)));
    result.replaceChildren(...results.map(([name, how]) => { const line = document.createElement('li'); line.textContent = `${name}：${words(how)}`; return line; }));
    erase.textContent = { '': t('刪除我的全部紀錄', 'Delete all my runs'), sure: t('確定全部刪除？不能復原，再按一次', 'Delete everything? This cannot be undone. Press again'), busy: t('刪除中…', 'Deleting…'), failed: t('沒有刪除成功，再按一次', 'Not deleted. Press again') }[erasing];
    erase.disabled = erasing === 'busy';
  };

  const showSample = () => {
    drop();
    flyover.dataset.rfNewest = '';
    drop = initRunFlyover(page, BASE);
  };
  const load = async () => {
    const mine = ++turn;
    if (!token()) { state = state === 'in' || state === 'expired' ? 'expired' : 'out'; count = 0; guide.open = true; label(); showSample(); return; }
    try {
      const answer = await listMine();
      if (mine !== turn || gone) return;
      founder = answer.founder;
      count = answer.runs.length;
      state = 'in';
      label();
      if (!count) { guide.open = true; showSample(); return; }
      guide.open = false;
      drop();
      delete flyover.dataset.rfNewest;
      drop = initRunFlyover(page, BASE, undefined, mineSource(founder, answer.runs, () => { count--; label(); if (!count) void load(); }));
    } catch (error) {
      if (mine !== turn || gone) return;
      state = error instanceof SignedOut ? 'expired' : 'failed';
      count = 0;
      label();
      if (state === 'expired') { guide.open = true; showSample(); } else console.warn('My runs unavailable', error);
    }
  };

  pick.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const files = [...(input.files ?? [])];
    input.value = '';
    if (!files.length || uploading) return;
    results = [];
    for (const [i, file] of files.entries()) {
      uploading = { at: i + 1, of: files.length };
      label();
      try { results.push([file.name, await uploadRun(file)]); }
      catch (error) {
        if (error instanceof SignedOut) { uploading = null; state = 'expired'; label(); return; }
        results.push([file.name, 'failed']);
      }
    }
    uploading = null;
    label();
    if (results.some(([, how]) => how === 'saved')) { await load(); tip.open = true; }
  });
  erase.addEventListener('click', async () => {
    if (erasing === '') { erasing = 'sure'; label(); setTimeout(() => { if (erasing === 'sure') { erasing = ''; label(); } }, 6000); return; }
    erasing = 'busy';
    label();
    try { await ask('', { method: 'DELETE' }); erasing = ''; results = []; await load(); } catch (error) { console.warn('Runs not deleted', error); erasing = 'failed'; }
    label();
  });

  let known = token();
  const signInChanged = () => { if (Boolean(known) !== Boolean(token())) void load(); known = token(); };
  document.addEventListener('tym:auth-changed', signInChanged);
  document.addEventListener('astro:before-swap', () => { gone = true; document.removeEventListener('tym:auth-changed', signInChanged); }, { once: true });
  appLang()?.onChange(label);
  label();
  void load();
}

/** The card under the founder's map on the home page. It stays hidden for the founder, and until a signed-in answer is there. */
export function initRunInvite(root: ParentNode = document): void {
  const card = root.querySelector<HTMLElement>('[data-run-invite]');
  if (!card || card.dataset.bound) return;
  card.dataset.bound = 'true';
  const [title, text, action] = ['title', 'text', 'action'].map(name => card.querySelector<HTMLElement>(`[data-invite-${name}]`)!);
  let latest: OwnRun | null = null;
  const label = () => {
    title.textContent = latest ? t(`你的最近一次：${formatNumber(latest.km, 'decimal')} 公里`, `Your latest: ${formatNumber(latest.km, 'decimal')} km`) : t('你也可以建立自己的 3D 跑步地圖', 'Make a 3D map of your own runs');
    text.textContent = latest ? t(`${latest.day}，在 3D 地圖上再看一次`, `${latest.day}, see it again on the 3D map`) : t('上傳跑步 App 匯出的 TCX 檔，只有你自己看得到', 'Upload the TCX file from your running app. Only you can see it');
    action.textContent = latest ? t('看我的地圖', 'Open my map') : t('開始', 'Start');
  };
  const load = async () => {
    latest = null;
    if (token()) {
      card.hidden = true;
      try {
        const answer = await listMine();
        if (answer.founder) return;
        latest = answer.runs[0] ?? null;
      } catch (error) { if (!(error instanceof SignedOut)) console.warn('My runs unavailable', error); }
    }
    label();
    card.hidden = false;
  };
  appLang()?.onChange(label);
  void load();
}
