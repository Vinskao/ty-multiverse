// The ranking of the tracked companies (docs/STANDALONE_TOOLS.md): order, what a figure says, comparing, and what visitors may see.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { figureText, firstView, initRanking, MOST, ranked, rankingHtml, rankingWords, type Company, type Ranking } from '../../src/scripts/tools/ranking';

const company = (recordCode: string, long: number | null, now: number | null, more: Partial<Company> = {}): Company => ({
  recordCode, code: recordCode.split('-')[0], market: recordCode.split('-')[1] ?? 'TW', name: `公司${recordCode}`, nameEn: `Company ${recordCode}`, day: '2026-12-29', lists: ['memory'],
  figures: { return: 20.6, growth: 42.4, cash: 21.1, safety: 59.6, earnings: 7, pe: 14.3, cashYield: 1.9, growthPrice: 2.48, revision: 4.9, sector: 'Technology', growthExpected: true }, ranks: { return: 91, growth: 46, cash: 85, safety: 87, earnings: 64, cashYield: 77, growthPrice: 47, revision: 40 },
  long, now, both: long === null || now === null ? null : Math.round((long + now) / 2), kind: long === null || now === null ? null : 'both', flags: [], ...more });
const data: Ranking = { day: '2026-12-29', compared: 6, sectors: { Technology: '科技', Industrials: '工業', Energy: '能源' }, companies: [
  company('1111', 90, 80, { flags: ['veryLow'] }), company('2222', 95, 40), company('3333-US', 50, 88), company('4444-JP', 40, 30, { figures: { sector: 'Industrials', earnings: -3 } }), company('5555', 60, 60), company('6666', 70, null)] };
const view = firstView(data);
const codes = (rows: Company[]) => rows.map(one => one.recordCode);

describe('the order', () => {
  it('follows the chosen score and leaves companies without one at the end', () => {
    expect(codes(ranked(data, view))).toEqual(['1111', '3333-US', '2222', '5555', '4444-JP', '6666']);
    expect(codes(ranked(data, { ...view, sort: 'long' }))).toEqual(['2222', '1111', '6666', '5555', '3333-US', '4444-JP']);
    expect(codes(ranked(data, { ...view, sort: 'now' })).at(-1)).toBe('6666');
  });
  it('filters by market and industry', () => {
    expect(codes(ranked(data, { ...view, market: 'US' }))).toEqual(['3333-US']);
    expect(codes(ranked(data, { ...view, sector: 'Industrials' }))).toEqual(['4444-JP']);
  });
  it('starts by comparing the first three', () => expect(view.picked).toEqual(['1111', '3333-US', '2222']));
});

describe('the figures', () => {
  const [one] = data.companies;
  it('are said the way people say them, in both languages', () => {
    expect([figureText(one, 'earnings', true), figureText(one, 'safety', true), figureText(one, 'revision', true)]).toEqual(['14.3 倍', '淨現金 60%', '+4.9%']);
    expect([figureText(one, 'earnings', false), figureText(one, 'safety', false)]).toEqual(['14.3×', 'net cash 60%']);
    expect(figureText(company('1', 1, 1, { figures: { safety: -75.1 } }), 'safety', true)).toBe('淨負債 75%');
  });
  it('say so when they are missing or a loss, never zero', () => {
    expect(figureText(data.companies[3], 'earnings', true)).toBe('預估虧損');
    expect(figureText(data.companies[3], 'cash', true)).toBe('沒有資料');
  });
  it('carry their warnings into the list', () => expect(rankingHtml(data, view, true)).toContain('本益比不到 5 倍'));
});

it('has no Chinese on the English page', () => expect(rankingHtml(data, view, false)).not.toMatch(/[\u4e00-\u9fff]/));

it('writes names as text', () => {
  const html = rankingHtml({ ...data, companies: [company('1111', 9, 9, { name: '<img src=x onerror=1>' })] }, view, true);
  expect(html).not.toContain('<img');
});

