import { callWithSignIn, signInHeaders, signInToken, SignedOut } from '../auth/callWithSignIn';
import { here, invitation, moreHoldings, returnNote, type FounderReturn, type ReturnBasis } from '../market/founderView';
import { formatNumber } from '../format/numbers';
import { dayText, momentText } from '../format/dates';
import { betaTexts, type PortfolioBeta } from '../market/portfolioBeta';
import { waitLine, writeStatus, writeWait } from '../loading/loading';

// The page /my-assets: one's own holdings, entered by hand, pasted, or proposed by one's own AI. Nothing is stored before the
// person has seen what changes and confirmed it. The server decides from the sign-in whose assets these are (docs/MY_ASSETS.md).

export const ASSETS = '/maya-sawa/market/my-assets';
const appLang = () => (window as any).AppLang;
export const t = (zh: string, en: string) => (appLang()?.get() === 'zh' ? zh : en);

export type Row = { account: string; market: string; code: string; name: string; quantity: number; cost: number | null; currency: string; price: number | null };
export type Holding = Row & { id: string; priceDate: string | null; changePercent: number | null; valueTwd: number | null; gainTwd: number | null; gainPercent: number | null };
type Changes = { added: Row[]; changed: { before: Row; after: Row }[]; removed: Row[]; same: number };
type Problem = { line: number; problem: string; code?: string };
type Mode = 'merge' | 'replace';
type Preview = { rows: Row[]; errors: Problem[]; changes: Changes; version: string };
export type Mine = { founder: true } | {
  founder: false; version: string; holdings: Holding[]; fx: Record<string, { rate: number; date: string }>;
  totals: { valueTwd: number; gainTwd: number | null; gainPercent: number | null; missing: number };
  history: { date: string; valueTwd: number }[]; proposals: { id: string; createdAt: string; mode: Mode; count: number; changes: Changes }[]; aiAddress: string | null;
};

export class Refused extends Error { constructor(public status: number) { super(`HTTP ${status}`); } }
export async function ask<T = any>(path = '', method = 'GET', body?: unknown): Promise<T> {
  const answer = await callWithSignIn(ASSETS + path, { method, ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
  if (!answer.ok) throw new Refused(answer.status);
  return answer.json();
}

const MARKET = () => ({ TW: t('台股', 'Taiwan'), US: t('美股', 'US'), JP: t('日股', 'Japan'), KR: t('韓股', 'Korea'), HK: t('港股', 'Hong Kong'), CASH: t('現金', 'Cash'), OTHER: t('其他', 'Other') }) as Record<string, string>;
export const twd = (value: number | null, signed = false) => value === null ? '—' : `NT$ ${formatNumber(value, 'count', { signed })}`;
const amount = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 6 });
export const title = (row: Row) => row.market === 'CASH' ? `${MARKET().CASH} ${row.code}` : row.name && row.name !== row.code ? `${row.name} ${row.market === 'OTHER' ? '' : row.code}`.trim() : row.code;

/** What somebody gives their own AI, so its answer can be pasted here. The first line of the table is read by the server. */
export const aiPrompt = () => t(
`請把我附上的券商截圖或對帳單整理成 CSV，只回傳表格，不要其他說明。
第一列固定是：帳戶,市場,代號,名稱,數量,平均成本,幣別,單價
規則：
- 帳戶寫券商名稱，例如 永豐。不要寫帳號、姓名、身分證字號。
- 市場只能是 TW（台股）、US（美股）、JP（日股）、KR（韓股）、HK（港股）、CASH（現金）、OTHER（基金、房產等沒有即時市價的東西）。
- 數量用股數。台股 1 張是 1000 股。
- 平均成本是每股的成本，用該市場的幣別。看不到就留空。
- 現金：市場寫 CASH，代號寫 TWD、USD 這類幣別，數量寫金額，融資借款寫負數。
- 單價只有 OTHER 要填，寫目前每一單位的價值，並填幣別。
- 數字照原文抄，看不清楚的那一列不要猜，最後另外告訴我是哪一列。`,
`Turn the broker screenshot or statement I attached into CSV. Answer with the table only.
The first line is always: account,market,code,name,quantity,cost,currency,price
Rules:
- account is the broker's name, such as IBKR. Never write account numbers, my name or ID numbers.
- market is one of TW, US, JP, KR, HK, CASH, or OTHER (funds, property and other things without a listed price).
- quantity is in shares. One Taiwan lot is 1000 shares.
- cost is the average cost of one share in that market's currency. Leave it empty if you cannot see it.
- For cash: market CASH, code is the currency such as USD, quantity is the amount; write a loan as a negative number.
- price is only for OTHER: the current value of one unit, with its currency.
- Copy numbers exactly. Do not guess a row you cannot read; tell me separately which one it was.`);

