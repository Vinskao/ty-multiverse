// One way to share anything on the site that has an address of its own (docs/SHARING.md): a phone opens its own share
// sheet, everything else gets the networks and "copy link". The networks fetch the title and the picture from the address.
import { iconPaths } from '../../components/IconPaths';

export type Shared = { title: string; url: string };
type Network = { name: string; icon: keyof typeof iconPaths; to: (shared: Shared) => string };
const e = encodeURIComponent;
export const SHARE_NETWORKS: Network[] = [
  { name: 'LINE', icon: 'line-logo', to: ({ url }) => `https://social-plugins.line.me/lineit/share?url=${e(url)}` },
  { name: 'Threads', icon: 'threads-logo', to: ({ title, url }) => `https://www.threads.com/intent/post?text=${e(title)}&url=${e(url)}` },
  { name: 'Facebook', icon: 'facebook-logo', to: ({ url }) => `https://www.facebook.com/sharer/sharer.php?u=${e(url)}` },
  { name: 'X', icon: 'x-logo', to: ({ title, url }) => `https://x.com/intent/post?text=${e(title)}&url=${e(url)}` },
  { name: 'LinkedIn', icon: 'linkedin-logo', to: ({ url }) => `https://www.linkedin.com/sharing/share-offsite/?url=${e(url)}` },
];

/** Gives a button its menu. `what` is asked at the press, because the page may have moved on to another item. */
export function wireShare(button: HTMLButtonElement, what: () => Shared, zh: boolean, used?: () => void): void {
  const doc = button.ownerDocument;
  const box = doc.createElement('span');
  box.className = 'share';
  const menu = doc.createElement('span');
  menu.className = 'share-menu';
  menu.hidden = true;
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', zh ? '分享到' : 'Share to');
  button.replaceWith(box);
  box.append(button, menu);
  button.setAttribute('aria-expanded', 'false');
  const show = (open: boolean) => { menu.hidden = !open; button.setAttribute('aria-expanded', String(open)); };

  const build = () => {
    const shared = what();
    const copy = doc.createElement('button');
    copy.type = 'button';
    copy.className = 'share-copy';
    copy.textContent = zh ? '複製連結' : 'Copy link';
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(shared.url); copy.textContent = zh ? '已複製' : 'Copied'; }
      catch { copy.textContent = shared.url; }   // nothing may be copied here: show the address, so it can be selected
    });
    menu.replaceChildren(...SHARE_NETWORKS.map(network => {
      const link = doc.createElement('a');
      link.href = network.to(shared);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.title = network.name;
      link.setAttribute('aria-label', zh ? `分享到 ${network.name}` : `Share to ${network.name}`);
      link.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">${iconPaths[network.icon]}</svg>`;
      return link;
    }), copy);
  };

  button.addEventListener('click', async () => {
    used?.();
    if (!menu.hidden) { show(false); return; }
    if (typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches) {
      // Browsers inside other apps have the function but may refuse it: they get the menu.
      try { await navigator.share(what()); return; } catch (error) { if ((error as Error)?.name === 'AbortError') return; }
    }
    build();
    show(true);
  });
  box.addEventListener('keydown', event => { if (event.key === 'Escape' && !menu.hidden) { show(false); button.focus(); } });
  doc.addEventListener('click', event => { if (!menu.hidden && !box.contains(event.target as Node)) show(false); });
}

/** A new share button, already wired. */
export function shareButton(text: string, what: () => Shared, zh: boolean, used?: () => void): HTMLElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'share-button';
  button.textContent = text;
  const holder = document.createElement('span');
  holder.append(button);
  wireShare(button, what, zh, used);
  return holder.firstElementChild as HTMLElement;
}
