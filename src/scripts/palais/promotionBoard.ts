import { formatNumber } from '../format/numbers';

export type PromotionChannel = { state: string; url: string | null; views?: number; likes?: number; replies?: number; reposts?: number };
export type PromotionPost = { tool: string; angle: string; title: string; text: string; at: string; visitors: number; channels: Record<string, PromotionChannel> };
type Upcoming = { title: string; text: string; path: string } | null;
type CardKind = { kind: string; title: string | null; issue: string | null; weekday: number | null; posted: string | null; researcher: string };
export type Promotion = { enabled: boolean; posts: PromotionPost[]; next: Upcoming; cards?: { enabled: boolean; next: Upcoming; kinds: CardKind[] } };
type Lang = 'zh' | 'en';

const PLATFORMS: Record<string, string> = { threads: 'Threads', facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn' };
const count = (value: number) => formatNumber(value, 'count');

function numbers(channel: PromotionChannel, zh: boolean): string {
  const parts: [number | undefined, string, string][] = [
    [channel.views, '次瀏覽', 'views'], [channel.likes, '個讚', 'likes'], [channel.replies, '則回覆', 'replies'], [channel.reposts, '次轉發', 'reposts'],
  ];
  // A number the platform did not give is left out: it is unknown, not zero.
  return parts.filter(([value]) => typeof value === 'number').map(([value, a, b]) => `${count(value!)} ${zh ? a : b}`).join(zh ? '、' : ', ');
}

function state(name: string, channel: PromotionChannel, zh: boolean): string {
  if (channel.state === 'published') return [name, numbers(channel, zh)].filter(Boolean).join(' ');
  if (channel.state === 'queued' || channel.state === 'publishing') return zh ? `${name} 排隊中` : `${name} waiting`;
  if (channel.state === 'pending_review') return zh ? `${name} 要到平台確認有沒有發出` : `${name} needs a check on the platform`;
  return zh ? `${name} 沒有發出` : `${name} was not posted`;
}

const DAYS = { zh: ['週一', '週二', '週三', '週四', '週五', '週六', '週日'], en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] };
const shortDay = (at: string, zh: boolean) => new Date(at).toLocaleDateString(zh ? 'zh-TW' : 'en', { month: 'numeric', day: 'numeric', timeZone: 'Asia/Taipei' });
type Add = (parent: HTMLElement, tag: string, text: string, className?: string) => HTMLElement;

/** The data cards (docs/SHARING.md): folded, because the list is long and only the next one matters every day. */
function renderCards(root: HTMLElement, cards: NonNullable<Promotion['cards']>, zh: boolean, add: Add): void {
  const ready = cards.kinds.filter(card => card.title && card.issue);
  if (!cards.enabled) add(root, 'p', zh ? '資料卡的自動發文還沒開啟。' : 'Automatic posting of the data cards is off.', 'ai-visibility-note');
  if (cards.next) add(root, 'p', `${zh ? '下一張：' : 'Next card: '}${cards.next.title}`, 'ai-visibility-note').title = cards.next.text;
  if (!ready.length) return;
  const fold = add(root, 'details', '');
  add(fold, 'summary', zh ? `資料卡：${ready.length} 種可以發` : `Data cards: ${ready.length} kinds ready`);
  const list = add(fold, 'ul', '', 'aiv-posts');
  for (const card of ready) {
    const item = add(list, 'li', '');
    (add(item, 'a', card.title!) as HTMLAnchorElement).href = `/tools/cards/${encodeURIComponent(card.kind)}/${encodeURIComponent(card.issue!)}`;
    const day = card.weekday === null ? (zh ? '輪流' : 'in turn') : DAYS[zh ? 'zh' : 'en'][card.weekday];
    const posted = card.posted ? (zh ? `${shortDay(card.posted, zh)} 發過` : `posted ${shortDay(card.posted, zh)}`) : (zh ? '還沒發過' : 'not posted yet');
    add(item, 'small', `　${day}　${posted}`);
  }
}

/** The owner's promotion board: what goes out next, and what every post brought (maya-sawa docs/SERVICE_PROMOTION.md). */
export function renderPromotion(root: HTMLElement, promotion: Promotion | null | undefined, lang: Lang): void {
  root.replaceChildren();
  root.hidden = !promotion;
  if (!promotion) return;
  const zh = lang === 'zh', doc = root.ownerDocument;
  const add = (parent: HTMLElement, tag: string, text: string, className = '') => {
    const node = doc.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    parent.append(node);
    return node;
  };
  add(root, 'h3', zh ? '服務推廣' : 'Service promotion', 'aiv-sub');
  if (!promotion.enabled) add(root, 'p', zh ? '自動發文還沒開啟。' : 'Automatic posting is off.', 'ai-visibility-note');
  if (promotion.next) add(root, 'p', `${zh ? '下一篇：' : 'Next: '}${promotion.next.title}`, 'ai-visibility-note').title = promotion.next.text;
  if (promotion.cards) renderCards(root, promotion.cards, zh, add);
  if (!promotion.posts.length) { add(root, 'p', zh ? '還沒有推廣貼文。' : 'No promotion posts yet.', 'ai-visibility-note'); return; }
  const list = add(root, 'ul', '', 'aiv-posts');
  for (const post of promotion.posts) {
    const item = add(list, 'li', '');
    const head = add(item, 'div', '', 'aiv-post-head');
    add(head, 'strong', post.title).title = post.text;
    add(head, 'span', zh ? `帶來 ${count(post.visitors)} 人` : `${count(post.visitors)} visitors`, 'aiv-post-visitors');
    const line = add(item, 'small', shortDay(post.at, zh));
    for (const [key, channel] of Object.entries(post.channels)) {
      line.append('　');
      const text = state(PLATFORMS[key] ?? key, channel, zh);
      if (channel.url?.startsWith('https://')) {
        const link = add(line, 'a', text) as HTMLAnchorElement;
        link.href = channel.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      } else line.append(text);
    }
  }
}
