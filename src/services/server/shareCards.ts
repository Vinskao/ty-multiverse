import { englishNames } from './englishNames';
import { publicJsonSnapshot } from './homePublicReads';
import { CARD_ISSUE, CARD_KIND, cardPath, type ListedCard, type ShareCard } from '../../scripts/cards/shareCards';

const list = publicJsonSnapshot<{ kinds: ListedCard[] }>('/market/share-cards', 60_000, 3_600_000, 8_000);
const KEPT = 60;
const issues = new Map<string, () => Promise<ShareCard>>();

/** Every kind that has an issue, newest issue first. Throws while the market server is away. */
export const cardList = async () => (await list()).kinds.filter(card => card.issues.length);

/** One issue. Older issues stay readable although the list names only the newest ones, so what is kept here is limited. */
export function shareCard(kind: string, issue: string): Promise<ShareCard> {
  if (!CARD_KIND.test(kind) || !CARD_ISSUE.test(issue)) return Promise.reject(new Error('Invalid card'));
  const key = `${kind}/${issue}`;
  if (!issues.has(key)) {
    if (issues.size >= KEPT) issues.delete(issues.keys().next().value!);
    issues.set(key, publicJsonSnapshot<ShareCard>(`/market/share-cards/${key}`, 3_600_000, 86_400_000, 8_000));
  }
  return issues.get(key)!();
}

/** For English readers: an issue is kept as it was made, with the companies' Chinese names on both sides. */
export async function inEnglish(card: ShareCard): Promise<ShareCard> {
  const name = await englishNames();
  return { ...card, rows: card.rows.map(row => row.map(cell => ({ ...cell, en: name(cell.en) }))) };
}

/** For search engines: the newest issue of every kind. */
export const cardPaths = async () => (await cardList()).map(card => cardPath(card.kind, card.issues[0]));
