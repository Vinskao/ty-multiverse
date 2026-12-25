// What the site says when something cannot be read, and the report behind 「回報問題」 (docs/SERVICE_NOTICE.md).
// One place for every page and the chat: the kinds, the sentences and the fields a report may carry.
import { DetailedApiError, getErrorMessage } from '../../services/core/apiError';
import { buildRevision } from '../buildRevision';

/** offline: this device has no connection. updating: our services are restarting. slow: that takes longer than usual.
 *  broken: the services run, this one thing does not. back: it works again. */
export const KINDS = ['offline', 'updating', 'slow', 'broken', 'back'] as const;
export type Kind = typeof KINDS[number];
export type Failure = { path: string; status: number; code?: string };
export type Problem = Failure & { kind: Kind; page: string; language: 'zh' | 'en'; width: number; version: string; at: number };
/** sent: mailed. known: somebody reported the same thing a moment ago. full: today's limit. kept: not sent, stays on this device. */
export type Outcome = 'sent' | 'known' | 'full' | 'kept';

const CODE = /errorId=([0-9a-f]{8})/;
const PATH = /^\/[\w\-.~%/:@]{0,199}$/;
/** The number the gateway prints next to its own log entry, so the owner finds the cause at once. */
export const codeIn = (text: string): string | undefined => CODE.exec(text)?.[1];
/** An address without its query and without a reader's id: a report never says who. */
export const plainPath = (address: string): string => {
  const path = (() => { try { return new URL(address, 'https://tymultiverse.cc').pathname; } catch { return '/'; } })();
  return path.replace(/user_\w+/g, ':id').replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, ':id').slice(0, 200);
};

/** Server-side check of a posted report: only these fields, only these shapes. */
export function problemPayload(body: unknown): Problem | null {
  if (!body || typeof body !== 'object') return null;
  const { kind, page, path, status, code, language, width, version, at } = body as Record<string, unknown>;
  const whole = (value: unknown, most: number): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= most;
  if (!(KINDS as readonly unknown[]).includes(kind) || kind === 'back' || (language !== 'zh' && language !== 'en')) return null;
  if (typeof page !== 'string' || !PATH.test(page) || typeof path !== 'string' || !PATH.test(path)) return null;
  if (!whole(status, 599) || !whole(width, 10_000) || !whole(at, 8.64e15)) return null;
  if (typeof version !== 'string' || !/^[0-9a-z.]{0,12}$/.test(version)) return null;
  if (code !== undefined && (typeof code !== 'string' || !/^[0-9a-f]{8}$/.test(code))) return null;
  return { kind: kind as Kind, page: plainPath(page), path: plainPath(path), status, language, width, version, at, ...(code ? { code } : {}) };
}

export function wordsOf(zh: boolean) {
  const t = (chinese: string, english: string) => (zh ? chinese : english);
  return {
    label: t('服務狀態', 'Service status'),
    kinds: {
      offline: t('連不到網站，可能是你的網路斷了。連上後這裡會告訴你。', 'The site cannot be reached; your connection may be down. This note changes once it is back.'),
      updating: t('服務正在更新，通常一兩分鐘就好。恢復後這裡會告訴你。', 'The service is being updated, usually for a minute or two. This note changes once it is back.'),
      slow: t('服務比平常久還沒恢復。按「回報問題」就會通知管理員。', 'The service is taking longer than usual. Press "Report a problem" to tell the administrator.'),
      broken: t('有一部分資料暫時讀不到，其他功能可以照常使用。', 'Some data cannot be read right now. Everything else works as usual.'),
      back: t('服務恢復了，重新載入就能看到剛才沒讀到的資料。', 'The service is back. Reload to see what was missing.'),
    } as Record<Kind, string>,
    outcomes: {
      sent: t('已寄給管理員，謝謝你告訴我們。', 'Sent to the administrator. Thank you for telling us.'),
      known: t('剛剛已經有人回報同一個問題，管理員會看到。', 'Somebody reported the same problem a moment ago; the administrator will see it.'),
      full: t('今天的回報已經滿了，請改用聯絡頁。', "Today's reports are full. Please use the contact page."),
      kept: t('現在寄不出去，先記在這台裝置，連得上時會自動寄出。', 'It cannot be sent now. It is kept on this device and goes out by itself once there is a connection.'),
    } as Record<Outcome, string>,
    chat: {
      history: t('之前的對話暫時讀不到，新的問題還是可以問。', 'Earlier messages cannot be read right now. You can still ask something new.'),
      answer: t('這次沒有拿到答案，請再試一次。', 'No answer came back this time. Please try again.'),
      waiting: t('服務正在更新，通常一兩分鐘就好，請稍後再試。', 'The service is being updated, usually for a minute or two. Please try again shortly.'),
      offline: t('連不到網站，請檢查網路後再試。', 'The site cannot be reached. Please check your connection and try again.'),
    },
    reload: t('重新載入', 'Reload'), report: t('回報問題', 'Report a problem'), contact: t('聯絡頁', 'Contact page'),
    retry: t('重試', 'Try again'), close: t('關閉', 'Close'),
  };
}