it('numbers the compared companies the same on the map and in the table', () => {
  document.body.innerHTML = rankingHtml(data, view, true);
  const dots = [...document.querySelectorAll('.rank-dot')].filter(dot => dot.textContent).map(dot => [dot.textContent, dot.getAttribute('data-pick')]).sort();
  const heads = [...document.querySelectorAll('.rank-table thead th')].map(head => [head.querySelector('.rank-number')!.textContent, head.querySelector('small')!.textContent]);
  expect(dots).toEqual(heads);
  expect(heads).toEqual([['1', '1111'], ['2', '3333-US'], ['3', '2222']]);
});

describe('the page', () => {
  let root: HTMLElement;
  const used = vi.fn();
  const click = (selector: string) => root.querySelector<HTMLElement>(selector)!.click();
  const compared = () => [...root.querySelectorAll('.rank-table thead small')].map(cell => cell.textContent);
  beforeEach(() => {
    used.mockClear();
    document.body.innerHTML = `<div data-rank>${rankingHtml(data, view, true)}<script type="application/json" data-ranking>${JSON.stringify(data)}</script></div>`;
    root = document.querySelector('[data-rank]')!;
  });
  afterEach(() => { document.body.innerHTML = ''; vi.restoreAllMocks(); });

  it('sorts, and adds and removes companies up to four', async () => {
    const request = vi.fn();
    await initRanking(root, true, used, request);
    expect(request).not.toHaveBeenCalled();
    click('[data-sort="long"]');
    expect(root.querySelector('.rank-list strong')!.textContent).toBe('公司2222');
    click('.rank-list [data-pick="5555"]');
    expect(compared()).toHaveLength(MOST);
    expect(document.activeElement?.getAttribute('data-pick')).toBe('5555');
    click('.rank-list [data-pick="6666"]');
    expect(compared()).toHaveLength(MOST);
    expect(root.querySelector('[data-rank-say]')!.textContent).toBe(rankingWords(true).full);
    click('.rank-table [data-pick="1111"]');
    expect(compared()).toEqual(['3333-US', '2222', '5555']);
    expect(used).toHaveBeenCalledTimes(3);
  });

  it('filters without losing the comparison', async () => {
    await initRanking(root, true, used, vi.fn());
    const field = root.querySelector<HTMLSelectElement>('[data-sector]')!;
    field.value = 'Industrials';
    field.dispatchEvent(new Event('change', { bubbles: true }));
    expect(root.querySelectorAll('.rank-list li')).toHaveLength(1);
    expect(compared()).toHaveLength(3);
  });

  it('asks again with the sign-in, and only then names a holding', async () => {
    expect(root.innerHTML).not.toContain('持股');
    vi.spyOn(window.localStorage, 'getItem').mockImplementation(key => (key === 'token' ? 'abc' : null));
    const more = { ...data, companies: [...data.companies, company('7777', 99, 99, { lists: ['holding'] })] };
    const request = vi.fn(async (..._: unknown[]) => Response.json(more));
    await initRanking(root, true, used, request as unknown as typeof fetch);
    expect(request.mock.calls[0]).toMatchObject(['/api/market/dashboard/ranking', { headers: { Authorization: 'Bearer abc' } }]);
    expect(root.querySelector('.rank-list li')!.textContent).toContain('持股');
  });

  it('says what to expect while there is no ranking yet', async () => {
    root.innerHTML = '<p class="wait is-block">載入排行…</p>';
    await initRanking(root, true, used, vi.fn(async () => new Response('', { status: 503 })));
    expect(root.textContent).toBe(rankingWords(true).waiting);
  });
});

it('never tells anybody to buy or sell', () => {
  const words = JSON.stringify([rankingWords(true), rankingWords(false)]) + readFileSync('src/pages/tools/ranking.astro', 'utf8');
  expect(words).not.toMatch(/買進|賣出|加碼|值得買|\bbuy now\b|\bsell\b/i);
});
