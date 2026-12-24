// /tools/intro: the film with its words below it. Pressing a time plays the film from there.
import { filmCaptions } from '../home/introFilm';
import { toolUsed } from './start';

export function startFilmPage(doc: Document): void {
  const frame = doc.querySelector<HTMLElement>('[data-film]');
  const video = frame?.querySelector('video');
  const opener = frame?.querySelector<HTMLButtonElement>('[data-film-play]');
  if (!frame || !video || !opener) return;
  filmCaptions(video, doc.documentElement.lang.startsWith('en'));
  const busy = (on: boolean) => (on ? frame.setAttribute('aria-busy', 'true') : frame.removeAttribute('aria-busy'));
  const play = () => {
    opener.hidden = true;
    busy(true);
    video.play().catch(() => { busy(false); if (video.paused) opener.hidden = false; });
  };
  opener.addEventListener('click', play);
  for (const jump of doc.querySelectorAll<HTMLButtonElement>('[data-film-at]')) jump.addEventListener('click', () => {
    video.currentTime = Math.max(0, Number(jump.dataset.filmAt) - .3);   // the picture changes a moment before the words
    video.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    play();
  });
  video.addEventListener('waiting', () => busy(true));
  for (const name of ['playing', 'pause', 'error']) video.addEventListener(name, () => busy(false));
  video.addEventListener('playing', () => toolUsed('intro'), { once: true });
}
