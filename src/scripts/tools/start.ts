// What every standalone entry does: count the visit (anonymous, off in the cookie settings) and share its own address.
import { trackReaderEvent } from '../analytics/readerEvents';
import { wireShare } from '../share/share';
import { visitCampaign, visitSource } from './source';

export function toolUsed(id: string | undefined): void {
  if (id) trackReaderEvent('tool_use', id);
}

/** Moving between the pages of one service (another industry, the other language) is not another visit. */
function cameFromSameTool(id: string, address: string, referrer: string): boolean {
  try { const from = new URL(referrer); return from.host === new URL(address).host && new RegExp(`^/tools/${id}(/|$)`).test(from.pathname); } catch { return false; }
}

export function startTool(doc: Document): void {
  const id = doc.body.dataset.tool ?? '';
  const campaign = visitCampaign(location.href);
  if (!cameFromSameTool(id, location.href, doc.referrer)) trackReaderEvent('tool_open', `${id}:${visitSource(location.href, doc.referrer)}${campaign ? `:${campaign}` : ''}`);
  const button = doc.querySelector<HTMLButtonElement>('[data-tool-share]');
  if (!button) return;
  const en = new URL(location.href).searchParams.get('lang') === 'en';
  // The address goes out without where this visitor came from, so the next one is counted for the right place.
  const url = `${location.origin}${location.pathname}${en ? '?lang=en' : ''}`;
  wireShare(button, () => ({ title: doc.querySelector('h1')?.textContent?.trim() || doc.title, url }), !en, () => trackReaderEvent('tool_use', `${id}:share`));
}