type Child = Node | string | null | undefined | false;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<Record<string, any>> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
    else if (key in element && key !== 'list') (element as any)[key] = value;
    else element.setAttribute(key, value);
  }
  element.append(...children.filter((child): child is Node | string => Boolean(child)));
  return element;
}
const tone = (value: number | null) => value === null || Math.round(value * 100) === 0 ? '' : value > 0 ? 'up' : 'down';

const why = (problem: Problem) => {
  const text = ({
    market: t('市場看不懂', 'the market is not recognised'), code: t('代號和市場不符', 'the code does not fit the market'),
    quantity: t('數量看不懂，或是零、負數', 'the quantity is missing, zero, negative or not a number'), cost: t('平均成本看不懂', 'the cost is not a number'),
    currency: t('幣別不符', 'the currency does not fit'), price: t('「其他」要填單價', '“Other” needs a price'), duplicate: t('和前面的列重複', 'the same holding appears twice'),
    empty: t('沒有讀到任何一列。第一列要是欄位名稱。', 'No rows were found. The first line must hold the column names.'), many: t('最多 200 筆', 'at most 200 rows'),
  } as Record<string, string>)[problem.problem] ?? problem.problem;
  return problem.line ? t(`第 ${problem.line} 列${problem.code ? `（${problem.code}）` : ''}：${text}`, `Line ${problem.line}${problem.code ? ` (${problem.code})` : ''}: ${text}`) : text;
};

const facts = (row: Row) => [`${amount(row.quantity)}${row.market === 'CASH' ? '' : t(' 股', ' units')}`, row.cost === null ? '' : t(`成本 ${amount(row.cost)}`, `cost ${amount(row.cost)}`), row.price === null || row.market !== 'OTHER' ? '' : t(`單價 ${amount(row.price)} ${row.currency}`, `price ${amount(row.price)} ${row.currency}`)].filter(Boolean).join(t('，', ', '));
/** What a confirmation would do, one line per holding, with the old and the new numbers. */
export function changeList(changes: Changes): HTMLElement {
  const line = (kind: string, word: string, row: Row, text: string) => h('li', { className: `asset-change ${kind}` }, h('b', {}, word), h('span', {}, `${title(row)}（${row.account}）`), h('span', {}, text));
  const items = [
    ...changes.added.map(row => line('is-new', t('新增', 'New'), row, facts(row))),
    ...changes.changed.map(({ before, after }) => line('is-changed', t('變更', 'Changed'), after, facts(before) === facts(after) ? facts(after) : `${facts(before)} → ${facts(after)}`)),
    ...changes.removed.map(row => line('is-gone', t('移除', 'Removed'), row, facts(row))),
  ];
  const box = h('div', {}, h('p', {}, t(`新增 ${changes.added.length}、變更 ${changes.changed.length}、移除 ${changes.removed.length}、沒有變動 ${changes.same}`,
    `${changes.added.length} new, ${changes.changed.length} changed, ${changes.removed.length} removed, ${changes.same} unchanged`)));
  if (items.length) box.append(h('ul', { className: 'asset-changes' }, ...items));
  return box;
}
const total = (changes: Changes) => changes.added.length + changes.changed.length + changes.removed.length;

