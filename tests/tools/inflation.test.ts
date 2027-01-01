// How widely prices are rising (/tools/inflation): what the reading says, who crossed 3%, the chart and the two languages.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import zhNames from '../../src/storages/pceNames.json';
import { crossings, inflationHtml, inflationWords, initInflation, itemName, reading, spanRows, type Breadth, type Item, type Month } from '../../src/scripts/tools/inflation';

const monthAt = (i: number) => `${2014 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
const month = (name: string, count: number, more: Partial<Month> = {}): Month => ({ month: name, items: 200, count, weight: count - 5, coreCount: count, coreWeight: count, faster: 50, pce: 3.8, core: 3.4, coreMonth: 0.2, services: 3.7, goods: 2.1, housing: 3.4, ...more });
const item = (name: string, change: number, lastMonth: number | null, weight = 1): Item => ({ name, group: 'Services', core: true, weight, change, lastMonth, threeMonths: null });
// 2014-01 … 2026-11: 30% before, then the last four months.
const history = Array.from({ length: 155 }, (_, i) => month(monthAt(i), 30));
const withEnd = (...counts: number[]) => [...history.slice(0, -counts.length), ...counts.map((count, i) => month(history[history.length - counts.length + i].month, count))];
const data = (rows = withEnd(50, 51, 52, 56)): Breadth => ({ month: '2026-11', threshold: 3, published: '2026-12-23', history: rows,
  bands: [{ from: null, to: 0, count: 15, weight: 12 }, { from: 0, to: 2, count: 17, weight: 15 }, { from: 2, to: 3, count: 12, weight: 22 }, { from: 3, to: 5, count: 30, weight: 35 }, { from: 5, to: null, count: 26, weight: 16 }],
  groups: [{ name: 'Transportation services', change: 6.1, before: 5.2, items: 12, fast: 9, weight: 3.3, fastWeight: 80 }],
  items: [item('Air transportation', 17.5, 2.9, 1.1), item('Eggs', -20, 4, 0.1), item('Exactly three', 3, 3.1), item('New <b>line</b>', 1, null)] });

describe('the reading', () => {
  it.each([[[50, 51, 52, 56], 'wider', 6], [[50, 51, 52, 53], 'wider', 3], [[50, 51, 52, 52.9], 'steady', 2.9], [[56, 53, 52, 50], 'narrower', -6]] as [number[], string, number][])('%j is %s', (counts, turn, points) => {
    expect(reading(data(withEnd(...counts)))).toMatchObject({ turn, points, past: counts[0] });
  });
  it('compares with 2015 to 2019 and counts an item at exactly 3%', () => expect(reading(data())).toMatchObject({ normal: 30, fast: 2 }));
  it('names what crossed 3% since last month, and leaves out an item without a figure a month ago', () => {
    const { up, down } = crossings(data());
    expect([up.map(one => one.name), down.map(one => one.name)]).toEqual([['Air transportation'], ['Eggs']]);
  });
});

describe('the page', () => {
  it('opens with the share, the direction and the month', () => {
    const html = inflationHtml(data(), true);
    expect(html).toContain('<strong>56%</strong>');
    expect(html).toContain('正在擴散');
    expect(html).toContain('2026 年 11 月，200 項裡有 2 項');
    expect(inflationHtml(data(), false)).toContain('Spreading');
  });
  it('shows two decimals where an item crossed 3%, so 3.05% to 2.95% does not read as 3.1% to 3.0%', () => {
    const html = inflationHtml({ ...data(), items: [item('Eggs', 2.9512, 3.0549)] }, true);
    expect(html).toContain('3.05% 變成 2.95%');
  });
  it('never lets a name from the file become markup', () => expect(inflationHtml(data(), true)).not.toContain('<b>line</b>'));
  it('says a missing number is missing', () => expect(inflationHtml(data([...withEnd(50, 51, 52), month('2026-11', 56, { housing: null })].slice(-40)), true)).toMatch(/居住<\/dt><dd><strong>—/));
  it('has the same words in both languages', () => expect(Object.keys(inflationWords(false))).toEqual(Object.keys(inflationWords(true))));
  it('shows three or ten years and the same month a year ago', () => {
    expect([spanRows(data(), '3').length, spanRows(data(), '10').length, spanRows(data(), 'all').length]).toEqual([37, 121, 155]);
  });
});

describe('the names', () => {
  it('are Chinese in the Chinese page, and a new line of the file keeps its own name', () => {
    expect(itemName('Air transportation', true)).not.toMatch(/[a-z]{3}/i);
    expect([itemName('Air transportation', false), itemName('Something new', true)]).toEqual(['Air transportation', 'Something new']);
  });
  it('are each used once and hold no English left over', () => {
    const names = Object.values(zhNames as Record<string, string>);
    expect(names.filter(name => !/[一-鿿]/.test(name))).toEqual([]);
    expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
  });
});

describe('the chart', () => {
  beforeEach(() => { document.body.innerHTML = ''; });
  afterEach(() => vi.restoreAllMocks());
  const open = async (request?: typeof fetch) => {
    const root = document.createElement('div'), used = vi.fn();
    root.innerHTML = request ? '<p class="wait is-block">…</p>' : inflationHtml(data(), true) + `<script type="application/json" data-breadth-data>${JSON.stringify(data())}</script>`;
    document.body.append(root);
    await initInflation(root, true, used, request);
    return { root, used, text: () => root.querySelector('[data-readout]')!.textContent };
  };
  it('reads another month with the arrow keys and stops at the ends', async () => {
    const { root, text } = await open(), chart = root.querySelector('[data-chart]')!;
    const press = (key: string) => chart.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    press('ArrowLeft');
    expect(text()).toContain('2026 年 10 月');
    press('End'); press('ArrowRight');
    expect(text()).toContain('2026 年 11 月');
    press('Home');
    expect(text()).toContain('2016 年 11 月');
  });
  it('draws another span, keeps the keyboard where it was and counts as use', async () => {
    const { root, used } = await open();
    root.querySelector<HTMLButtonElement>('[data-span="3"]')!.click();
    expect(root.querySelector('[data-span="3"]')!.getAttribute('aria-pressed')).toBe('true');
    expect(document.activeElement).toBe(root.querySelector('[data-span="3"]'));
    expect(root.querySelector('[data-chart]')!.getAttribute('aria-valuemax')).toBe('36');
    expect(used).toHaveBeenCalledOnce();
  });
  it('asks once itself when the page came without figures, and says what is wrong', async () => {
    const answer = (status: number) => vi.fn(async () => new Response(JSON.stringify(data()), { status })) as unknown as typeof fetch;
    expect((await open(answer(200))).root.textContent).toContain('正在擴散');
    expect((await open(answer(503))).root.textContent).toBe(inflationWords(true).waiting);
    expect((await open(answer(500))).root.textContent).toBe(inflationWords(true).failed);
    expect((await open(vi.fn(async () => { throw new Error('offline'); }) as unknown as typeof fetch)).root.textContent).toBe(inflationWords(true).failed);
  });
});

it('the page carries the figures safely inside its script', () => expect(readFileSync('src/pages/tools/inflation.astro', 'utf8')).toContain("replace(/</g, '\\\\u003c')"));
