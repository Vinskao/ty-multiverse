import { afterEach, expect, it, vi } from 'vitest';
import sharp from 'sharp';
import { encode } from 'uqr';
import { GET } from '../../src/pages/api/run-qr/[id].svg';
import type { RunRoute } from '../../src/scripts/home/runFlyover';
import { initRunFlyover } from '../../src/scripts/home/runFlyoverPanel';

const id = '46fe8ae8-0177-45f4-b31a-6b516857b0a2';
afterEach(() => vi.unstubAllGlobals());
const ask = (which: string, query = '') => GET({ params: { id: which }, url: new URL(`https://x/api/run-qr/${which}.svg${query}`) } as any) as Response;

it('draws the address of the run, with the share menu ready for Instagram', async () => {
  const answer = ask(id);
  expect(answer.headers.get('Content-Type')).toBe('image/svg+xml');
  // Read the picture back, square by square, and compare it with the code of the address.
  const wanted = encode(`https://tymultiverse.cc/run/${id}?share=instagram`, { border: 3 });
  const { data } = await sharp(Buffer.from(await answer.text())).resize(wanted.size * 5, wanted.size * 5, { kernel: 'nearest' }).flatten({ background: '#fff' }).greyscale().raw().toBuffer({ resolveWithObject: true });
  const drawn = wanted.data.map((row, y) => row.map((_, x) => data[(y * 5 + 2) * wanted.size * 5 + x * 5 + 2] < 128));
  expect(drawn).toEqual(wanted.data);
});
it('never makes a code for anything else', () => {
  expect(ask('https://example.com').status).toBe(404);
  expect(ask('a').status).toBe(404);
});
it('keeps English on the phone', async () => {
  expect(await ask(id, '?lang=en').text()).not.toBe(await ask(id).text());
});

const d = Array.from({ length: 201 }, (_, i) => i * 10);
const route: RunRoute = { id, day: '2026-01-02', km: 2, seconds: 800, ascentM: null,
  segments: [{ d, t: d.map(m => m * 0.4), lon: d.map(m => 20 + m / 1e5), lat: d.map(() => 10), alt: d.map(() => null), hr: d.map(() => null) }] };
/** The run's own page on a phone or a computer; the site has its film. */
async function page(search: string, touch: boolean) {
  vi.stubGlobal('location', { search, hash: '', origin: 'https://x' });
  document.body.innerHTML = `<section data-run-flyover data-rf-only="${id}"><p data-rf-status></p><div data-rf-cards></div></section>`;
  vi.stubGlobal('matchMedia', () => ({ matches: touch }));
  vi.stubGlobal('fetch', async (url: string) => String(url).includes('/run-film/') ? new Response('film', { headers: { 'Content-Type': 'video/mp4' } }) : new Response(null, { status: 404 }));
  Object.assign(navigator, { canShare: () => true, share: vi.fn(async () => {}) });
  URL.createObjectURL = () => 'blob:x';
  URL.revokeObjectURL = () => {};
  const { segments, ...summary } = route;
  const start = vi.fn();
  initRunFlyover(document, 'https://x/tymb', { fetch: (async (url: string) => ({ ok: true, json: async () => ({ data: url.endsWith('/routes') ? [summary] : route }) })) as any,
    lang: () => 'zh', onLang: () => {}, calm: () => true, roads: async marks => marks, map: async () => ({ show: start, overview: vi.fn(), destroy: vi.fn(), mark: vi.fn() }) });
  await vi.waitFor(() => expect(document.querySelector('.rf-replay')).toHaveProperty('hidden', false));
  return document.querySelector<HTMLElement>('.rf-share-menu')!;
}

it('a phone that scanned the code has the menu open and one button left to press', async () => {
  const menu = await page('?share=instagram', true);
  await vi.waitFor(() => expect(menu.hidden).toBe(false));
  await vi.waitFor(() => expect(menu.querySelector('.rf-primary')?.textContent).toBe('分享到 Instagram'));
  expect(menu.querySelector<HTMLElement>('.rf-qr')!.hidden).toBe(true);
  document.body.click();   // answering the cookie notice
  expect(menu.hidden).toBe(false);
  menu.querySelector<HTMLElement>('.rf-primary')!.click();
  expect(navigator.share).toHaveBeenCalledOnce();
});
it('a computer shows the code for Instagram and saves nothing by itself', async () => {
  const menu = await page('', false);
  expect(menu.hidden).toBe(true);
  document.querySelector<HTMLElement>('.rf-share')!.click();
  await vi.waitFor(() => expect(menu.querySelector('video')).not.toBeNull());
  const saved = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  const opened = vi.fn();
  vi.stubGlobal('open', opened);
  menu.querySelector<HTMLElement>('[data-network="instagram"]')!.click();
  const code = menu.querySelector<HTMLImageElement>('.rf-qr')!;
  expect([code.hidden, code.getAttribute('src')]).toEqual([false, `/api/run-qr/${id}.svg`]);
  expect(menu.textContent).toContain('限時動態只能用手機發');
  expect(saved).not.toHaveBeenCalled();
  expect(opened).not.toHaveBeenCalled();
  menu.querySelector<HTMLElement>('[data-network="facebook"]')!.click();
  expect(code.hidden).toBe(true);
  expect(saved).toHaveBeenCalledOnce();
});
