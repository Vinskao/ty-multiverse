// Data cards (docs/SHARING.md): every table that says something on its own has an address, a picture and a share button. 2026-12-25.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { addCardShare, cardHtml, cardItem, resetCardList, wireCardShares, type ShareCard } from '../../src/scripts/cards/shareCards';
import { GET as picture } from '../../src/pages/api/share-image/[kind]/[id].png';

const both = (zh: string, en: string) => ({ zh, en });
const card: ShareCard = {
  kind: 'volume-week', issue: '2026-12-25', asOf: '2026-12-25', researcher: 'maya', more: '/stocks/', dated: both('資料到 2026-12-25', 'Data to 2026-12-25'),
  title: both('本週哪些股票爆大量', "This week's volume spikes"), lead: both('19 檔擠進前 10 大量。', '19 stocks.'), note: both('不代表會漲。', 'It does not say which way.'), source: both('證交所', 'TWSE'),
  columns: [{ zh: '股票', en: 'Stock' }, { zh: '哪幾天', en: 'Days', wide: true }, { zh: '數字', en: '', zhOnly: true }, { zh: '漲幅', en: 'Gain', number: true }],
  rows: [[both('<b>中磊</b> 5388', '<b>中磊</b> 5388'), both('週三第 1', 'Wed #1'), both('只有中文', '—'), { ...both('+9.9%', '+9.9%'), tone: 'up' }]],
};

beforeEach(() => { document.body.innerHTML = ''; resetCardList(); vi.stubGlobal('matchMedia', () => ({ matches: false })); });
afterEach(() => vi.unstubAllGlobals());

it('shows the table, the day of the data, who made it and where it comes from, in both languages', () => {
  document.body.innerHTML = cardHtml(card, true);
  expect(document.querySelectorAll('th[scope="col"]')).toHaveLength(4);
  expect(document.querySelector('tbody th')!.textContent).toBe('<b>中磊</b> 5388');   // text, never markup
  expect(document.querySelector('td[data-tone="up"]')!.textContent).toBe('+9.9%');
  expect(document.querySelector('td')!.getAttribute('data-label')).toBe('哪幾天');
  expect(document.querySelector('td')!.textContent).toBe('週三第\u00a01');
  for (const part of ['資料到 2026-12-25', '證交所', '不代表會漲。', 'Maya', '非投資建議']) expect(document.body.textContent).toContain(part);
  expect(document.querySelector<HTMLAnchorElement>('.data-card-more a')!.getAttribute('href')).toBe('/stocks/');
  document.body.innerHTML = cardHtml(card, false);
  expect(document.querySelectorAll('th[scope="col"]')).toHaveLength(3);   // the Chinese-only column is not shown half empty
  expect(document.body.textContent).toContain('Data to 2026-12-25');
  expect(document.body.textContent).not.toContain('資料到');
  // An English reader stays in English on the next page.
  expect([...document.querySelectorAll('.data-card-about a')].map(link => link.getAttribute('href'))).toEqual(['/about/?lang=en#researcher-maya', '/stocks/?lang=en']);
});

it('tells the truth about how often and which shares: a new table after every trading day, from the shares this site follows', () => {
  const words = readFileSync('src/scripts/tools/catalog.ts', 'utf8') + readFileSync('src/scripts/tools/promos.ts', 'utf8');
  expect(words).not.toMatch(/市場類的表每週一期|come out once a week|10 名的台股列出來/);
  expect(words).toContain('每個交易日收盤後出一期');
});

it('turns rows that do not fit a phone into blocks, and keeps a small table a table', () => {
  const table = (...cells: string[]) => { document.body.innerHTML = cardHtml({ ...card, columns: cells.map(() => ({ zh: '欄', en: 'Column', number: true })), rows: [cells.map(cell => both(cell, cell))] }, true); return document.querySelector('table')!.classList.contains('is-blocks'); };
  expect(table('2026-11', '3.7%', '2.9%', '4.0%', '-0.6 萬人')).toBe(false);
  expect(table('美國', '4.00–4.25%', '3.50–3.75%', '2026-12-10 升 0.25')).toBe(true);
  expect(table('一句很長很長很長很長很長很長很長很長很長的話', '2026')).toBe(false);   // two columns wrap by themselves
});

