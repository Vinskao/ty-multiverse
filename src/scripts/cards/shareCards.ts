// 資料卡: one table of the site as a snapshot that never changes, with an address and a picture of its own (docs/SHARING.md).
// The market server makes them (maya-sawa docs/SHARE_CARDS.md); this file only shows and shares them.
import researchers from '../../storages/researchers.json';
import { shareButton } from '../share/share';

type Both = { zh: string; en: string };
type Column = Both & { number?: boolean; wide?: boolean; zhOnly?: boolean };
type Cell = Both & { tone?: 'up' | 'down' };
export type ShareCard = {
  kind: string; issue: string; asOf: string; researcher: string; more: string; dated: Both; title: Both; lead: Both; note: Both; source: Both;
  columns: Column[]; rows: Cell[][];
};
export type ListedCard = { kind: string; researcher: string; more: string; title: Both; lead: Both; dated: Both; issues: string[] };

export const CARD_KIND = /^[a-z][a-z0-9-]{2,29}$/;
export const CARD_ISSUE = /^[A-Za-z0-9][A-Za-z0-9-]{3,31}$/;

const escape = (text: unknown) => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const person = (id: string) => researchers.people.find(one => one.id === id);
export const cardPath = (kind: string, issue: string) => `/tools/cards/${kind}/${issue}`;
export const withLang = (path: string, zh: boolean) => (zh ? path : `${path}?lang=en`);

/** Text width in half characters: a Chinese character takes two. A phone (390px) shows about 36 next to each other. */
const halves = (text: string) => [...text].reduce((sum, c) => sum + (c.charCodeAt(0) > 0x2e80 ? 2 : 1), 0);
const PHONE = 36;

/** The table itself. A column that exists in Chinese only is left out in English instead of being shown as dashes. */
export function cardHtml(card: ShareCard, zh: boolean): string {
  const say = (text: Both) => escape(zh ? text.zh : text.en).replace(/第 (?=\d)/g, '第\u00a0');   // 第 2 stays on one line
  const shown = card.columns.map((column, at) => ({ column, at })).filter(({ column }) => zh || !column.zhOnly);
  const kind = (column: Column) => (column.number ? ' class="is-number"' : column.wide ? ' class="is-wide"' : '');
  const cell = (row: Cell[], { column, at }: { column: Column; at: number }, first: boolean) => {
    const found = row[at] ?? { zh: '—', en: '—' };
    const tone = found.tone ? ` data-tone="${found.tone === 'up' ? 'up' : 'down'}"` : '';
    return first ? `<th scope="row"${tone}>${say(found)}</th>` : `<td${kind(column)} data-label="${say(column)}"${tone}>${say(found)}</td>`;
  };
  // A row that does not fit a phone side by side becomes a block there: a sentence next to two other columns, or too much text in all.
  const room = shown.reduce((sum, { at }) => sum + Math.max(0, ...card.rows.map(row => halves((zh ? row[at]?.zh : row[at]?.en) ?? ''))), 0);
  const blocks = shown.length > 2 && (room > PHONE || shown.some(({ column }) => column.wide));
  const who = person(card.researcher);
  return `<div class="data-card"><div class="data-card-scroll" tabindex="0" role="region" aria-label="${say(card.title)}"><table class="data-card-table${blocks ? ' is-blocks' : ''}">`
    + `<thead><tr>${shown.map(({ column }) => `<th scope="col"${kind(column)}>${say(column)}</th>`).join('')}</tr></thead>`
    + `<tbody>${card.rows.map(row => `<tr>${shown.map((one, i) => cell(row, one, i === 0)).join('')}</tr>`).join('')}</tbody></table></div>`
    + `<div class="data-card-about"><p class="data-card-dated">${say(card.dated)}</p><p>${say(card.note)}</p>`
    + `<p>${zh ? '資料來源：' : 'Source: '}${say(card.source)}</p>`
    + (who ? `<p>${zh ? '整理：' : 'Put together by '}<a href="${withLang('/about/', zh)}#researcher-${who.id}">${say(who.name)}</a>${who.id === 'maya' ? (zh ? '（AI 基金經理人）' : ', AI fund manager') : zh ? '（AI 研究員）' : ', AI researcher'}</p>` : '')
    + `<p>${zh ? '非投資建議。' : 'Not investment advice.'}</p>`
    + (card.more.startsWith('/') ? `<p class="data-card-more"><a href="${escape(withLang(card.more, zh))}">${zh ? '看現在的資料' : 'See the live data'}</a></p>` : '') + `</div><div data-feedback-end="card:${escape(card.kind)}.${escape(card.issue)}"></div></div>`;
}

