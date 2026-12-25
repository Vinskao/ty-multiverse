// What the founder's holdings look like to each reader (maya-sawa docs/PUBLIC_API.md): everybody sees the three largest,
// a signed-in reader all of them and the return. The server decides; here is only what the page says about it.
import { dayText } from '../format/dates';

export type ReturnBasis = { accounts: string[]; estimated: { account: string; before: string }[] };
export type FounderReturn = { history: { date: string; returnPercent: number }[]; basis?: ReturnBasis };

const ACCOUNTS: Record<string, [zh: string, en: string]> = {
  sinopac: ['永豐', 'SinoPac'], ibkr: ['IBKR', 'IBKR'], schwab: ['嘉信', 'Schwab'], cash: ['場外現金', 'cash outside the brokers'], binance: ['加密貨幣', 'crypto'],
};
const list = (items: string[], zh: boolean) => zh ? items.join('、') : items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

export const signInHref = (here: string) => `/login?redirect=${encodeURIComponent(here)}`;
export const here = () => location.pathname + location.search;

/** "還有 14 檔，登入後可看。登入"; nothing when the reader already sees everything. */
export function moreHoldings(doc: Document, more: number | undefined, zh: boolean, page: string): HTMLElement | null {
  if (!more) return null;
  return invitation(doc, zh ? `還有 ${more} 檔，登入後可看。` : `${more} more after you sign in. `, zh, page);
}

/** "還有 12 則事件，登入後可看。登入" under the company events. */
export function moreEvents(doc: Document, more: number | undefined, zh: boolean, page: string): HTMLElement | null {
  if (!more) return null;
  return invitation(doc, zh ? `還有 ${more} 則事件，登入後可看。` : `${more} more ${more === 1 ? 'event' : 'events'} after you sign in. `, zh, page);
}

export function invitation(doc: Document, text: string, zh: boolean, page: string): HTMLElement {
  const line = doc.createElement('p');
  line.className = 'holdings-more';
  const link = doc.createElement('a');
  link.href = signInHref(page);
  link.textContent = zh ? '登入' : 'Sign in';
  line.append(text, link);
  return line;
}

/** Which accounts are in the return, and which of its days are estimates. */
export function returnNote(basis: ReturnBasis | undefined, zh: boolean): string {
  if (!basis?.accounts.length) return '';
  const name = (id: string) => (ACCOUNTS[id] ?? [id, id])[zh ? 0 : 1];
  const together = zh ? `${list(basis.accounts.map(name), true)}合計。` : `${list(basis.accounts.map(name), false)} together.`;
  if (!basis.estimated.length) return together;
  const days = list(basis.estimated.map(({ account, before }) => zh ? `${name(account)}在 ${dayText(before, 'zh')} 前` : `${name(account)} before ${dayText(before, 'en')}`), zh);
  return together + (zh ? `${days}沒有紀錄，用第一筆金額往前推，屬估計值。` : ` No records for ${days}: the first amount is used for those days, an estimate.`);
}