/** Asks our own server how the services are: true, false, or null when even that cannot be reached. */
export async function servicesRun(get: typeof fetch = fetch): Promise<boolean | null> {
  try {
    const response = await get('/api/status', { cache: 'no-store', signal: AbortSignal.timeout(8_000) });
    if (!response.ok) return false;          // the site itself is restarting
    return (await response.json()).ok === true;
  } catch { return null; }
}

const OUTBOX = 'tym-problem-v1';
const DAY = 86_400_000;

async function post(problem: Problem, get: typeof fetch): Promise<Outcome | null> {
  try {
    const response = await get('/api/problem', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(problem), signal: AbortSignal.timeout(25_000) });
    if (response.status === 429) return 'full';
    if (!response.ok) return null;
    return (await response.json()).outcome === 'known' ? 'known' : 'sent';
  } catch { return null; }
}

/** Sends one report. One that cannot go out is kept on this device (the newest only) and sent by `sendKept`. */
export async function reportProblem(problem: Problem, get: typeof fetch = fetch): Promise<Outcome> {
  const outcome = await post(problem, get);
  if (outcome) return outcome;
  try { localStorage.setItem(OUTBOX, JSON.stringify(problem)); } catch { /* private window: nothing can be kept */ }
  return 'kept';
}

export async function sendKept(get: typeof fetch = fetch, now = Date.now()): Promise<void> {
  try {
    const kept = problemPayload(JSON.parse(localStorage.getItem(OUTBOX) ?? 'null'));
    if (!kept || now - kept.at > DAY) { localStorage.removeItem(OUTBOX); return; }
    if (await post(kept, get)) localStorage.removeItem(OUTBOX);
  } catch { try { localStorage.removeItem(OUTBOX); } catch { /* no storage */ } }
}

/** Everything a report says, read from the page itself. */
export function problemHere(kind: Kind, failure: Failure, language: string, now = Date.now()): Problem {
  const version = buildRevision(import.meta.env.PUBLIC_BUILD_REVISION) ?? '';
  return { kind, page: plainPath(location.pathname), path: plainPath(failure.path), status: failure.status, ...(failure.code ? { code: failure.code } : {}),
    language: language.toLowerCase().startsWith('en') ? 'en' : 'zh', width: Math.round(window.innerWidth), version: /^[0-9a-z.]{0,12}$/.test(version) ? version : '', at: now };
}

/** Why the chat could not read something. Without a kind it is an answer of the server meant for the reader (a limit, a sign-in). */
export async function chatFailure(error: unknown, what: 'history' | 'answer', path: string, zh: boolean, get: typeof fetch = fetch): Promise<{ text: string; kind?: Kind; failure: Failure }> {
  const words = wordsOf(zh).chat;
  const known = error instanceof DetailedApiError;
  const lost = error instanceof TypeError || (error as Error)?.name === 'TimeoutError';
  const failure: Failure = { path, status: known ? error.status ?? 0 : 0, ...(known && codeIn(JSON.stringify(error.raw ?? '')) ? { code: codeIn(JSON.stringify(error.raw)) } : {}) };
  if (!lost && !(known && failure.status >= 500)) return { text: getErrorMessage(error, words[what]), failure };
  const up = await servicesRun(get);
  if (up === null) return { text: words.offline, kind: 'offline', failure };
  return up ? { text: words[what], kind: 'broken', failure } : { text: words.waiting, kind: 'updating', failure };
}
