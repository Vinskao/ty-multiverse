// Long-run value and value for money today, across industries (maya-sawa docs/COMPANY_RANKING.md). The server draws the page once with
// these functions and the browser draws it again when the visitor sorts, filters or picks companies to compare.
import { signInHeaders } from '../auth/callWithSignIn';
import { dayText } from '../format/dates';

type Key = 'return' | 'growth' | 'cash' | 'safety' | 'earnings' | 'cashYield' | 'growthPrice' | 'revision';
export type Kind = 'both' | 'good' | 'cheap' | 'neither';
export type Flag = 'falling' | 'fewAnalysts' | 'veryLow' | 'loss';
export type Company = {
  recordCode: string; code: string; market: string; name: string; nameEn: string; day: string; lists: string[];
  figures: Partial<Record<Key, number | null>> & { pe?: number | null; sector?: string | null; growthExpected?: boolean };
  ranks: Partial<Record<Key, number>>; long: number | null; now: number | null; both: number | null; kind: Kind | null; flags: Flag[];
};
export type Ranking = { day: string; compared: number; sectors: Record<string, string>; companies: Company[] };
export type Sort = 'both' | 'long' | 'now';
export type View = { sort: Sort; market: string; sector: string; picked: string[]; shown: number };

export const PAGE = 12;
export const MOST = 4;
const LONG: Key[] = ['return', 'growth', 'cash', 'safety'];
const NOW: Key[] = ['earnings', 'cashYield', 'growthPrice', 'revision'];
const MARKETS = ['TW', 'US', 'JP', 'KR'];

const ZH = {
  sort: '排行依據', sorts: { both: '兩項平均', long: '長線價值', now: '現在 CP 值' }, market: '市場', markets: { '': '全部市場', TW: '台股', US: '美股', JP: '日股', KR: '韓股' } as Record<string, string>,
  sector: '產業', allSectors: '全部產業', long: '長線價值', now: '現在 CP 值', longNote: '不看股價，只看公司', nowNote: '今天的股價買到什麼',
  rows: { return: ['賺錢效率', '每一百元資產一年賺多少'], growth: ['營收成長', '今年與明年預估的年平均'], cash: ['留下的現金', '每一百元營收，扣掉投資後剩多少'], safety: ['財務安全', '現金減負債，和營收比'],
    earnings: ['預估本益比', '股價是明年獲利的幾倍'], cashYield: ['現金報酬', '一年留下的現金，和市值比'], growthPrice: ['成長與價格', '每一倍本益比，換到多少獲利成長'], revision: ['預估調整', '明年獲利預估，比九十天前'] } as Record<Key, [string, string]>,
  kinds: { both: '體質強，價格也划算', good: '體質強，價格偏高', cheap: '價格划算，體質較弱', neither: '兩項都落後' } as Record<Kind, string>,
  flags: { falling: '明年獲利預估比今年少', fewAnalysts: '只有一兩位分析師預估', veryLow: '本益比不到 5 倍，市場可能認為這種獲利撐不久', loss: '明年預估虧損' } as Record<Flag, string>,
  loss: '預估虧損', none: '沒有資料', beats: (rank: number) => `贏過 ${rank}%`, latest: '最近一季', netCash: '淨現金', netDebt: '淨負債', times: (n: string) => `${n} 倍`,
  compare: '公司比較', compareNote: `點排行裡的公司加入或移除，最多 ${MOST} 家`, pick: '在排行裡點一家公司，就會出現在這裡。', remove: '移除', list: '排行', more: (n: number) => `再顯示 ${n} 家`, unscored: '資料不足，不排名', held: '持股', custom: '自訂',
  picked: '比較中', map: '每一點是一家公司，號碼對照比較表', mapLabel: (n: number) => `${n} 家公司的長線價值與現在 CP 值分布圖`, empty: '這個組合沒有公司，換一個市場或產業看看。', count: (n: number, day: string) => `${n} 家公司，資料日期 ${day}`, old: (day: string) => `${day} 的資料`,
  waiting: '第一份排行正在製作，幾分鐘後就好。', full: `最多比較 ${MOST} 家，先移除一家。`,
};
const EN: typeof ZH = {
  sort: 'Rank by', sorts: { both: 'Average of both', long: 'Long-run value', now: 'Value for money now' }, market: 'Market', markets: { '': 'All markets', TW: 'Taiwan', US: 'U.S.', JP: 'Japan', KR: 'Korea' },
  sector: 'Industry', allSectors: 'All industries', long: 'Long-run value', now: 'Value for money now', longNote: 'The company, whatever its price', nowNote: 'What today’s price buys',
  rows: { return: ['Return on assets', 'Earned in a year on every 100 of assets'], growth: ['Revenue growth', 'Yearly average expected for this and next year'], cash: ['Cash left over', 'Out of every 100 of revenue, after investment'], safety: ['Financial safety', 'Cash minus debt, against revenue'],
    earnings: ['Forward P/E', 'Price against next year’s earnings'], cashYield: ['Cash yield', 'A year’s cash left over against market value'], growthPrice: ['Growth for the price', 'Earnings growth bought per point of P/E'], revision: ['Estimate change', 'Next year’s earnings estimate against 90 days ago'] },
  kinds: { both: 'Strong and fairly priced', good: 'Strong but expensive', cheap: 'Fairly priced but weaker', neither: 'Behind on both' },
  flags: { falling: 'Earnings are expected to fall next year', fewAnalysts: 'Only one or two analysts', veryLow: 'P/E below 5: the market may expect these profits to end', loss: 'A loss is expected next year' },
  loss: 'Loss expected', none: 'No data', beats: rank => `beats ${rank}%`, latest: 'latest quarter', netCash: 'net cash', netDebt: 'net debt', times: n => `${n}×`,
  compare: 'Compare companies', compareNote: `Tap companies in the ranking to add or remove them, up to ${MOST}`, pick: 'Tap a company in the ranking and it appears here.', remove: 'Remove', list: 'Ranking', more: n => `Show ${n} more`, unscored: 'Not enough data to rank', held: 'Held', custom: 'Custom',
  picked: 'in the comparison', map: 'Each dot is a company, numbered as in the comparison', mapLabel: n => `Long-run value and value for money now of ${n} companies`, empty: 'No company matches. Try another market or industry.', count: (n, day) => `${n} companies, data of ${day}`, old: day => `data of ${day}`,
  waiting: 'The first ranking is being made. It takes a few minutes.', full: `Up to ${MOST} companies. Remove one first.`,
};
export const rankingWords = (zh: boolean) => (zh ? ZH : EN);

