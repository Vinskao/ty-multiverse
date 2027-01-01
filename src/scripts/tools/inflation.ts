// How widely U.S. prices are rising (maya-sawa docs/INFLATION_BREADTH.md). The server draws the page once with these functions and
// the browser draws the chart again when the visitor picks a span or moves along the line.
import { monthText } from '../format/dates';
import zhNames from '../../storages/pceNames.json';

export type Month = {
  month: string; items: number; count: number; weight: number; coreCount: number | null; coreWeight: number | null; faster: number | null;
  pce: number | null; core: number | null; coreMonth: number | null; services: number | null; goods: number | null; housing: number | null;
};
export type Group = { name: string; change: number | null; before: number | null; items: number; fast: number; weight: number; fastWeight: number | null };
export type Item = { name: string; group: string; core: boolean; weight: number; change: number; lastMonth: number | null; threeMonths: number | null };
export type Band = { from: number | null; to: number | null; count: number; weight: number };
export type Breadth = { month: string; threshold: number; published: string | null; history: Month[]; bands: Band[]; groups: Group[]; items: Item[] };
export type Turn = 'wider' | 'narrower' | 'steady';
export type Span = '3' | '10' | 'all';

/** Three points in three months is more than the month-to-month noise of this share. */
export const TURN_POINTS = 3;
const NORMAL = ['2015-01', '2019-12'] as const;   // the five years before the pandemic

const ZH = {
  unit: '的消費項目，價格比一年前貴 3% 以上', turns: { wider: '正在擴散', narrower: '正在收斂', steady: '沒有明顯方向' } as Record<Turn, string>,
  says: { wider: '漲價的項目變多了。', narrower: '漲價的項目變少了。', steady: '漲價的項目和三個月前差不多。' } as Record<Turn, string>,
  facts: (now: Month, fast: number, past: string, normal: string) => `${monthText(now.month, 'zh', true)}，${now.items} 項裡有 ${fast} 項。三個月前是 ${past}，疫情前五年平均是 ${normal}。`,
  money: (share: string) => `改用花費金額算，是 ${share} 的支出。`, moneyNote: '花得多的項目影響比較大，例如房租。',
  chart: '漲 3% 以上的佔比', chartNote: '左右移動或按方向鍵，看每個月的數字', spans: { '3': '三年', '10': '十年', all: '2000 年起' } as Record<Span, string>, span: '顯示多久',
  count: '項目佔比', weight: '花費佔比', core: '核心 PCE 年增', normal: '疫情前平均', label: (from: string, to: string) => `${from}到${to}，價格年漲 3% 以上的項目佔比與花費佔比`,
  numbers: '黏不黏，看這四個', last: (value: string) => `上個月 ${value}`, year: '年增', monthly: '月增',
  four: { core: ['核心 PCE', '去掉食品和能源，聯準會最看重的一個'], coreMonth: ['核心 PCE 單月', '每月 0.2% 大約是一年 2.4%'], services: ['核心服務', '不含能源的服務，人力成本比重高，降得慢'], housing: ['居住', '房租和自有住宅的設算租金'] } as Record<string, [string, string]>,
  bands: '所有項目漲了多少', bandNames: ['下跌', '0% 到 2%', '2% 到 3%', '3% 到 5%', '5% 以上'], bandNote: '每一段佔全部項目的比例',
  groups: '哪一類在漲', groupHead: ['類別', '年增率', '三個月前', '佔花費', '漲 3% 以上的項目'], of: (fast: number, all: number) => `${fast} / ${all} 項`,
  crossed: '這個月新跨過 3%', fell: '這個月掉回 3% 以下', nobody: '沒有', was: (from: string, to: string) => `${from} 變成 ${to}`, more: (n: number) => `另外還有 ${n} 項`,
  all: (n: number) => `看全部 ${n} 項`, itemHead: ['項目', '年增率', '上個月', '佔花費'],
  waiting: '第一份數字正在製作，幾分鐘後就好。', failed: '現在讀不到資料，請過幾分鐘再試。', none: '—',
};
const EN: typeof ZH = {
  unit: 'of consumer items cost at least 3% more than a year ago', turns: { wider: 'Spreading', narrower: 'Narrowing', steady: 'No clear direction' },
  says: { wider: 'More items are getting dearer.', narrower: 'Fewer items are getting dearer.', steady: 'About as many items are getting dearer as three months ago.' },
  facts: (now, fast, past, normal) => `${monthText(now.month, 'en', true)}: ${fast} of ${now.items} items. Three months earlier it was ${past}; the average of the five years before the pandemic was ${normal}.`,
  money: share => `Measured by money, it is ${share} of spending.`, moneyNote: 'Items people spend more on count for more, rent for example.',
  chart: 'Share rising at least 3%', chartNote: 'Move along the line or use the arrow keys to read each month', spans: { '3': '3 years', '10': '10 years', all: 'Since 2000' }, span: 'Span',
  count: 'By number of items', weight: 'By spending', core: 'Core PCE, yearly', normal: 'Pre-pandemic average', label: (from, to) => `${from} to ${to}: share of items, and of spending, with prices up at least 3% on the year`,
  numbers: 'Four numbers that show how sticky it is', last: value => `${value} the month before`, year: 'yearly', monthly: 'monthly',
  four: { core: ['Core PCE', 'Without food and energy; the one the Fed watches most'], coreMonth: ['Core PCE in one month', '0.2% a month is about 2.4% a year'], services: ['Core services', 'Services without energy: mostly wages, slow to come down'], housing: ['Housing', 'Rents and what owners would pay in rent'] },
  bands: 'How much every item rose', bandNames: ['Falling', '0% to 2%', '2% to 3%', '3% to 5%', '5% or more'], bandNote: 'Share of all items in each band',
  groups: 'Where prices are rising', groupHead: ['Group', 'Yearly change', '3 months earlier', 'Share of spending', 'Items up 3% or more'], of: (fast, all) => `${fast} of ${all}`,
  crossed: 'Passed 3% this month', fell: 'Back below 3% this month', nobody: 'None', was: (from, to) => `${from} to ${to}`, more: n => `and ${n} more`,
  all: n => `See all ${n} items`, itemHead: ['Item', 'Yearly change', 'Month before', 'Share of spending'],
  waiting: 'The first figures are being made. It takes a few minutes.', failed: 'The data cannot be read right now. Please try again in a few minutes.', none: '—',
};
export const inflationWords = (zh: boolean) => (zh ? ZH : EN);

