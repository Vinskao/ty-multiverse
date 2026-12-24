// The introduction video: a poster on the home page that opens a player. The film speaks Chinese with Chinese words in the
// picture, so English readers get a caption track.
export function initProductIntro(language: () => string) {
  const opener = document.querySelector<HTMLButtonElement>('[data-product-intro-open]');
  const dialog = document.querySelector<HTMLDialogElement>('#product-intro-dialog');
  const video = dialog?.querySelector('video');
  if (!opener || !dialog || !video || opener.dataset.bound) return;
  opener.dataset.bound = 'true';

  const busy = (on: boolean) => (on ? dialog.setAttribute('aria-busy', 'true') : dialog.removeAttribute('aria-busy'));
  opener.addEventListener('click', () => {
    const english = language().toLowerCase().startsWith('en');
    for (const track of Array.from(video.textTracks)) track.mode = english ? 'showing' : 'disabled';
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