const safe = (text: string) => text.replace(/[&<>"']/g, sign => `&#${sign.charCodeAt(0)};`);
const nameOf = (one: Company, zh: boolean) => zh ? one.name : one.nameEn || one.name;
const number = (value: number, digits = 1) => value.toFixed(digits).replace(/\.0$/, '');

/** The companies of the chosen market and industry, best first; without a score for this order they stand at the end. */
export function ranked(data: Ranking, view: View): Company[] {
  const other: Record<Sort, Sort> = { both: 'long', long: 'now', now: 'long' };
  const value = (one: Company, key: Sort) => one[key] ?? -1;
  return data.companies.filter(one => (!view.market || one.market === view.market) && (!view.sector || one.figures.sector === view.sector))
    .sort((a, b) => value(b, view.sort) - value(a, view.sort) || value(b, other[view.sort]) - value(a, other[view.sort]) || a.recordCode.localeCompare(b.recordCode));
}

export function firstView(data: Ranking): View {
  const view: View = { sort: 'both', market: '', sector: '', picked: [], shown: PAGE };
  return { ...view, picked: ranked(data, view).filter(one => one.both !== null).slice(0, 3).map(one => one.recordCode) };
}

export function figureText(one: Company, key: Key, zh: boolean): string {
  const words = rankingWords(zh), value = one.figures[key];
  if (value === null || value === undefined) return words.none;
  if (key === 'earnings') return value <= 0 ? words.loss : words.times(number(one.figures.pe ?? 100 / value));
  if (key === 'safety') return `${value < 0 ? words.netDebt : words.netCash} ${number(Math.abs(value), 0)}%`;
  const signed = ['growth', 'revision'].includes(key) && value > 0 ? '+' : '';
  return `${signed}${number(value)}%`;
}

function choices(data: Ranking, view: View, zh: boolean): string {
  const words = rankingWords(zh);
  const button = (name: string, value: string, label: string, on: boolean) => `<button type="button" class="tool-button${on ? ' is-main' : ''}" data-${name}="${safe(value)}" aria-pressed="${on}">${safe(label)}</button>`;
  const markets = ['', ...MARKETS.filter(market => data.companies.some(one => one.market === market))];
  const sectors = Object.entries(data.sectors).filter(([id]) => data.companies.some(one => one.figures.sector === id));
  return `<div role="group" aria-label="${words.sort}">${(['both', 'long', 'now'] as Sort[]).map(sort => button('sort', sort, words.sorts[sort], sort === view.sort)).join('')}</div>
<div class="rank-filters"><label>${words.market}<select data-market>${markets.map(market => `<option value="${market}"${market === view.market ? ' selected' : ''}>${words.markets[market]}</option>`).join('')}</select></label>
<label>${words.sector}<select data-sector><option value="">${words.allSectors}</option>${sectors.map(([id, name]) => `<option value="${safe(id)}"${id === view.sector ? ' selected' : ''}>${safe(zh ? name : id)}</option>`).join('')}</select></label></div>`;
}

/** Left to right: the better company. Bottom to top: the more its price buys. */
function map(rows: Company[], view: View, zh: boolean): string {
  const words = rankingWords(zh), dots = rows.filter(one => one.both !== null);
  const dot = (one: Company) => {
    const place = view.picked.indexOf(one.recordCode) + 1;
    return `<button type="button" class="rank-dot" tabindex="-1" data-pick="${safe(one.recordCode)}" aria-pressed="${place > 0}" style="left:${one.long}%;bottom:${one.now}%" title="${safe(`${nameOf(one, zh)}：${words.long} ${one.long}，${words.now} ${one.now}`)}">${place || ''}</button>`;
  };
  return `<p class="rank-axis"><span>↑ ${words.now}</span><span>${words.map}</span></p>
<div class="rank-map" role="group" aria-label="${words.mapLabel(dots.length)}">
${(['cheap', 'both', 'neither', 'good'] as Kind[]).map(kind => `<i data-kind="${kind}">${words.kinds[kind]}</i>`).join('')}${dots.map(dot).join('')}</div>
<p class="rank-axis"><span></span><span>${words.long} →</span></p>`;
}

function compare(data: Ranking, view: View, zh: boolean): string {
  const words = rankingWords(zh);
  const picked = view.picked.map(code => data.companies.find(one => one.recordCode === code)).filter((one): one is Company => Boolean(one));
  if (!picked.length) return `<p class="tool-note">${words.pick}</p>`;
  const score = (key: 'long' | 'now') => `<tr class="rank-score"><th scope="row">${words[key]}<small>${key === 'long' ? words.longNote : words.nowNote}</small></th>${picked.map(one => `<td>${one[key] ?? '—'}</td>`).join('')}</tr>`;
  const row = (key: Key) => `<tr><th scope="row">${words.rows[key][0]}<small>${words.rows[key][1]}</small></th>${picked.map(one => {
    const quarter = key === 'growth' && one.figures.growth != null && !one.figures.growthExpected ? `${words.latest}${zh ? '，' : ', '}` : '';
    return `<td>${figureText(one, key, zh)}${one.ranks[key] === undefined ? '' : `<small>${quarter}${words.beats(one.ranks[key]!)}</small>`}</td>`; }).join('')}</tr>`;
  return `<div class="rank-scroll"><table class="rank-table"><thead><tr><td></td>${picked.map(one => `<th scope="col"><i class="rank-number">${view.picked.indexOf(one.recordCode) + 1}</i>${safe(nameOf(one, zh))}<small>${safe(one.recordCode)}</small><button type="button" data-pick="${safe(one.recordCode)}" aria-label="${safe(`${words.remove} ${nameOf(one, zh)}`)}">${words.remove}</button></th>`).join('')}</tr></thead>
<tbody>${score('long')}${LONG.map(row).join('')}${score('now')}${NOW.map(row).join('')}</tbody></table></div>`;
}

function list(data: Ranking, rows: Company[], view: View, zh: boolean): string {
  const words = rankingWords(zh);
  if (!rows.length) return `<p class="tool-note">${words.empty}</p>`;
  const bar = (key: 'long' | 'now', one: Company) => `<span class="rank-bar" data-on="${view.sort === key || view.sort === 'both'}"><small>${words[key]}</small><b>${one[key] ?? '—'}</b><i><u style="width:${one[key] ?? 0}%"></u></i></span>`;
  const item = (one: Company, index: number) => {
    const held = [one.lists.includes('holding') ? words.held : '', one.lists.includes('custom') ? words.custom : ''].filter(Boolean);
    const facts = [data.sectors[one.figures.sector ?? ''] ? (zh ? data.sectors[one.figures.sector!] : one.figures.sector!) : '', ...held, view.picked.includes(one.recordCode) ? words.picked : '', one.day !== data.day ? words.old(dayText(one.day, zh ? 'zh' : 'en')) : ''].filter(Boolean);
    const say = [one.kind ? words.kinds[one.kind] : words.unscored, ...one.flags.map(flag => words.flags[flag])];
    return `<li><button type="button" data-pick="${safe(one.recordCode)}" aria-pressed="${view.picked.includes(one.recordCode)}"><span class="rank-place">${one[view.sort] === null ? '—' : index + 1}</span>
<span class="rank-name"><strong>${safe(nameOf(one, zh))}</strong><small>${safe([one.recordCode, ...facts].join(zh ? '，' : ', '))}</small></span>${bar('long', one)}${bar('now', one)}
<span class="rank-say">${safe(say.join(zh ? '。' : '. '))}</span></button></li>`;
  };
  const left = rows.length - view.shown;
  return `<ol>${rows.slice(0, view.shown).map(item).join('')}</ol>${left > 0 ? `<button type="button" class="tool-button" data-more>${words.more(Math.min(left, PAGE))}</button>` : ''}`;
}

export function rankingHtml(data: Ranking, view: View, zh: boolean): string {
  const words = rankingWords(zh), rows = ranked(data, view);
  return `<div class="rank-choices">${choices(data, view, zh)}</div>
<div class="rank-top"><section>${map(rows, view, zh)}</section>
<section class="rank-compare"><h2>${words.compare}</h2><p class="tool-note" data-rank-say role="status">${words.compareNote}</p>${compare(data, view, zh)}</section></div>
<section class="rank-list"><h2>${words.list}<small>${words.count(rows.length, dayText(data.day, zh ? 'zh' : 'en'))}</small></h2>${list(data, rows, view, zh)}</section>`;
}

export async function initRanking(root: HTMLElement, zh: boolean, used: () => void, request: typeof fetch = fetch): Promise<void> {
  const words = rankingWords(zh), headers = signInHeaders();
  const given = root.querySelector('[data-ranking]')?.textContent;
  let data: Ranking | null = given ? JSON.parse(given) : null;
  let view = data && firstView(data);
  const draw = (focus = '') => {
    if (!data || !view) return;
    const scrolled = root.querySelector('.rank-scroll')?.scrollLeft ?? 0;
    root.innerHTML = rankingHtml(data, view, zh);
    root.querySelector('.rank-scroll')?.scrollTo?.({ left: scrolled });
    if (focus) root.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  };
  root.addEventListener('click', event => {
    const button = (event.target as Element).closest('button');
    if (!button || !view || !data) return;
    const { sort, pick } = button.dataset;
    if (sort) { view = { ...view, sort: sort as Sort, shown: PAGE }; draw(`[data-sort="${sort}"]`); }
    else if (pick) {
      const on = view.picked.includes(pick);
      if (!on && view.picked.length >= MOST) { const say = root.querySelector('[data-rank-say]'); if (say) say.textContent = words.full; return; }
      view = { ...view, picked: on ? view.picked.filter(code => code !== pick) : [...view.picked, pick] };
      draw(`.rank-list [data-pick="${CSS.escape(pick)}"]`);
    } else if ('more' in button.dataset) { const first = view.shown; view = { ...view, shown: view.shown + PAGE }; draw(`.rank-list li:nth-child(${first + 1}) button`); }
    else return;
    used();
  });
  root.addEventListener('change', event => {
    const field = event.target as HTMLSelectElement;
    if (!view || !field.matches('[data-market], [data-sector]')) return;
    const name = 'market' in field.dataset ? 'market' : 'sector';
    view = { ...view, [name]: field.value, shown: PAGE };
    draw(`[data-${name}]`);
    used();
  });
  if (data && !('Authorization' in headers)) return;
  // Nothing came with the page, or this account may also see the holdings.
  root.setAttribute('aria-busy', 'true');
  try {
    const answer = await request('/api/market/dashboard/ranking', { headers, cache: 'no-store' });
    if (!answer.ok) throw new Error(String(answer.status));
    data = await answer.json() as Ranking;
    view = view ? { ...view } : firstView(data);
    draw();
  } catch {
    if (!data) root.innerHTML = `<p class="tool-note" role="status">${words.waiting}</p>`;
  } finally { root.removeAttribute('aria-busy'); }
}
