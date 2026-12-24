// The introduction video: a poster on the home page that opens a player, with a button that shares the film's own page.
import { trackReaderEvent } from '../analytics/readerEvents';
import { shareButton } from '../share/share';
import { filmCaptions, filmShared } from './introFilm';

export function initProductIntro(language: () => string) {
  const opener = document.querySelector<HTMLButtonElement>('[data-product-intro-open]');
  const dialog = document.querySelector<HTMLDialogElement>('#product-intro-dialog');
  const video = dialog?.querySelector('video');
  if (!opener || !dialog || !video || opener.dataset.bound) return;
  opener.dataset.bound = 'true';

  const busy = (on: boolean) => (on ? dialog.setAttribute('aria-busy', 'true') : dialog.removeAttribute('aria-busy'));
  opener.addEventListener('click', () => {
    const english = language().toLowerCase().startsWith('en');
    filmCaptions(video, english);
    dialog.querySelector('[data-product-intro-share]')?.replaceChildren(
      shareButton(english ? 'Share this film' : '分享影片', () => filmShared(english, location.origin), !english, () => trackReaderEvent('tool_use', 'intro:share')));
    dialog.showModal();
    busy(true);
    video.play().catch(() => busy(false)); // the browser may want a press on the player itself
  });
  video.addEventListener('waiting', () => busy(true));
  for (const name of ['playing', 'pause', 'error']) video.addEventListener(name, () => busy(false));
  dialog.querySelector('[data-product-intro-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { video.pause(); busy(false); });
}