export function toCsv(rows: Row[]): string {
  // A name that starts like a formula would be run by a spreadsheet when the file is opened.
  const cell = (value: unknown) => { let text = String(value ?? ''); if (/^[=+\-@\t]/.test(text) && Number.isNaN(Number(text))) text = `'${text}`; return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text; };
  return `\ufeff帳戶,市場,代號,名稱,數量,平均成本,幣別,單價\r\n${rows.map(row => [row.account, row.market, row.code, row.name, row.quantity, row.cost, row.currency, row.market === 'OTHER' ? row.price : ''].map(cell).join(',')).join('\r\n')}\r\n`;
}

function historyChart(days: { date: string; valueTwd: number }[]): HTMLElement {
  const values = days.map(day => day.valueTwd), low = Math.min(...values), high = Math.max(...values), span = high - low || 1;
  const points = days.map((day, i) => `${(i / (days.length - 1) * 600).toFixed(1)},${(150 - (day.valueTwd - low) / span * 140).toFixed(1)}`).join(' ');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 600 160'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', t('每日總值', 'Daily total'));
  const line = document.createElementNS(svg.namespaceURI, 'polyline') as SVGPolylineElement;
  line.setAttribute('points', points); line.setAttribute('vector-effect', 'non-scaling-stroke');
  svg.append(line);
  return h('figure', { className: 'asset-history' }, h('figcaption', {}, h('b', {}, t('每日總值', 'Daily total')), ` ${t('包含存入與提出，不是報酬率。', 'Includes money paid in or out, so it is not a return.')}`),
    svg, h('p', {}, h('span', {}, `${days[0].date} ${twd(days[0].valueTwd)}`), h('span', {}, `${days.at(-1)!.date} ${twd(days.at(-1)!.valueTwd)}`)));
}