it('has an address and a preview picture of its own', () => {
  expect(cardItem(card, true)).toMatchObject({ path: '/tools/cards/volume-week/2026-12-25', image: '/api/share-image/cards/volume-week.2026-12-25.png', question: '本週哪些股票爆大量', share: '分享這張表' });
  expect(cardItem(card, false).title).toBe("This week's volume spikes (Data to 2026-12-25)");
});

it('puts a share button next to a live table that opens the snapshot, and none when there is no snapshot yet', async () => {
  const list = vi.fn().mockResolvedValue(Response.json({ kinds: [{ kind: 'volume-week', title: card.title, lead: card.lead, dated: card.dated, researcher: 'maya', issues: ['2026-12-25', '2026-12-18'] }] }));
  vi.stubGlobal('fetch', list);
  document.body.innerHTML = '<header></header><section></section>';
  const [head, other] = [...document.body.children] as HTMLElement[];
  await Promise.all([addCardShare(head, 'volume-week', true), addCardShare(other, 'revenue', true)]);
  expect(list).toHaveBeenCalledOnce();
  expect(other.children).toHaveLength(0);
  head.querySelector('button')!.click();
  expect(decodeURIComponent(head.querySelector<HTMLAnchorElement>('.share-menu a')!.href)).toContain('/tools/cards/volume-week/2026-12-25');
  await addCardShare(head, 'volume-week', false);   // the language changed: replaced, not added
  expect(head.querySelectorAll('.share-button')).toHaveLength(1);
  expect(head.querySelector('.share-button')!.textContent).toBe("Share this week's volume spikes");
});

it('folds the other cards of a page into one line and keeps it open after a language switch', async () => {
  const row = (kind: string, more: string) => ({ kind, more, title: card.title, lead: card.lead, dated: card.dated, researcher: 'maya', issues: ['2026-12-25'] });
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ kinds: [row('volume-week', '/stocks/'), row('exports', '/macro/')] })));
  document.body.innerHTML = '<div data-card-list="/stocks/" hidden></div><div data-card-list="/reports/" hidden></div>';
  await wireCardShares(document, true);
  const [stocks, reports] = [...document.querySelectorAll<HTMLElement>('[data-card-list]')];
  expect(reports.hidden).toBe(true);
  expect(stocks.hidden).toBe(false);
  expect(stocks.querySelector('summary')!.textContent).toBe('可以單獨分享的表（1）');
  expect([...stocks.querySelectorAll('a')].map(link => link.getAttribute('href'))).toEqual(['/tools/cards/volume-week/2026-12-25', '/tools/cards']);
  stocks.querySelector('details')!.open = true;
  await wireCardShares(document, false);
  expect(stocks.querySelector('details')!.open).toBe(true);
  expect(stocks.textContent).not.toMatch(/[一-鿿]/);
});

it('leaves the page alone while the market server is away', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('away')));
  document.body.innerHTML = '<header></header>';
  await addCardShare(document.body.firstElementChild as HTMLElement, 'volume-week', true);
  expect(document.body.firstElementChild!.children).toHaveLength(0);
});

it('serves the preview picture of an issue and refuses anything that is not one', async () => {
  const fetched = vi.fn().mockResolvedValue(new Response(new Uint8Array([1])));
  vi.stubGlobal('fetch', fetched);
  const ask = (id: string) => picture({ params: { kind: 'cards', id } } as never) as Promise<Response>;
  expect((await ask('volume-week.2026-12-25')).status).toBe(200);
  expect(String(fetched.mock.calls[0][0])).toMatch(/\/market\/publishing\/share-cards\/volume-week\/2026-12-25\/preview\.png$/);
  for (const id of ['volume-week', '../x.2026-12-25', 'volume-week.2026/12']) expect((await ask(id)).status).toBe(404);
  fetched.mockRejectedValue(new Error('away'));
  expect((await ask('volume-week.2026-12-25')).headers.get('Location')).toBe('/assets/tools/cards.png');
});

it('is wired to the live tables and to search engines', () => {
  const home = readFileSync('src/pages/index.astro', 'utf8');
  for (const kind of ['volume-week', 'macro-winds', 'report-topics']) expect(home).toContain(`data-card-share="${kind}"`);
  expect(readFileSync('src/scripts/index.ts', 'utf8').match(/wireCardShares\(document/g)).toHaveLength(2);   // on arrival and after a language switch
  expect(readFileSync('src/pages/sitemap.xml.ts', 'utf8')).toContain('cardPaths');
});