const safe = (text: string) => text.replace(/[&<>"']/g, sign => `&#${sign.charCodeAt(0)};`);
const names = zhNames as Record<string, string>;
/** BEA's own name in English; ours in Chinese. A line BEA adds later keeps its English name until it gets one. */
export const itemName = (name: string, zh: boolean) => (zh && names[name]) || name;
const share = (value: number | null) => (value === null ? '—' : `${value.toFixed(1).replace(/\.0$/, '')}%`);
const change = (value: number | null, digits = 1) => (value === null ? '—' : `${(Math.round(value * 10 ** digits) / 10 ** digits || 0).toFixed(digits)}%`);

export type Reading = { now: Month; before: Month | null; fast: number; turn: Turn; points: number | null; past: number | null; normal: number | null };
export function reading(data: Breadth): Reading {
  const now = data.history[data.history.length - 1];
  const at = (back: number) => data.history[data.history.length - 1 - back] ?? null;
  const past = at(3)?.count ?? null, points = past === null ? null : Math.round((now.count - past) * 10) / 10;
  const usual = data.history.filter(row => row.month >= NORMAL[0] && row.month <= NORMAL[1]);
  return { now, before: at(1), fast: data.items.filter(item => item.change >= data.threshold).length, past, points,
    turn: points === null || Math.abs(points) < TURN_POINTS ? 'steady' : points > 0 ? 'wider' : 'narrower',
    normal: usual.length ? usual.reduce((sum, row) => sum + row.count, 0) / usual.length : null };
}

/** Items that were on the other side of the line a month ago, the biggest first. */
export function crossings(data: Breadth): { up: Item[]; down: Item[] } {
  const known = data.items.filter(item => item.lastMonth !== null);
  return { up: known.filter(item => item.change >= data.threshold && item.lastMonth! < data.threshold), down: known.filter(item => item.change < data.threshold && item.lastMonth! >= data.threshold) };
}

export function spanRows(data: Breadth, span: Span): Month[] {
  return span === 'all' ? data.history : data.history.slice(-(Number(span) * 12 + 1));
}

const SIZE = { width: 100, height: 100 };
const TICKS = [0, 25, 50, 75, 100];
const plot = (rows: Month[]) => {
  const top = Math.min(100, Math.ceil((Math.max(...rows.flatMap(row => [row.count, row.weight])) + 3) / 25) * 25);
  return { top, x: (i: number) => (rows.length < 2 ? 0 : (i / (rows.length - 1)) * SIZE.width), y: (value: number) => (1 - value / top) * SIZE.height };
};

export function readout(row: Month, zh: boolean): string {
  const words = inflationWords(zh);
  return `<b>${monthText(row.month, zh ? 'zh' : 'en', true)}</b><span data-line="count">${words.count} <strong>${share(row.count)}</strong></span><span data-line="weight">${words.weight} <strong>${share(row.weight)}</strong></span><span>${words.core} <strong>${change(row.core)}</strong></span>`;
}

export function chartHtml(data: Breadth, span: Span, zh: boolean): string {
  const words = inflationWords(zh), rows = spanRows(data, span), { top, x, y } = plot(rows), normal = reading(data).normal;
  const line = (key: 'count' | 'weight') => `<polyline class="breadth-line" data-line="${key}" points="${rows.map((row, i) => `${x(i).toFixed(2)},${y(row[key]).toFixed(2)}`).join(' ')}"/>`;
  const language = zh ? 'zh' : 'en', first = monthText(rows[0].month, language, true), last = monthText(rows[rows.length - 1].month, language, true);
  return `<div class="breadth-head"><h2>${words.chart}</h2><div role="group" aria-label="${words.span}">${(['3', '10', 'all'] as Span[]).map(one => `<button type="button" class="tool-chip" data-span="${one}" aria-pressed="${one === span}">${words.spans[one]}</button>`).join('')}</div></div>
<p class="breadth-readout" data-readout aria-live="polite">${readout(rows[rows.length - 1], zh)}</p>
<div class="breadth-chart" data-chart tabindex="0" role="slider" aria-label="${words.label(first, last)}" aria-valuemin="0" aria-valuemax="${rows.length - 1}" aria-valuenow="${rows.length - 1}" aria-valuetext="${last} ${words.count} ${share(rows[rows.length - 1].count)}">
<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${TICKS.filter(tick => tick <= top).map(tick => `<line class="breadth-grid" x1="0" x2="100" y1="${y(tick)}" y2="${y(tick)}"/>`).join('')}${normal === null ? '' : `<line class="breadth-normal" x1="0" x2="100" y1="${y(normal).toFixed(2)}" y2="${y(normal).toFixed(2)}"/>`}${line('weight')}${line('count')}<line class="breadth-cross" data-cross x1="100" x2="100" y1="0" y2="100"/></svg>
${TICKS.filter(tick => tick <= top).map(tick => `<span class="breadth-axis" style="top:${y(tick)}%">${tick}%</span>`).join('')}<i class="breadth-dot" data-dot="weight" style="left:100%;top:${y(rows[rows.length - 1].weight)}%"></i><i class="breadth-dot" data-dot="count" style="left:100%;top:${y(rows[rows.length - 1].count)}%"></i></div>
<div class="fear-ends"><span>${first}</span><span>${last}</span></div>
<p class="breadth-keys"><span data-line="count">${words.count}</span><span data-line="weight">${words.weight}</span>${normal === null ? '' : `<span data-line="normal">${words.normal} ${share(Math.round(normal * 10) / 10)}</span>`}<small>${words.chartNote}</small></p>`;
}

function crossed(title: string, items: Item[], zh: boolean): string {
  const words = inflationWords(zh), shown = items.slice(0, 8);
  return `<section><h2>${title}</h2>${shown.length ? `<ul class="breadth-crossed">${shown.map(item => `<li><span>${safe(itemName(item.name, zh))}</span><small>${words.was(change(item.lastMonth, 2), change(item.change, 2))}</small></li>`).join('')}</ul>${items.length > shown.length ? `<p class="tool-note">${words.more(items.length - shown.length)}</p>` : ''}` : `<p class="tool-note">${words.nobody}</p>`}</section>`;
}

const table = (kind: string, head: string[], rows: string[][]) => `<table class="breadth-table" data-kind="${kind}"><thead><tr>${head.map(cell => `<th scope="col">${cell}</th>`).join('')}</tr></thead><tbody>${rows.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map((cell, i) => `<td data-name="${head[i + 1]}">${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

export function inflationHtml(data: Breadth, zh: boolean, span: Span = '10'): string {
  const words = inflationWords(zh), { now, before, fast, turn, past, normal } = reading(data), { up, down } = crossings(data);
  const tile = (key: 'core' | 'coreMonth' | 'services' | 'housing') => `<div><dt>${words.four[key][0]}</dt><dd><strong>${change(now[key])}</strong> ${key === 'coreMonth' ? words.monthly : words.year}<small>${words.last(change(before?.[key] ?? null))}</small></dd><dd class="tool-note">${words.four[key][1]}</dd></div>`;
  return `<section class="breadth-now"><p class="breadth-big"><strong>${share(now.count)}</strong><span>${words.unit}</span></p>
<div><p class="breadth-turn"><b data-turn="${turn}">${words.turns[turn]}</b>${words.says[turn]}</p><p>${words.facts(now, fast, share(past), share(normal === null ? null : Math.round(normal * 10) / 10))}</p><p>${words.money(share(now.weight))}<span class="tool-note"> ${words.moneyNote}</span></p></div></section>
<section data-breadth-chart>${chartHtml(data, span, zh)}</section>
<section><h2>${words.numbers}</h2><dl class="breadth-four">${(['core', 'coreMonth', 'services', 'housing'] as const).map(tile).join('')}</dl></section>
<section><h2>${words.bands}</h2><ol class="breadth-bands" aria-label="${words.bandNote}">${data.bands.map((band, i) => `<li data-band="${i}"><span>${words.bandNames[i]}</span><i><u style="width:${band.count}%"></u></i><b>${share(band.count)}</b></li>`).join('')}</ol></section>
<div class="breadth-pair">${crossed(words.crossed, up, zh)}${crossed(words.fell, down, zh)}</div>
<section><h2>${words.groups}</h2>${table('groups', words.groupHead, data.groups.map(group => [safe(itemName(group.name, zh)), change(group.change), change(group.before), share(group.weight), words.of(group.fast, group.items)]))}</section>
<details class="fear-table breadth-all"><summary>${words.all(data.items.length)}</summary><div>${table('items', words.itemHead, [...data.items].sort((a, b) => b.change - a.change).map(item => [safe(itemName(item.name, zh)), change(item.change), change(item.lastMonth), `${item.weight.toFixed(2)}%`]))}</div></details>`;
}

/** Moving along the chart, with a finger, the mouse or the arrow keys, and choosing the span. */
function wireChart(root: HTMLElement, data: Breadth, zh: boolean, used: () => void): void {
  const box = root.querySelector<HTMLElement>('[data-breadth-chart]');
  if (!box) return;
  let span: Span = '10', at = -1, counted = false;
  const show = (index: number) => {
    const rows = spanRows(data, span), { x, y } = plot(rows), chart = box.querySelector<HTMLElement>('[data-chart]')!;
    at = Math.max(0, Math.min(rows.length - 1, index));
    const row = rows[at], left = `${x(at)}%`;
    box.querySelector('[data-readout]')!.innerHTML = readout(row, zh);
    box.querySelectorAll<HTMLElement>('[data-dot]').forEach(dot => { dot.style.left = left; dot.style.top = `${y(row[dot.dataset.dot as 'count' | 'weight'])}%`; });
    const cross = box.querySelector('[data-cross]')!;
    cross.setAttribute('x1', String(x(at))); cross.setAttribute('x2', String(x(at)));
    chart.setAttribute('aria-valuenow', String(at));
    chart.setAttribute('aria-valuetext', `${monthText(row.month, zh ? 'zh' : 'en', true)} ${inflationWords(zh).count} ${share(row.count)}`);
  };
  const point = (event: PointerEvent) => {
    const chart = (event.target as Element).closest<HTMLElement>('[data-chart]');
    if (!chart) return;
    const area = chart.getBoundingClientRect();
    show(Math.round(((event.clientX - area.left) / area.width) * (spanRows(data, span).length - 1)));
  };
  box.addEventListener('pointermove', point);
  box.addEventListener('pointerdown', event => { point(event); if (!counted) { counted = true; used(); } });
  box.addEventListener('keydown', event => {
    const last = spanRows(data, span).length - 1, from = at < 0 ? last : at;
    const to = ({ ArrowLeft: from - 1, ArrowDown: from - 1, ArrowRight: from + 1, ArrowUp: from + 1, Home: 0, End: last, PageUp: from + 12, PageDown: from - 12 } as Record<string, number>)[event.key];
    if (to === undefined || !(event.target as Element).matches('[data-chart]')) return;
    event.preventDefault();
    show(to);
  });
  box.addEventListener('click', event => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-span]');
    if (!button) return;
    span = button.dataset.span as Span;
    at = -1;
    box.innerHTML = chartHtml(data, span, zh);
    box.querySelector<HTMLElement>(`[data-span="${span}"]`)?.focus({ preventScroll: true });
    used();
  });
}

export async function initInflation(root: HTMLElement, zh: boolean, used: () => void, request: typeof fetch = fetch): Promise<void> {
  const given = root.querySelector('[data-breadth-data]')?.textContent;
  let data: Breadth | null = given ? JSON.parse(given) : null;
  if (!data) {
    // Nothing came with the page: it was opened while maya-sawa was restarting, or before the first reading.
    const words = inflationWords(zh);
    try {
      const answer = await request('/api/market/dashboard/inflation-breadth', { cache: 'no-store' });
      if (!answer.ok) { root.innerHTML = `<p class="tool-note" role="status">${answer.status === 503 ? words.waiting : words.failed}</p>`; return; }
      data = await answer.json() as Breadth;
    } catch { root.innerHTML = `<p class="tool-note" role="status">${words.failed}</p>`; return; }
    root.innerHTML = inflationHtml(data, zh);
  }
  wireChart(root, data, zh, used);
}
