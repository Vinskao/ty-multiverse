// What every standalone entry does: count the visit (anonymous, off in the cookie settings) and share its own address.
import { trackReaderEvent } from '../analytics/readerEvents';
import { visitCampaign, visitSource } from './source';

export function toolUsed(id: string | undefined): void {
  if (id) trackReaderEvent('tool_use', id);
}

export function startTool(doc: Document): void {
  const id = doc.body.dataset.tool ?? '';
  const campaign = visitCampaign(location.href);
  trackReaderEvent('tool_open', `${id}:${visitSource(location.href, doc.referrer)}${campaign ? `:${campaign}` : ''}`);
  const button = doc.querySelector<HTMLButtonElement>('[data-tool-share]');
  if (!button) return;
  const label = button.textContent ?? '';
  // The address goes out without where this visitor came from, so the next one is counted for the right place.
  const url = `${location.origin}${location.pathname}${new URL(location.href).searchParams.get('lang') === 'en' ? '?lang=en' : ''}`;
  button.addEventListener('click', async () => {
    trackReaderEvent('tool_use', `${id}:share`);
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title: doc.title, url }).catch(() => { /* closed without sharing */ }); return; }
    try { await navigator.clipboard.writeText(url); } catch { return; }
    button.textContent = button.dataset.done ?? label;
    setTimeout(() => { button.textContent = label; }, 2000);
  });
}
