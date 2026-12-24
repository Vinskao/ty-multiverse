import { dailyPresenter } from '../home/dailyReading';

type Episode = { id: string; title: string; day: string; audio: string };

/** The player in the top bar: opens on the latest episode; older ones by step or from the list. */
export function initPodcastPlayer(root: ParentNode = document, load: typeof fetch = (...args) => fetch(...args)): void {
  const box = root.querySelector<HTMLElement>('#podcast-player');
  if (!box || box.dataset.bound) return;
  box.dataset.bound = 'true';
  const $ = <T extends Element>(selector: string) => box.querySelector<T>(selector)!;
  const opener = $<HTMLButtonElement>('[data-podcast-open]');
  const panel = $<HTMLElement>('#podcast-panel');
  const audio = $<HTMLAudioElement>('[data-podcast-audio]');
  const face = $<HTMLImageElement>('[data-podcast-face]');
  const title = $<HTMLElement>('[data-podcast-title]');
  const day = $<HTMLElement>('[data-podcast-day]');
  const older = $<HTMLButtonElement>('[data-podcast-older]');
  const newer = $<HTMLButtonElement>('[data-podcast-newer]');
  const list = $<HTMLOListElement>('[data-podcast-list]');
  let episodes: Episode[] = [];
  let at = 0;
  let loading = false;

  const show = (index: number, play: boolean) => {
    at = index;
    const episode = episodes[at];
    title.textContent = episode.title;
    day.textContent = episode.day;
    const presenter = dailyPresenter(episode.day);
    face.src = presenter.image;
    face.alt = presenter.name;
    face.hidden = false;
    audio.src = episode.audio;
    audio.dataset.feedback = `reading:${episode.day}`;
    older.disabled = at >= episodes.length - 1;
    newer.disabled = at <= 0;
    [...list.children].forEach((item, i) => item.firstElementChild?.setAttribute('aria-current', String(i === at)));
    if (play) void audio.play().catch(() => { /* the browser wants another tap; the controls are right there */ });
  };
  const fetchList = async () => {
    if (loading || episodes.length) return;
    loading = true;
    title.setAttribute('aria-busy', 'true');
    title.textContent = '載入節目中…';
    try {
      const response = await load('/api/podcast.json', { signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      episodes = (await response.json()).episodes ?? [];
      if (!episodes.length) throw new Error('No episodes');
      list.replaceChildren(...episodes.map((episode, i) => {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        const date = document.createElement('small');
        date.textContent = episode.day;
        const name = document.createElement('span');
        name.textContent = episode.title;
        button.append(date, name);
        button.addEventListener('click', () => show(i, true));
        item.append(button);
        return item;
      }));
      show(0, false);
    } catch {
      title.textContent = '節目暫時無法載入，關閉後再開啟可重試。';
    } finally {
      loading = false;
      title.removeAttribute('aria-busy');
    }
  };
  const setOpen = (open: boolean) => {
    panel.hidden = !open;
    opener.setAttribute('aria-expanded', String(open));
    if (open) void fetchList();
  };
  opener.addEventListener('click', () => setOpen(Boolean(panel.hidden)));
  older.addEventListener('click', () => { if (at < episodes.length - 1) show(at + 1, true); });
  newer.addEventListener('click', () => { if (at > 0) show(at - 1, true); });
  audio.addEventListener('play', () => { opener.dataset.playing = ''; });
  audio.addEventListener('pause', () => { delete opener.dataset.playing; });
  // Closing the panel never stops the sound: the button keeps showing that it plays.
  document.addEventListener('click', event => { if (!panel.hidden && !box.contains(event.target as Node)) setOpen(false); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) { setOpen(false); opener.focus(); } });
}
