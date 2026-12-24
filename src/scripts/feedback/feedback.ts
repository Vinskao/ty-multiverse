// The words of the feedback system (docs/FEEDBACK.md). They must stay the same as in maya-sawa databases/feedback_db.py.
import { visitSource } from '../tools/source';

export const CHANNELS = ['site', 'line', 'threads', 'facebook', 'instagram', 'linkedin', 'youtube', 'podcast', 'email'] as const;
export const KINDS = ['reading', 'stock', 'macro', 'research', 'peer', 'card', 'tool', 'report', 'article', 'video', 'post', 'test'] as const;
export const ANSWERS = ['useful', 'okay', 'unclear'] as const;
export const REASONS = ['long', 'hard', 'known', 'wrong', 'sound'] as const;
export type Channel = typeof CHANNELS[number];
export type Kind = typeof KINDS[number];
export type Answer = typeof ANSWERS[number];
export type Reason = typeof REASONS[number];
export type Thing = { kind: Kind; target: string };
export type Feedback = Thing & { visitor: string; channel: Channel; answer?: Answer; reason?: Reason };

const VISITOR = /^[A-Za-z0-9_-]{16,64}$/;
const TARGET = /^[A-Za-z0-9][A-Za-z0-9._:/@-]{0,79}$/;
const VISIT_KEY = 'tym-visit-channel';
const one = <T extends string>(list: readonly T[], value: unknown): value is T => (list as readonly unknown[]).includes(value);

/** What a page says about itself: "stock:2330.7" (the seventh version of that analysis). */
export function thingOf(value: string | undefined | null): Thing | null {
  const [, kind, target] = /^([a-z]+):(.+)$/.exec(value ?? '') ?? [];
  return one(KINDS, kind) && TARGET.test(target) ? { kind, target } : null;
}

/** The last element of a text that is drawn by a script: reaching it asks about that text. */
export function feedbackEnd(kind: Kind, target: string): HTMLElement {
  const end = document.createElement('div');
  end.dataset.feedbackEnd = `${kind}:${target}`;
  return end;
}

/** The same thing in an address: /feedback/threads/stock-2330.7 */
export function parseItem(item: string): Thing | null {
  const found = thingOf(item.replace('-', ':'));
  return found && found.kind !== 'test' ? found : null;
}
export const landingPath = (channel: Channel, thing: Thing) => `/feedback/${channel}/${thing.kind}-${thing.target}`;

/** The address of the thing itself, for "back to it" and for the Palais. A part after the last dot is its version. */
export function whereIs({ kind, target }: Thing): string {
  const at = target.lastIndexOf('.');
  const [name, version] = at > 0 ? [target.slice(0, at), target.slice(at + 1)] : [target, ''];
  switch (kind) {
    case 'reading': return `/tools/reading/${target}`;
    case 'stock': return `/stocks/?stock=${encodeURIComponent(name)}`;
    case 'research': return `/stocks/?stock=${encodeURIComponent(name)}&tab=research`;
    case 'peer': return `/tools/peers/${name}`;
    case 'card': return `/tools/cards/${name}/${version}`;
    case 'tool': return `/tools/${target}`;
    case 'article': return `/work/${target}`;
    case 'macro': return '/macro/';
    case 'report': return '/reports/';
    case 'video': return ({ 'founder-message': '/about/', 'run-film': '/vitality', 'product-intro': '/tools/intro' } as Record<string, string>)[target] ?? '/';
    default: return '/';
  }
}

/** Server-side check of a posted body: only these fields, only known words. */
export function feedbackPayload(body: unknown): Feedback | null {
  if (!body || typeof body !== 'object') return null;
  const { visitor, channel, kind, target, answer, reason } = body as Record<string, unknown>;
  if (typeof visitor !== 'string' || !VISITOR.test(visitor) || typeof target !== 'string' || !TARGET.test(target)) return null;
  if (!one(CHANNELS, channel) || !one(KINDS, kind)) return null;
  if (answer !== undefined && !one(ANSWERS, answer)) return null;
  if (reason !== undefined && (!one(REASONS, reason) || answer === undefined || answer === 'useful')) return null;
  return { visitor, channel, kind, target, ...(answer ? { answer } : {}), ...(reason ? { reason } : {}) };
}

/** Which of our channels brought this visit. Kept until the tab is closed, so what is opened next counts for it too. */
export function visitChannel(address: string, referrer: string, storage: Pick<Storage, 'getItem' | 'setItem'>): Channel {
  const from = visitSource(address, referrer);
  try {
    if (from !== 'site' && one(CHANNELS, from)) storage.setItem(VISIT_KEY, from);
    const kept = storage.getItem(VISIT_KEY);
    return one(CHANNELS, kept) ? kept : 'site';
  } catch { return one(CHANNELS, from) ? from : 'site'; }
}

const ZH: Record<Kind, string> = { reading: '這一集', stock: '這篇分析', macro: '這篇總經評論', research: '這份研究', peer: '這張比較表', card: '這張表', tool: '這一頁',
  report: '這份報告的重點', article: '這篇文章', video: '這支影片', post: '這篇貼文', test: '這個測試' };
const EN: Record<Kind, string> = { reading: 'this episode', stock: 'this analysis', macro: 'this macro note', research: 'this research', peer: 'this comparison', card: 'this table', tool: 'this page',
  report: 'this report summary', article: 'this article', video: 'this video', post: 'this post', test: 'this test' };

export function wordsOf(zh: boolean) {
  return zh ? {
    ask: (kind: Kind) => `${ZH[kind]}對你有幫助嗎？`,
    answers: { useful: '有幫助', okay: '普通', unclear: '不太懂' } as Record<Answer, string>,
    why: '哪裡不夠好？可以不選。',
    reasons: { long: '太長', hard: '太難', known: '都知道了', wrong: '內容有誤', sound: '聲音不清楚' } as Record<Reason, string>,
    thanks: '謝謝，收到了！', failed: '剛剛沒有存到，請再按一次。', close: '關閉', label: '回饋',
  } : {
    ask: (kind: Kind) => `Was ${EN[kind]} useful?`,
    answers: { useful: 'Useful', okay: 'So-so', unclear: 'Unclear' } as Record<Answer, string>,
    why: 'What could be better? You can skip this.',
    reasons: { long: 'Too long', hard: 'Too hard', known: 'Nothing new', wrong: 'Something is wrong', sound: 'Hard to hear' } as Record<Reason, string>,
    thanks: 'Thank you, we got it!', failed: 'That was not saved. Please press again.', close: 'Close', label: 'Feedback',
  };
}

/** Only a recording or a film can be hard to hear. */
export const reasonsFor = (kind: Kind) => REASONS.filter(reason => reason !== 'sound' || kind === 'reading' || kind === 'video');

/** Sends one answer to our own server. True only when it is really stored. */
export async function sendFeedback(payload: Feedback): Promise<boolean> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}api/market/feedback`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), keepalive: true, signal: AbortSignal.timeout(12_000),
    });
    return response.ok;
  } catch { return false; }
}
