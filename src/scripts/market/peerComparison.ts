// 同業比較: the companies of one industry group side by side. The figure rows come from stored prices and filings, so the
// table is there before any text exists; the text rows, the differences and the sources are written by a daily routine.
import { formatNumber } from '../format/numbers';
import { shareButton } from '../share/share';
import { researcherName, type Researcher } from './researcherByline';

type Both = { zh: string; en: string };
type Figures = Partial<Record<'change1m' | 'change6m' | 'fromHigh' | 'revenueYoY' | 'grossMargin' | 'operatingMargin', number | null>>
  & { priceDate?: string; revenuePeriod?: string; marginPeriod?: string };
type Row = { key: string; label: Both };
export type PeerGroup = { id: string; name: Both; members: Array<{ recordCode: string }> };
export type PeerComparison = {
  id: string; name: Both; figureRows: Row[]; textRows: Row[];
  companies: Array<{ recordCode: string; name: string; nameEn?: string; role: string; figures: Figures }>;
  analysis: null | {
    asOf: string; summary: Both; rows: Record<string, Record<string, Both & { basis: 'fact' | 'inference' | 'unknown' }>>;
    differences: Array<{ title: Both; body: Both }>; sources: Array<{ title: string; url: string; date?: string }>;
    researcher?: Researcher;
  };
};

const escape = (text: unknown) => String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const PERIOD: Record<string, 'revenuePeriod' | 'marginPeriod'> = { revenueYoY: 'revenuePeriod', grossMargin: 'marginPeriod', operatingMargin: 'marginPeriod' };
const COLOURED = new Set(['change1m', 'change6m', 'fromHigh', 'revenueYoY']);

/** Written comparisons first, then the largest groups; a group of one has nothing to compare until its peers are named. */
export function comparableGroups(groups: PeerGroup[], written: (id: string) => boolean = () => false): PeerGroup[] {
  return groups.filter((group) => group.members.length > 1 || written(group.id)).sort((a, b) => Number(written(b.id)) - Number(written(a.id)) || b.members.length - a.members.length);
}

// Taiwan reports revenue monthly, overseas companies by quarter: say which one a growth figure is.
function periodLabel(period: string, zh: boolean): string {
  if (/^\d{4}-\d{2}$/.test(period)) return `${period} ${zh ? '單月' : 'month'}`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(period)) return zh ? `${period.slice(0, 7)} 止單季` : `quarter to ${period.slice(0, 7)}`;
  return period;
}

function figureCell(key: string, figures: Figures, zh: boolean): string {
  const value = figures[key as keyof Figures];
  if (typeof value !== 'number') return `<td class="peer-empty">${zh ? '尚無資料' : 'No data'}</td>`;
  const colour = COLOURED.has(key) && value ? (value > 0 ? ' market-delta--up' : ' market-delta--down') : '';
  const period = PERIOD[key] ? figures[PERIOD[key]] : '';
  return `<td><span class="peer-number${colour}">${formatNumber(value, 'percent', { signed: COLOURED.has(key), digits: 1 })}</span>${period ? `<small>${escape(periodLabel(period, zh))}</small>` : ''}</td>`;
}

