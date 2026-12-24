import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { shareButton, SHARE_NETWORKS } from '../../src/scripts/share/share';
import { initPeerTool, peerItem, showPeerComparison, type PeerComparison } from '../../src/scripts/market/peerComparison';
import { GET } from '../../src/pages/api/share-image/[kind]/[id].png';

const both = (zh: string, en: string) => ({ zh, en });
const data: PeerComparison = { id: 'memory', name: both('記憶體', 'Memory'), figureRows: [], textRows: [],
  companies: [{ recordCode: '000660-KR', name: 'SK 海力士', nameEn: 'SK hynix', role: '', figures: {} }, { recordCode: '2408', name: '南亞科', role: '', figures: {} }],
  analysis: { asOf: '2026-12-23', summary: both('賺的錢來源不同', 'They earn differently'), rows: {}, differences: [], sources: [] } };
const url = 'https://tymultiverse.cc/tools/peers/memory';
const touch = (coarse: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: coarse }));
const hrefs = () => [...document.querySelectorAll<HTMLAnchorElement>('.share-menu a')].map(link => link.href);

beforeEach(() => {
  document.body.innerHTML = '';
  touch(false);
  Object.assign(window.location, { href: url, origin: 'https://tymultiverse.cc', pathname: '/tools/peers/memory' });
});
afterEach(() => { vi.unstubAllGlobals(); delete (navigator as { share?: unknown }).share; });

it('offers every network and the plain address on a computer, and closes again', async () => {
  const used = vi.fn();
  document.body.append(shareButton('分享', () => ({ title: '記憶體，誰比較強？', url }), true, used));
  const button = document.querySelector('button')!;
  button.click();
  expect(hrefs()).toHaveLength(SHARE_NETWORKS.length);
  for (const href of hrefs()) expect(decodeURIComponent(href)).toContain(url);
  expect(button.getAttribute('aria-expanded')).toBe('true');
  expect(used).toHaveBeenCalledOnce();
  document.body.click();
  expect(button.getAttribute('aria-expanded')).toBe('false');
});

it('opens the share sheet of a phone, and the menu when an app refuses it', async () => {
  touch(true);
  const share = vi.fn().mockResolvedValue(undefined);
  Object.assign(navigator, { share });
  document.body.append(shareButton('Share', () => ({ title: 'Memory', url }), false));
  document.querySelector('button')!.click();
  expect(share).toHaveBeenCalledWith({ title: 'Memory', url });
  await Promise.resolve();
  expect(hrefs()).toEqual([]);
  share.mockRejectedValueOnce(Object.assign(new Error(), { name: 'AbortError' }));
  document.querySelector('button')!.click();
  await new Promise(done => setTimeout(done));
  expect(hrefs()).toEqual([]);   // closed by the visitor
  share.mockRejectedValueOnce(Object.assign(new Error(), { name: 'NotAllowedError' }));
  document.querySelector('button')!.click();
  await vi.waitFor(() => expect(hrefs()).toHaveLength(SHARE_NETWORKS.length));
});

it('describes one comparison by itself in both languages', () => {
  const [zh, en] = [peerItem(data, true), peerItem(data, false)];
  expect(zh).toMatchObject({ path: '/tools/peers/memory', image: '/api/share-image/peers/memory.png', question: '記憶體，誰比較強？', description: '賺的錢來源不同' });
  expect(zh.title).toContain('SK 海力士、南亞科');
  expect(en.title).toBe('Memory: who is stronger? SK hynix, 南亞科');
  const seven = peerItem({ ...data, companies: Array(7).fill(data.companies[1]) }, true);
  expect(seven.title).toBe('記憶體誰比較強？南亞科、南亞科、南亞科等 7 家一次比');
  expect(en.description).toBe('They earn differently');
});

it('puts a share button for its own address next to a comparison shown inside another page', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json(data)));
  const host = document.createElement('div');
  document.body.append(host);
  await showPeerComparison(host, '/peers', 'memory', true);
  expect(host.querySelector('.peer-head h5')!.textContent).toBe('記憶體');
  host.querySelector<HTMLButtonElement>('.share-button')!.click();
  expect(decodeURIComponent(hrefs()[0])).toContain(url);
});

it('uses the table that came with the page and shares the group that is open', async () => {
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  const page = (links: string) => { document.body.innerHTML = `<section data-group="memory" data-links="${links}"><nav data-peer-groups><a data-group="memory" aria-current="page">記憶體</a></nav><div data-peer-table data-ready="memory"><p>table</p></div></section>`; return document.querySelector('section')!; };
  await initPeerTool(page('list'), '/peers', true);
  expect(document.querySelector('.peer-head h5')!.textContent).toBe('記憶體');
  expect(document.querySelector('[data-peer-table]')!.textContent).toContain('table');
  await initPeerTool(page('item'), '/peers', true);
  expect(document.querySelector('.peer-head')).toBeNull();   // the button at the top of that page shares it
  expect(fetcher).not.toHaveBeenCalled();
});

it('falls back to the picture of the service and refuses other addresses', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 404 })));
  const get = (kind: string, id: string) => GET({ params: { kind, id } } as never) as Promise<Response>;
  const away = await get('peers', 'memory');
  expect([away.status, away.headers.get('Location')]).toEqual([302, '/assets/tools/peers.png']);
  expect((await get('peers', '../x')).status).toBe(404);
  expect((await get('other', 'memory')).status).toBe(404);
  vi.stubGlobal('fetch', vi.fn(async () => new Response(new Uint8Array([1, 2]))));
  expect((await get('peers', 'memory')).headers.get('Content-Type')).toBe('image/png');
});
