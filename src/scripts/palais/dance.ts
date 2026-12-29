// Palais Dance: one card per character that has videos. A card plays its videos forwards, backwards and on to the next one,
// but only while it is on screen (docs/PALAIS_SYSTEMS.md).
import { writeStatus } from '../loading/loading';
export interface DanceDeps {
  /** Character to video file names, from the shared media list. */
  videos: (refresh: boolean) => Promise<Record<string, string[]>>;
  url: (file: string) => string;
  save: (blob: Blob, file: string) => void;
}
const REVERSE_STEP = 1 / 30;
/** "Miku2" of Miku is shown as "Miku 2". */
export const videoTitle = (name: string, file: string) => (file === name ? name : `${name} ${file.slice(name.length)}`);
export const safeFileName = (title: string) => `${title.replace(/[<>:"/\\|?*]/g, '_').trim()}.mp4`;

/** Plays the videos of one card. Returns what to call when the card comes on or goes off screen. */
export function playCard(videos: HTMLVideoElement[], signal: AbortSignal) {
  let index = 0, visible = false, frame = 0, backwards = false;
  const current = () => videos[index];
  const load = (video: HTMLVideoElement) => { if (video.preload !== 'auto') video.preload = 'auto'; };

  function step() {
    const video = current();
    if (!visible || signal.aborted) { frame = 0; return; }
    // Wait for the last jump to be drawn, otherwise the browser only shows the first and the last picture.
    if (!video.seeking) {
      if (video.currentTime <= 0.1) { frame = 0; backwards = false; next(); return; }
      video.currentTime = Math.max(0, video.currentTime - REVERSE_STEP);
    }
    frame = requestAnimationFrame(step);
  }
  function next() {
    current().classList.remove('active');
    index = (index + 1) % videos.length;
    current().currentTime = 0;
    current().classList.add('active');
    run();
  }
  function run() {
    if (!visible || signal.aborted) return;
    const video = current();
    load(video);
    if (backwards) { if (!frame) frame = requestAnimationFrame(step); return; }
    video.play().then(() => load(videos[(index + 1) % videos.length])).catch(() => undefined); // not ready: canplay calls again
  }
  for (const video of videos) {
    video.addEventListener('ended', () => { if (video !== current()) return; backwards = true; run(); }, { signal });
    video.addEventListener('canplay', () => { if (video === current() && video.paused && !backwards) run(); }, { signal });
    // A broken file must not stop the others.
    video.addEventListener('error', () => { if (video === current() && videos.length > 1) next(); }, { signal });
  }
  signal.addEventListener('abort', () => { cancelAnimationFrame(frame); videos.forEach((video) => { video.pause(); video.removeAttribute('src'); }); }, { once: true });
  return (nowVisible: boolean) => {
    if (visible === nowVisible) return;
    visible = nowVisible;
    if (visible) run(); else { current().pause(); cancelAnimationFrame(frame); frame = 0; }
  };
}

export async function mountDance(root: HTMLElement, signal: AbortSignal, deps: DanceDeps) {
  const $ = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const status = $('[data-status]'), text = $('[data-status] span'), grid = $('[data-videos]');
  const downloadButton = $<HTMLButtonElement>('[data-download]'), refreshButton = $<HTMLButtonElement>('[data-refresh]');
  const show = new Map<Element, (visible: boolean) => void>();
  let list: { title: string; url: string }[] = [];
  let round: AbortController | null = null;

  function say(kind: 'loading' | 'complete' | 'error', message: string) {
    writeStatus(text, message, kind === 'loading');
    status.classList.toggle('loading-complete', kind === 'complete');
    status.classList.toggle('loading-error', kind === 'error');
    status.classList.toggle('hidden', !message);
  }

  async function load(refresh: boolean) {
    round?.abort();
    const mine = round = new AbortController();
    const stop = () => mine.abort();
    signal.addEventListener('abort', stop, { once: true });
    refreshButton.disabled = downloadButton.disabled = true;
    say('loading', refresh ? '正在重新檢查影片…' : '正在載入影片清單…');
    try {
      const groups = Object.entries(await deps.videos(refresh)).sort(([a], [b]) => a.localeCompare(b));
      if (mine.signal.aborted) return;
      list = groups.flatMap(([name, files]) => files.map((file) => ({ title: videoTitle(name, file), url: deps.url(file) })));
      show.clear();
      const observer = 'IntersectionObserver' in window
        ? new IntersectionObserver((entries) => entries.forEach((entry) => show.get(entry.target)?.(entry.isIntersecting && entry.intersectionRatio > 0.3)), { threshold: [0, 0.3, 0.6] })
        : null;
      mine.signal.addEventListener('abort', () => observer?.disconnect(), { once: true });
      grid.replaceChildren(...groups.map(([name, files]) => {
        const card = Object.assign(document.createElement('div'), { className: 'video-item' });
        const box = Object.assign(document.createElement('div'), { className: 'video-container' });
        const videos = files.map((file, index) => {
          const video = Object.assign(document.createElement('video'), { className: `dance-video${index ? '' : ' active'}`, muted: true, playsInline: true, preload: index ? 'none' : 'metadata' });
          video.src = deps.url(file);
          return video;
        });
        const overlay = Object.assign(document.createElement('div'), { className: 'video-overlay' });
        overlay.append(Object.assign(document.createElement('div'), { className: 'video-title', textContent: name }));
        box.append(...videos, overlay);
        card.append(box);
        const visible = playCard(videos, mine.signal);
        if (observer) { show.set(card, visible); observer.observe(card); } else visible(true);
        return card;
      }));
      say(groups.length ? 'complete' : 'error', groups.length ? '' : '目前沒有影片。');
    } catch {
      if (!mine.signal.aborted) say('error', '影片清單載入失敗，請按「重新檢查影片」再試一次。');
    } finally {
      if (!mine.signal.aborted) { refreshButton.disabled = false; downloadButton.disabled = !list.length; }
    }
  }

  refreshButton.addEventListener('click', () => void load(true), { signal });
  downloadButton.addEventListener('click', async () => {
    if (!list.length || !confirm(`確定要下載全部 ${list.length} 個影片嗎？下載時請保持頁面開啟。`)) return;
    const label = downloadButton.textContent;
    downloadButton.disabled = true;
    const failed: string[] = [];
    for (const [index, { title, url }] of list.entries()) {
      if (signal.aborted) return;
      say('loading', `正在下載 ${title}（${index + 1}/${list.length}）`);
      try {
        const response = await fetch(url, { signal });
        if (!response.ok) throw new Error(String(response.status));
        deps.save(await response.blob(), safeFileName(title));
        await new Promise((resolve) => setTimeout(resolve, 300)); // browsers drop downloads that come too fast
      } catch { failed.push(title); }
    }
    if (signal.aborted) return;
    say(failed.length ? 'error' : 'complete', failed.length ? `下載完成，${failed.length} 個失敗：${failed.join('、')}` : `已下載 ${list.length} 個影片`);
    downloadButton.disabled = false;
    downloadButton.textContent = label;
  }, { signal });

  await load(false);
}