export function peerComparisonHtml(data: PeerComparison, zh: boolean, current = ''): string {
  const say = (text: Both) => escape(zh ? text.zh : text.en);
  const { companies, analysis } = data;
  const row = (label: string, cells: string[]) => `<tr><th scope="row">${label}</th>${cells.join('')}</tr>`;
  const head = companies.map((c) => `<th scope="col"${c.recordCode === current ? ' class="is-current"' : ''}>${escape((!zh && c.nameEn) || c.name)}<small>${escape(c.recordCode.replace(/-[A-Z]{2}$/, ''))}</small></th>`).join('');
  const roles = companies.some((c) => c.role) && !analysis
    ? row(zh ? '在產業鏈的位置' : 'Place in the chain', companies.map((c) => `<td>${escape(c.role) || '—'}</td>`)) : '';
  const texts = analysis ? data.textRows.map((r) => row(say(r.label), companies.map((c) => {
    const cell = analysis.rows[r.key]?.[c.recordCode];
    if (!cell) return `<td class="peer-empty">${zh ? '下次更新補上' : 'Added at the next update'}</td>`;
    if (cell.basis === 'unknown') return `<td class="peer-empty">${say(cell)}</td>`;
    return `<td>${say(cell)}${cell.basis === 'inference' ? `<small class="peer-inference">${zh ? '推論' : 'Inferred'}</small>` : ''}</td>`;
  }))).join('') : '';
  const figures = data.figureRows.map((r) => row(say(r.label), companies.map((c) => figureCell(r.key, c.figures, zh)))).join('');
  const table = `<div class="peer-scroll" tabindex="0" role="region" aria-label="${zh ? '同業比較表' : 'Peer comparison table'}"><table class="peer-table" style="--peers:${companies.length}"><thead><tr><th scope="col">${zh ? '比較項目' : 'Compared on'}</th>${head}</tr></thead><tbody>${roles}${texts}${figures}</tbody></table></div>`;
  if (!analysis) return `${table}<p class="peer-note">${zh ? '數字由系統更新。技術、護城河與客戶的文字比較由 AI 每天輪流補寫，這一組還在排隊。' : 'Figures update by themselves. AI writes the comparison of technology, moat and customers in turn each day; this group is still waiting.'}</p>`;
  const differences = analysis.differences.map((d) => `<li><strong>${say(d.title)}</strong><p>${say(d.body)}</p></li>`).join('');
  const sources = analysis.sources.filter((s) => /^https:\/\//.test(s.url))
    .map((s) => `<li><a href="${escape(s.url)}" target="_blank" rel="noopener noreferrer">${escape(s.title)}</a>${s.date ? ` <small>${escape(s.date)}</small>` : ''}</li>`).join('');
  const by = escape(researcherName(analysis.researcher, zh));
  return `<p class="peer-summary">${say(analysis.summary)}</p>${table}`
    + `<ol class="peer-differences">${differences}</ol>`
    + `<p class="peer-note">${zh ? `AI ${by ? `${by === 'Maya' ? '基金經理人' : '研究員'} ${by} ` : ''}於 ${escape(analysis.asOf)} 整理；標「推論」的是從事實推得，不是公司說法。不是投資建議。` : `Written by ${by ? `the AI ${by === 'Maya' ? 'fund manager' : 'researcher'} ${by}` : 'AI'} on ${escape(analysis.asOf)}. "Inferred" marks a conclusion, not a company statement. Not investment advice.`}</p>`
    + `<div data-feedback-end="peer:${escape(data.id)}.${escape(analysis.asOf)}"></div>`
    + `<details class="ui-rule"><summary>${zh ? `來源（${analysis.sources.length}）` : `Sources (${analysis.sources.length})`}</summary><ul class="peer-sources">${sources}</ul></details>`;
}

/** The words and the picture of one comparison on its own address; ToolLayout puts them in the page and its link preview. */
export function peerItem(data: Pick<PeerComparison, 'id' | 'name' | 'companies' | 'analysis'>, zh: boolean) {
  const name = zh ? data.name.zh : data.name.en;
  const names = data.companies.map((c) => (!zh && c.nameEn) || c.name);
  const list = names.length ? (zh ? names.join('、') : names.join(', ')) : '';
  // A tab and a link preview show about 30 characters: three names are enough there.
  const few = names.length > 3 ? (zh ? `${names.slice(0, 3).join('、')}等 ${names.length} 家` : `${names.slice(0, 3).join(', ')} and ${names.length - 3} more`) : list;
  const what = zh ? '各自做什麼、護城河在哪、毛利率誰高。' : 'what each does, its moat, and who leads on margins.';
  return {
    path: `/tools/peers/${data.id}`, image: `/api/share-image/peers/${data.id}.png`,
    question: zh ? `${name}，誰比較強？` : `${name}: who is stronger?`,
    title: zh ? `${name}誰比較強？${few ? `${few}一次比` : '同業一次比'}` : `${name}: who is stronger?${few ? ` ${few}` : ''}`,
    lead: zh ? `${list ? `${list}：` : ''}${what}` : `${list ? `${list}: ` : ''}${what}`,
    description: (zh ? data.analysis?.summary.zh : data.analysis?.summary.en) || `${list ? `${list}${zh ? '：' : ': '}` : ''}${what}`,
    share: zh ? '分享這組比較' : 'Share this comparison',
  };
}

/** The heading row of a comparison inside another page: its name and a share button for its own address. */
function addShare(host: HTMLElement, data: PeerComparison, zh: boolean, named: boolean, used?: () => void) {
  const item = peerItem(data, zh);
  const row = document.createElement('div');
  row.className = 'peer-head';
  if (named) { const name = document.createElement('h5'); name.textContent = zh ? data.name.zh : data.name.en; row.append(name); }
  row.append(shareButton(item.share, () => ({ title: item.question, url: `${location.origin}${item.path}${zh ? '' : '?lang=en'}` }), zh, used));
  host.prepend(row);
}

const loading = (zh: boolean) => `<p class="trend-turn-loading" role="status"><span class="spinner" aria-hidden="true"></span>${zh ? '正在載入同業比較…' : 'Loading the comparison…'}</p>`;
const shown = new WeakMap<HTMLElement, string>();

/** Draws one group's comparison into the host; a slower earlier request never replaces a later choice. */
export async function showPeerComparison(host: HTMLElement, base: string, group: string, zh: boolean, current = '', named = !current, used?: () => void) {
  const ticket = `${group}:${zh}:${current}`;
  shown.set(host, ticket);
  host.innerHTML = loading(zh);
  let html: string;
  let data: PeerComparison | null = null;
  try {
    const response = await fetch(`${base}/${group}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    data = await response.json() as PeerComparison;
    html = peerComparisonHtml(data, zh, current);
  } catch {
    html = `<p class="peer-note">${zh ? '同業比較暫時讀不到，請稍後再試。' : 'The comparison is unavailable right now. Please try again later.'}</p>`;
  }
  if (shown.get(host) !== ticket) return;
  host.innerHTML = html;
  if (data) addShare(host, data, zh, named, used);
}

/** The standalone page: chips are links and the table came with the page. On /tools/peers/<group> the button at the top
 *  shares the group already; on /tools/peers the group that is open gets its own. */
export async function initPeerTool(section: HTMLElement, base: string, zh: boolean, used?: () => void) {
  const chips = section.querySelector<HTMLElement>('[data-peer-groups]')!;
  const host = section.querySelector<HTMLElement>('[data-peer-table]')!;
  if (!chips.childElementCount) return initPeerSection(section, base, zh);   // the server had no list yet
  const open = chips.querySelector<HTMLElement>('[aria-current]');
  if (open) chips.scrollLeft = open.offsetLeft - chips.offsetLeft - 16;
  const own = section.dataset.links === 'item';
  const id = section.dataset.group!;
  if (!host.dataset.ready) {
    await showPeerComparison(host, base, id, zh, '', !own, used);
    if (own) host.querySelector('.peer-head')?.remove();
  } else if (!own) addShare(host, { id, name: { zh: open?.textContent ?? '', en: open?.textContent ?? '' }, companies: [], analysis: null, figureRows: [], textRows: [] }, zh, true, used);
}

/** The section on /stocks: one button per group, the first one open. */
export async function initPeerSection(section: HTMLElement, base: string, zh: boolean) {
  const chips = section.querySelector<HTMLElement>('[data-peer-groups]')!;
  const host = section.querySelector<HTMLElement>('[data-peer-table]')!;
  const chosen = section.dataset.group;
  if (!chips.childElementCount) host.innerHTML = loading(zh);
  let groups: PeerGroup[];
  try {
    const response = await fetch(base, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const listed = (await response.json()).groups as Array<PeerGroup & { revision: number }>;
    groups = comparableGroups(listed, (id) => listed.some((g) => g.id === id && g.revision > 0));
  } catch {
    host.innerHTML = `<p class="peer-note">${zh ? '同業比較暫時讀不到，請稍後再試。' : 'The comparison is unavailable right now. Please try again later.'}</p>`;
    return;
  }
  if (!groups.length) { section.hidden = true; return; }
  const open = (id: string) => {
    section.dataset.group = id;
    for (const chip of chips.querySelectorAll('button')) chip.setAttribute('aria-pressed', String(chip.dataset.group === id));
    void showPeerComparison(host, base, id, zh);
  };
  chips.replaceChildren(...groups.map((group) => {
    const chip = document.createElement('button');
    chip.type = 'button'; chip.className = 'market-report-filter'; chip.dataset.group = group.id;
    chip.textContent = zh ? group.name.zh : group.name.en;
    chip.addEventListener('click', () => open(group.id));
    return chip;
  }));
  open(groups.some((g) => g.id === chosen) ? chosen! : groups[0].id);
}