/** The words and the picture of one card on its own address; ToolLayout puts them in the page and its link preview. */
export function cardItem(card: ShareCard, zh: boolean) {
  const say = (text: Both) => (zh ? text.zh : text.en);
  return {
    path: cardPath(card.kind, card.issue), image: `/api/share-image/cards/${card.kind}.${card.issue}.png`,
    question: say(card.title), title: zh ? `${card.title.zh}（${card.dated.zh}）` : `${card.title.en} (${card.dated.en})`,
    lead: say(card.lead), description: `${say(card.lead)}${zh ? '' : ' '}${say(card.note)}`,
    share: zh ? '分享這張表' : 'Share this table',
  };
}

// ---- next to the live tables ----

/** What the button says where the live table holds more than the card does. */
const WORDS: Record<string, Both> = {
  'volume-week': { zh: '分享本週爆大量', en: "Share this week's volume spikes" },
  'macro-winds': { zh: '分享順風與逆風', en: 'Share tailwinds and headwinds' },
  'report-topics': { zh: '分享這週的主題', en: "Share this week's topics" },
};
let list: Promise<ListedCard[]> | null = null;
export const resetCardList = () => { list = null; };

function cards(): Promise<ListedCard[]> {
  list ??= fetch('/api/market/share-cards').then(async response => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return ((await response.json()) as { kinds?: ListedCard[] }).kinds ?? [];
  }).catch(() => { list = null; return []; });   // away: no buttons now, asked again at the next language switch
  return list;
}

/** A share button for the newest snapshot of this kind. Without a snapshot there is nothing to share, so no button. */
export async function addCardShare(host: HTMLElement, kind: string, zh: boolean): Promise<void> {
  const card = (await cards()).find(one => one.kind === kind);
  host.querySelector(':scope > .share')?.remove();
  if (!card?.issues.length) return;
  const url = `${location.origin}${withLang(cardPath(kind, card.issues[0]), zh)}`;
  const words = WORDS[kind];
  host.append(shareButton(words ? (zh ? words.zh : words.en) : zh ? '分享這張表' : 'Share this table', () => ({ title: zh ? card.title.zh : card.title.en, url }), zh));
}

/** The snapshots that belong to a page, folded to one line; hidden while there are none. */
async function fillList(host: HTMLElement, zh: boolean): Promise<void> {
  const page = host.dataset.cardList;
  const found = (await cards()).filter(card => card.more === page && card.issues.length);
  host.hidden = !found.length;
  if (!found.length) return;
  const open = host.querySelector('details')?.open ? ' open' : '';
  host.innerHTML = `<details class="ui-rule"${open}><summary>${zh ? `可以單獨分享的表（${found.length}）` : `Tables you can share (${found.length})`}</summary><ul>`
    + found.map(card => `<li><a href="${withLang(cardPath(card.kind, card.issues[0]), zh)}"><strong>${escape(zh ? card.title.zh : card.title.en)}</strong><span>${escape(zh ? card.dated.zh : card.dated.en)}</span></a></li>`).join('')
    + `<li><a href="${withLang('/tools/cards', zh)}"><strong>${zh ? '全部的表' : 'All tables'}</strong></a></li></ul></details>`;
}

/** Fills every `data-card-share` and `data-card-list` of the page; safe to call again after a language switch. */
export async function wireCardShares(root: ParentNode, zh: boolean): Promise<void> {
  await Promise.all([
    ...[...root.querySelectorAll<HTMLElement>('[data-card-share]')].map(host => addCardShare(host, host.dataset.cardShare!, zh)),
    ...[...root.querySelectorAll<HTMLElement>('[data-card-list]')].map(host => fillList(host, zh)),
  ]);
}
