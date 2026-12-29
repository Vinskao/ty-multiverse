// The character wall under Palais Levels: every picture in two drifting rows, reshuffled now and then.
import { showThumb, type MediaUrls } from './media';
import { writeStatus } from '../loading/loading';

const SHUFFLE_MS = 40_000;

/** A third in front, the rest behind. */
export function splitWall(files: string[]) {
  const front = Math.ceil(files.length / 3);
  return { front: files.slice(0, front), back: files.slice(front) };
}

function shuffle(row: HTMLElement) {
  const items = [...row.children] as HTMLElement[];
  if (items.length < 2) return;
  const before = new Map(items.map((item) => [item, item.getBoundingClientRect().left]));
  row.append(...items.map((item) => ({ item, order: Math.random() })).sort((a, b) => a.order - b.order).map(({ item }) => item));
  for (const item of items) {
    item.style.transition = 'none';
    item.style.transform = `translateX(${before.get(item)! - item.getBoundingClientRect().left}px)`;
  }
  requestAnimationFrame(() => items.forEach((item) => {
    item.style.transition = 'transform 800ms ease';
    item.style.transform = '';
  }));
}

export async function mountWall(root: HTMLElement, signal: AbortSignal, deps: { files: (refresh: boolean) => Promise<{ files: string[]; urls: MediaUrls }> }) {
  const front = root.querySelector<HTMLElement>('[data-front]')!, back = root.querySelector<HTMLElement>('[data-back]')!;
  const button = root.querySelector<HTMLButtonElement>('[data-refresh]')!, status = root.querySelector<HTMLElement>('[data-status]')!;
  const say = (text: string, waiting = false) => { writeStatus(status, text, waiting); status.hidden = !text; };

  async function load(refresh: boolean) {
    button.disabled = true;
    say(refresh ? '正在更新角色牆…' : '正在載入角色牆…', true);
    try {
      const { files, urls } = await deps.files(refresh);
      if (signal.aborted) return;
      const rows = splitWall(files);
      const fill = (box: HTMLElement, names: string[], className: string) => box.replaceChildren(...names.map((file) => {
        const item = Object.assign(document.createElement('div'), { className });
        const img = Object.assign(document.createElement('img'), { className: 'ad-image', alt: '', loading: 'lazy', decoding: 'async' } as const);
        showThumb(img, urls, file);
        item.append(img);
        return item;
      }));
      fill(front, rows.front, 'ad-front');
      fill(back, rows.back, 'ad-back');
      say(files.length ? '' : '目前沒有角色圖片。');
    } catch {
      if (!signal.aborted) say('角色牆載入失敗，請按「刷新牆面」再試一次。');
    } finally {
      button.disabled = false;
    }
  }

  button.addEventListener('click', () => void load(true), { signal });
  const clock = setInterval(() => { if (!document.hidden) [front, back].forEach(shuffle); }, SHUFFLE_MS);
  signal.addEventListener('abort', () => clearInterval(clock), { once: true });
  await load(false);
}