export function initMyAssets(root: ParentNode = document): void {
  const page = root.querySelector<HTMLElement>('[data-my-assets]');
  if (!page || page.dataset.bound) return;
  page.dataset.bound = 'true';
  const part = <T extends HTMLElement = HTMLElement>(name: string) => page.querySelector<T>(`[data-asset-${name}]`)!;
  const [form, paste, file, prompt, preview, review] = [part<HTMLFormElement>('form'), part<HTMLTextAreaElement>('paste'), part<HTMLInputElement>('file'), part('prompt'), part('preview'), part('proposals')];
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  let state: 'loading' | 'out' | 'expired' | 'in' | 'founder' | 'noright' | 'failed' = 'loading';
  let mine: Extract<Mine, { founder: false }> | null = null;
  let source: { text: string } | { rows: Partial<Row>[] } | null = null;
  let seen: Preview | null = null;
  let mode: Mode = 'merge';
  let busy = '';
  let note = '';
  let erasing = false;
  let turn = 0;
  let beta: PortfolioBeta | null | 'loading' | 'failed' = 'loading';

  const showForm = () => {
    const market = field('market').value;
    form.querySelectorAll<HTMLElement>('[data-for]').forEach(label => { label.hidden = !label.dataset.for!.split(' ').includes(market === 'CASH' || market === 'OTHER' ? market : 'STOCK'); });
  };
  const failure = (error: unknown) => {
    if (error instanceof SignedOut) { state = 'expired'; return ''; }
    const status = error instanceof Refused ? error.status : 0;
    return status === 409 ? t('你的資料剛才在別的地方改過，請再看一次預覽。', 'Your assets were changed somewhere else. Please look at the preview again.')
      : status === 429 ? t('操作太頻繁，請過一分鐘再試。', 'Too many requests. Please try again in a minute.')
        : status === 422 ? t('有資料不能存：請檢查數字，總數最多 200 筆。', 'Some of this cannot be saved: check the numbers; at most 200 holdings in total.')
          : t('網站暫時沒有回應，請再試一次。', 'The site did not answer. Please try again.');
  };

  const renderPreview = () => {
    preview.hidden = !source;
    if (!source) { preview.replaceChildren(); return; }
    if (!seen) { preview.replaceChildren(busy === 'preview' ? h('p', { role: 'status' }, waitLine(t('讀取中…', 'Reading…'))) : h('p', { role: 'alert' }, note)); return; }
    const count = total(seen.changes), blocked = mode === 'replace' && seen.errors.length > 0;
    const choice = (value: Mode, text: string) => h('label', {}, h('input', { type: 'radio', name: 'asset-mode', checked: mode === value, onchange: () => { mode = value; void look(); } }), ` ${text}`);
    preview.replaceChildren(
      h('h2', {}, t('確認之前先看一次', 'Check before saving')), ...(seen.errors.length ? [h('ul', { className: 'asset-errors', role: 'alert' }, ...seen.errors.map(problem => h('li', {}, why(problem))))] : []),
      ...('text' in source ? [h('div', { className: 'asset-mode' }, choice('merge', t('只更新列出來的，其他不動', 'Update only what is listed')), choice('replace', t('這是完整清單：同一個帳戶裡沒列到的就移除', 'This is the complete list: remove what is missing from the same account')))] : []),
      changeList(seen.changes),
      h('p', { className: 'asset-buttons' },
        h('button', { type: 'button', className: 'assets-primary', disabled: !count || blocked || busy === 'save', 'aria-busy': String(busy === 'save'), onclick: save }, busy === 'save' ? t('儲存中…', 'Saving…') : t(`確認，存 ${count} 筆變動`, `Confirm ${count} changes`)),
        h('button', { type: 'button', className: 'assets-button', onclick: () => { source = seen = null; note = ''; renderPreview(); } }, t('取消', 'Cancel'))),
      seen.errors.length && !blocked && count ? h('small', {}, t('上面有問題的列不會存。', 'The rows listed above will not be saved.')) : blocked ? h('small', {}, t('有看不懂的列時不能用完整清單，否則那幾檔會被移除。', 'A complete list cannot be used while a row is unreadable: that holding would be removed.')) : null as any,
      h('p', { role: 'status' }, note));
  };
  const look = async () => {
    if (!source) return;
    busy = 'preview'; seen = null; note = ''; renderPreview();
    const wanted = source;
    try { const answer = await ask<Preview>('/preview', 'POST', { ...source, mode }); if (source !== wanted) return; seen = answer; } catch (error) { note = failure(error); }
    busy = '';
    render();
    preview.scrollIntoView?.({ block: 'nearest' });
  };
  const save = async () => {
    if (!seen || busy) return;
    busy = 'save'; note = ''; renderPreview();
    try {
      await ask('/holdings', 'PUT', { rows: seen.rows, mode, version: seen.version });
      source = seen = null; form.reset(); paste.value = ''; showForm();
      page.querySelectorAll<HTMLDetailsElement>('[data-asset-way]').forEach(way => { way.open = false; });
      busy = '';
      await load();
      part('summary').scrollIntoView?.({ block: 'center' });
      return;
    } catch (error) {
      const again = error instanceof Refused && error.status === 409;
      busy = '';
      if (again) await look();
      note = failure(error);
    }
    render();
  };

  const act = async (work: () => Promise<unknown>) => {
    if (busy) return;
    busy = 'act'; render();
    if (state === 'in') writeStatus(part('note'), t('處理中…', 'Working…'), true);
    try { await work(); note = ''; } catch (error) { note = failure(error); }
    busy = '';
    if (state === 'in') { const kept = note; await load(); note = kept; }
    render();
  };

  const edit = (row: Holding) => {
    const way = page.querySelector<HTMLDetailsElement>('[data-asset-way="form"]')!;
    way.open = true;
    field('market').value = row.market; field('code').value = row.code; field('name').value = row.name; field('quantity').value = String(row.quantity);
    field('cost').value = row.cost === null ? '' : String(row.cost); field('account').value = row.account; field('currency').value = row.currency; field('price').value = row.market === 'OTHER' ? String(row.price) : '';
    showForm();
    way.scrollIntoView?.({ block: 'center' }); field('quantity').focus();
  };
  const holdingRow = (row: Holding) => {
    const worth = mine!.totals.valueTwd, share = row.valueTwd !== null && worth > 0 && row.valueTwd > 0 ? row.valueTwd / worth * 100 : null;
    let sure = false;
    const gone = h('button', { type: 'button', className: 'assets-button', onclick: () => {
      if (!sure) { sure = true; gone.textContent = t('確定刪除？', 'Delete?'); return; }
      void act(() => ask(`/holdings/${encodeURIComponent(row.id)}`, 'DELETE'));
    } }, t('刪除', 'Delete'));
    const pair = (name: string, value: string, extra = '', className = '') => h('div', { className }, h('dt', {}, name), h('dd', {}, value, extra ? h('small', {}, extra) : null));
    return h('li', { className: 'asset-row' },
      h('div', { className: 'asset-name' }, h('b', {}, title(row)), h('small', {}, `${row.account} · ${MARKET()[row.market]}`)),
      h('dl', {},
        pair(row.market === 'CASH' ? t('金額', 'Amount') : t('數量', 'Quantity'), amount(row.quantity)),
        row.market === 'CASH' ? null : pair(t('現價', 'Price'), row.price === null ? t('報價抓取中', 'Price pending') : amount(row.price), row.priceDate ?? row.currency),
        pair(t('市值', 'Value'), twd(row.valueTwd), share === null ? '' : `${formatNumber(share, 'percent', { digits: 1 })}`),
        row.gainTwd === null ? null : pair(t('損益', 'Gain'), twd(row.gainTwd, true), formatNumber(row.gainPercent, 'percent', { signed: true }), tone(row.gainTwd))),
      h('p', { className: 'asset-buttons' }, h('button', { type: 'button', className: 'assets-button', onclick: () => edit(row) }, t('修改', 'Edit')), gone));
  };

  // The founder has no holdings here, but this is where one looks for the hedge (2026-12-28).
  const showBeta = () => {
    const box = part('beta');
    box.setAttribute('aria-busy', String(beta === 'loading'));
    if (beta === 'loading') { writeWait(box, t('載入中…', 'Loading…')); return; }
    if (beta === 'failed' || !beta) { box.replaceChildren(h('p', {}, t('Beta 暫時算不出來，請稍後重新整理。', 'The beta is not available right now. Please reload later.'))); return; }
    const texts = betaTexts(beta, appLang()?.get() === 'zh');
    box.replaceChildren(h('p', {}, h('span', {}, texts.label), h('strong', {}, texts.value)), h('small', {}, texts.note),
      h('ul', { className: 'asset-list' }, ...texts.details.split('\n').map(line => h('li', {}, line))));
  };
  const loadBeta = async () => {
    try {
      const answer = await callWithSignIn('/api/market/portfolio');
      beta = answer.ok ? (await answer.json()).beta ?? null : 'failed';
    } catch { beta = 'failed'; }
    if (state === 'founder') render();
  };

  const render = () => {
    page.dataset.state = state;
    page.querySelectorAll<HTMLElement>('[data-when]').forEach(element => { element.hidden = !element.dataset.when!.split(' ').includes(state === 'expired' ? 'out' : state); });
    const status = part('status');
    writeStatus(status, { loading: t('載入中…', 'Loading…'), out: '', in: '', founder: '',
      expired: t('登入已經過期，請再登入一次。', 'Your sign-in has expired. Please sign in again.'),
      noright: t('這個帳號還不能使用，請到聯絡頁告訴我們。', 'This account cannot use this page yet. Please write to us on the contact page.'),
      failed: t('你的資產暫時無法載入，請重新整理再試。', 'Your assets could not be loaded. Please reload the page.') }[state], state === 'loading');
    status.hidden = !status.textContent;
    prompt.textContent = aiPrompt();
    if (state === 'founder') showBeta();
    if (state !== 'in' || !mine) { review.replaceChildren(); part('list').replaceChildren(); return; }
    const { totals, holdings, proposals, history, fx, aiAddress } = mine;
    const has = holdings.length > 0;
    part('summary').replaceChildren(...(has ? [
      h('p', {}, h('span', {}, t('總值', 'Total')), h('strong', {}, twd(totals.valueTwd))),
      totals.gainTwd === null ? '' : h('p', {}, h('span', {}, t('未實現損益', 'Unrealised gain')), h('strong', { className: tone(totals.gainTwd) }, `${twd(totals.gainTwd, true)}（${formatNumber(totals.gainPercent, 'percent', { signed: true })}）`)),
      h('small', {}, [totals.missing ? t(`${totals.missing} 筆還沒有報價，沒有算進總值。新代號約幾分鐘內補上；一直沒有就檢查代號。`, `${totals.missing} holdings have no price yet and are not in the total. A new code gets one within minutes; if not, check the code.`) : '',
        Object.keys(fx).length ? t(`匯率：${Object.entries(fx).map(([code, item]) => `1 ${code} = ${formatNumber(item.rate, 'decimal', { digits: item.rate < 1 ? 4 : 2 })} 台幣`).join('、')}。損益不含匯差。`, `Rates: ${Object.entries(fx).map(([code, item]) => `1 ${code} = ${formatNumber(item.rate, 'decimal', { digits: item.rate < 1 ? 4 : 2 })} TWD`).join(', ')}. Gains leave out currency changes.`) : ''].filter(Boolean).join(' ')),
    ] : [h('p', {}, t('還沒有資料。從下面選一種方式開始。', 'Nothing here yet. Start with one of the ways below.'))]));
    review.hidden = !proposals.length;
    review.replaceChildren(...proposals.map(item => h('section', { className: 'asset-proposal' },
      h('h2', {}, t(`你的 AI 送來 ${item.count} 筆，請確認`, `Your AI sent ${item.count} rows. Please check them`)), h('small', {}, momentText(item.createdAt)), changeList(item.changes),
      h('p', { className: 'asset-buttons' },
        h('button', { type: 'button', className: 'assets-primary', disabled: Boolean(busy), onclick: () => act(() => ask(`/proposals/${item.id}/confirm`, 'POST', { version: mine!.version })) }, t('確認存檔', 'Confirm')),
        h('button', { type: 'button', className: 'assets-button', disabled: Boolean(busy), onclick: () => act(() => ask(`/proposals/${item.id}`, 'DELETE')) }, t('不要存', 'Discard'))))));
    part('list').replaceChildren(...[...holdings].sort((a, b) => (b.valueTwd ?? -Infinity) - (a.valueTwd ?? -Infinity)).map(holdingRow));
    part('history').replaceChildren(...(history.length > 1 ? [historyChart(history)] : []));
    page.querySelectorAll<HTMLElement>('[data-has]').forEach(element => { element.hidden = !has; });
    const link = part('connect'); link.hidden = !aiAddress; part('address').textContent = aiAddress ?? '';
    part('note').textContent = source ? '' : note;
    const erase = part<HTMLButtonElement>('erase');
    erase.textContent = erasing ? t('確定全部刪除？不能復原，再按一次', 'Delete everything? This cannot be undone. Press again') : t('刪除我的全部資產資料', 'Delete all my asset data');
    renderPreview();
  };

  const load = async () => {
    const now = ++turn;
    if (!signInToken()) { state = state === 'in' || state === 'expired' ? 'expired' : 'out'; mine = null; render(); return; }
    try {
      const answer = await ask<Mine>();
      if (now !== turn) return;
      if (answer.founder) { state = 'founder'; mine = null; void loadBeta(); } else {
        const first = !mine;
        state = 'in'; mine = answer;
        if (first && !answer.holdings.length) page.querySelector<HTMLDetailsElement>('[data-asset-way="form"]')!.open = true;
      }
    } catch (error) {
      if (now !== turn) return;
      if (mine && !(error instanceof SignedOut)) note = failure(error);
      else { mine = null; state = error instanceof SignedOut ? 'expired' : error instanceof Refused && error.status === 403 ? 'noright' : 'failed'; }
    }
    render();
  };

  field('market').addEventListener('change', showForm);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const number = (text: string) => text.trim() === '' ? null : Number(text.replaceAll(',', ''));
    const cash = values.market === 'CASH', other = values.market === 'OTHER';
    const row = { account: values.account.trim(), market: values.market, code: cash ? values.currency : values.code.trim(), name: cash ? '' : values.name.trim(), quantity: number(values.quantity), cost: cash ? null : number(values.cost), currency: cash || other ? values.currency : '', price: other ? number(values.price) : null };
    const bad = [row.quantity, row.cost, row.price].some(value => Number.isNaN(value)) || row.quantity === null || !row.code;
    note = '';
    if (bad) { source = { rows: [] }; seen = null; note = t('請填代號和數量，數量要是數字。', 'Enter the code and the quantity; the quantity must be a number.'); renderPreview(); return; }
    mode = 'merge'; source = { rows: [row as Row] };
    void look();
  });
  part('read').addEventListener('click', () => { source = { text: paste.value }; mode = 'merge'; void look(); });
  part('pick').addEventListener('click', () => file.click());
  file.addEventListener('change', async () => {
    const chosen = file.files?.[0];
    file.value = '';
    if (!chosen) return;
    if (chosen.size > 60000) { source = { rows: [] }; seen = null; note = t('檔案太大。請只留持股的表格，最多 200 筆。', 'The file is too large. Keep only the holdings, at most 200 rows.'); renderPreview(); return; }
    // Taiwanese brokers still export Big5; UTF-8 that does not decode cleanly is read again as Big5.
    const bytes = await chosen.arrayBuffer();
    try { paste.value = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { paste.value = new TextDecoder('big5').decode(bytes); }
    source = { text: paste.value }; mode = 'merge';
    void look();
  });
  page.querySelectorAll<HTMLButtonElement>('[data-asset-copy]').forEach(button => button.addEventListener('click', async () => {
    const text = button.dataset.assetCopy === 'prompt' ? aiPrompt() : mine?.aiAddress ?? '';
    const before = button.textContent;
    try { await navigator.clipboard.writeText(text); button.textContent = t('已複製', 'Copied'); } catch { button.textContent = t('請長按文字複製', 'Select the text to copy'); }
    setTimeout(() => { button.textContent = before; }, 2000);
  }));
  part('export').addEventListener('click', () => {
    if (!mine) return;
    const url = URL.createObjectURL(new Blob([toCsv(mine.holdings)], { type: 'text/csv;charset=utf-8' }));
    const link = h('a', { href: url, download: `my-assets-${new Date().toISOString().slice(0, 10)}.csv` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  });
  part('erase').addEventListener('click', () => {
    if (!erasing) { erasing = true; render(); return; }
    erasing = false;
    void act(() => ask('', 'DELETE'));
  });
  window.addEventListener('storage', event => { if (page.isConnected && (event.key === 'token' || event.key === null)) void load(); });
  appLang()?.onChange(() => render());
  showForm(); render(); void load();
}

/** Home page: the founder's assets as the demo (names and return only), or one's own. The founder sees the account zone instead. */
export function initAssetsHome(root: ParentNode = document): void {
  const zone = root.querySelector<HTMLElement>('[data-assets-home]');
  if (!zone || zone.dataset.bound) return;
  zone.dataset.bound = 'true';
  const body = zone.querySelector<HTMLElement>('[data-assets-body]')!;
  const tabs = [...zone.querySelectorAll<HTMLButtonElement>('[data-assets-view]')];
  let view: 'demo' | 'mine' = 'demo';
  let own: Extract<Mine, { founder: false }> | null = null;
  type Result = { percent: number; since: string; until: string; basis?: ReturnBasis } | 'signed-out' | 'failed';
  let demo: { names: string[]; more: number; result: Result } | 'failed' | null = null;
  const door = (text: string, action: string) => h('div', { className: 'assets-door' }, h('p', {}, text), h('a', { className: 'assets-button', href: '/my-assets' }, action));
  const render = () => {
    tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.assetsView === view)));
    if (view === 'mine') {
      const has = own && own.holdings.length ? own : null;
      body.replaceChildren(...(has ? [
        h('p', { className: 'assets-total' }, h('strong', {}, twd(has.totals.valueTwd)), has.totals.gainTwd === null ? null : h('span', { className: tone(has.totals.gainTwd) }, `${twd(has.totals.gainTwd, true)}（${formatNumber(has.totals.gainPercent, 'percent', { signed: true })}）`)),
        door(has.proposals.length ? t('你的 AI 送來新資料，等你確認。', 'Your AI sent new data that waits for you.') : t(`共 ${has.holdings.length} 筆，只有你看得到。`, `${has.holdings.length} holdings. Only you can see them.`), t('打開我的資產', 'Open my assets')),
      ] : [door(t('記下自己的持股和現金，每天用收盤價算總值。不用給券商帳號密碼，只有你看得到。', 'Keep your own holdings and cash, valued every day at closing prices. No broker login needed, and only you can see it.'), t('開始', 'Start'))]));
      return;
    }
    if (!demo) { writeWait(body, t('載入中…', 'Loading…'), true); return; }
    if (demo === 'failed') { body.replaceChildren(h('p', {}, t('示範暫時無法載入。', 'The demo could not be loaded.'))); return; }
    const { names, more, result } = demo;
    const zh = appLang()?.get() === 'zh';
    const lines: (Node | null)[] = result === 'signed-out'
      ? [invitation(document, !more ? t('報酬率登入後可看。', 'Sign in to see the return. ') : t(`還有 ${more} 檔和報酬率，登入後可看。`, `${more} more and the return after you sign in. `), zh, here())]
      : [moreHoldings(document, more, zh, here()),
        h('p', {}, t('創辦人的持股，金額和股數不公開。', 'What the founder holds. Amounts and share counts are not public.'),
          ...(result === 'failed' ? [t('報酬率暫時讀不到。', ' The return cannot be read right now.')] : [
            t(`${dayText(result.since, 'zh')} 至 ${dayText(result.until, 'zh')} 的報酬率：`, ` Return from ${dayText(result.since, 'en')} to ${dayText(result.until, 'en')}: `),
            h('span', { className: tone(result.percent) }, formatNumber(result.percent, 'percent', { signed: true }))])),
        result === 'failed' ? null : h('p', { className: 'assets-note' }, returnNote(result.basis, zh), t('入出金還沒有扣除，所以轉帳會被算成漲跌。', ' Deposits and withdrawals are not removed yet, so transfers count as gains or losses.'))];
    body.replaceChildren(h('ul', { className: 'assets-names' }, ...names.map(name => h('li', {}, name))), ...lines.filter(line => line !== null));
  };
  const readReturn = async (): Promise<Result> => {
    if (!signInToken()) return 'signed-out';
    try {
      const answer = await callWithSignIn('/api/market/research-economics');
      if (!answer.ok) throw new Error(String(answer.status));
      const { history, basis } = await answer.json() as FounderReturn;
      return history.length ? { percent: history.at(-1)!.returnPercent, since: history[0].date, until: history.at(-1)!.date, basis } : 'failed';
    } catch (error) { if (error instanceof SignedOut) return 'signed-out'; console.warn('Founder return unavailable', error); return 'failed'; }
  };
  const loadDemo = async () => {
    try {
      const result = await readReturn(); // first: a sign-in renewed meanwhile also counts for the holdings
      const answer = await fetch('/api/market/dashboard', { headers: signInHeaders() });
      if (!answer.ok) throw new Error(String(answer.status));
      const { automatic } = await answer.json();
      demo = { names: (automatic?.positions ?? []).map((item: any) => item.name && item.name !== item.code ? `${item.name} ${item.code}` : item.code), more: automatic?.more ?? 0, result };
    } catch (error) { console.warn('Founder demo unavailable', error); demo = 'failed'; }
    render();
  };
  const load = async () => {
    own = null;
    if (signInToken()) {
      zone.hidden = true;
      try {
        const answer = await ask<Mine>();
        if (answer.founder) return;
        own = answer;
        if (answer.holdings.length || answer.proposals.length) view = 'mine';
      } catch (error) { if (!(error instanceof SignedOut)) console.warn('My assets unavailable', error); }
    }
    zone.hidden = false;
    render();
    void loadDemo();
  };
  tabs.forEach(tab => tab.addEventListener('click', () => { view = tab.dataset.assetsView as typeof view; render(); }));
  appLang()?.onChange(render);
  void load();
}
