// One note for the whole site when something cannot be read (docs/SERVICE_NOTICE.md). It listens to every read of the page, so a new
// feature is covered without doing anything. The chat explains its own failures with the same words (QABot.astro).
import { codeIn, plainPath, problemHere, reportProblem, sendKept, servicesRun, wordsOf, type Failure, type Kind, type Outcome } from './problem';

// Reads nobody waits for, reads that explain themselves, and this system's own calls.
const QUIET = [/^\/api\/(status|problem|people\/avatar)\b/, /^\/api\/market\/(feedback|track|notifications|notification-receipts)\b/, /^\/maya-sawa\/qa\//];
const SETTLE_MS = 1_500;        // a page that is being left also drops its reads
const CHECK_MS = 10_000;
const SLOW_MS = 180_000;
const GIVE_UP_MS = 900_000;
const SNOOZE_MS = 600_000;

type Options = { language: () => string; reload?: () => void };

export function startServiceNotice({ language, reload = () => location.reload() }: Options): () => void {
  const real = window.fetch;
  const call: typeof fetch = (...args) => real.apply(window, args);
  const told = new Set<string>();       // things that do not work, said once per visit
  let card: HTMLElement | null = null;
  let kind: Kind | null = null;
  let failure: Failure = { path: '/', status: 0 };
  let outcome: Outcome | null = null;
  let sending = false;
  let since = 0;
  let quietUntil = 0;
  let looking = false;
  let leaving = false;
  let checking: ReturnType<typeof setTimeout> | undefined;

  const write = () => {
    if (!card || !kind) return;
    const words = wordsOf(!language().toLowerCase().startsWith('en'));
    card.setAttribute('aria-label', words.label);
    card.dataset.kind = kind;
    const say = document.createElement('p');
    say.setAttribute('role', 'status');
    say.textContent = outcome && kind !== 'back' ? words.outcomes[outcome] : words.kinds[kind];
    const shut = document.createElement('button');
    shut.type = 'button'; shut.className = 'feedback-close'; shut.textContent = '×';
    shut.setAttribute('aria-label', words.close);
    shut.addEventListener('click', () => { quietUntil = Date.now() + SNOOZE_MS; close(); });
    const row = document.createElement('div');
    row.className = 'feedback-buttons busy-row';
    const button = (name: string, text: string, act: () => void) => {
      const made = document.createElement('button');
      made.type = 'button'; made.dataset.notice = name; made.textContent = text; made.disabled = sending;
      made.addEventListener('click', act);
      row.append(made);
    };
    if (sending) row.setAttribute('aria-busy', 'true');
    button('reload', words.reload, reload);
    if (outcome === 'full') {
      const link = document.createElement('a');
      link.href = '/contact/'; link.textContent = words.contact;
      row.append(link);
    } else if (!outcome && kind !== 'back' && kind !== 'offline') button('report', words.report, () => void report());
    card.replaceChildren(say, shut, row);
  };
  const close = () => { clearTimeout(checking); card?.remove(); card = null; kind = null; outcome = null; sending = false; };
  const show = (next: Kind) => {
    if (next !== kind && !(kind === 'updating' && next === 'slow')) outcome = null;
    kind = next;
    if (!card) {
      card = document.createElement('aside');
      card.className = 'feedback-card service-notice';
    }
    // While a dialog is open nothing outside it can be pressed.
    if (!card.isConnected) (document.querySelector('dialog[open]') ?? document.body).append(card);
    write();
  };
  const report = async () => {
    if (!kind || sending) return;
    sending = true; write();
    const result = await reportProblem(problemHere(kind, failure, language()), call);
    sending = false; outcome = result; write();
  };

  /** While something is down: look again until it is back, then say so. */
  const watch = () => {
    clearTimeout(checking);
    checking = setTimeout(async () => {
      if (!card) return;
      const up = document.hidden ? undefined : await servicesRun(call);
      if (!card || sending) { if (card) watch(); return; }
      if (up === true) { show('back'); void sendKept(call); return; }
      const waited = Date.now() - since;
      if (up !== undefined) show(up === null ? 'offline' : waited > SLOW_MS ? 'slow' : 'updating');
      if (waited < GIVE_UP_MS) watch();
    }, CHECK_MS);
  };

  const failed = async (args: Parameters<typeof fetch>, path: string, status: number, code?: string) => {
    if (looking || leaving || document.hidden || Date.now() < quietUntil || (kind && kind !== 'back')) return;
    looking = true;
    try {
      await new Promise(done => setTimeout(done, SETTLE_MS));
      if (leaving || document.hidden) return;
      const up = await servicesRun(call);
      if (leaving) return;
      const found: Failure = { path, status, ...(code ? { code } : {}) };
      if (up !== true) { failure = found; since = Date.now(); show(up === null ? 'offline' : 'updating'); watch(); return; }
      if (status === 0 || told.has(path)) return;        // only this device's connection for a moment, or already said
      // The services run: is it still broken, or did the read fall into the minute of an update?
      const { signal: _ended, ...init } = args[1] ?? {};
      const again = await call(args[0] instanceof Request ? args[0].url : args[0], { ...init, signal: AbortSignal.timeout(20_000) }).then(response => response.status, () => 0);
      if (leaving) return;
      told.add(path);
      failure = found;
      show(again >= 500 || again === 0 ? 'broken' : 'back');
    } finally { looking = false; }
  };

  const read = async (...args: Parameters<typeof fetch>): Promise<Response> => {
    const asked = args[0] instanceof Request ? args[0] : null;
    const address = (() => { try { return new URL(asked?.url ?? String(args[0]), location.href); } catch { return null; } })();
    const method = (args[1]?.method ?? asked?.method ?? 'GET').toUpperCase();
    const mine = address && method === 'GET' && address.origin === location.origin && /^\/(api|maya-sawa|tymg)\//.test(address.pathname)
      && !QUIET.some(quiet => quiet.test(address.pathname));
    try {
      const response = await real.apply(window, args);
      if (mine && response.status >= 500) {
        const text = (response.headers.get('content-type') ?? '').includes('json') ? response.clone().text().catch(() => '') : Promise.resolve('');
        void text.then(body => failed(args, plainPath(address.href), response.status, codeIn(body)));
      }
      return response;
    } catch (error) {
      if (mine && (error as Error)?.name !== 'AbortError') void failed(args, plainPath(address.href), 0);
      throw error;
    }
  };
  window.fetch = read;

  const left = () => { leaving = true; };
  const returned = () => { leaving = false; };
  const swapped = () => { if (card && kind) show(kind); };      // a page change replaces the body
  const online = () => void sendKept(call);
  window.addEventListener('pagehide', left);
  window.addEventListener('pageshow', returned);
  window.addEventListener('online', online);
  window.addEventListener('site:language-change', write);
  document.addEventListener('astro:after-swap', swapped);
  void sendKept(call);

  return () => {
    if (window.fetch === read) window.fetch = real;
    window.removeEventListener('pagehide', left);
    window.removeEventListener('pageshow', returned);
    window.removeEventListener('online', online);
    window.removeEventListener('site:language-change', write);
    document.removeEventListener('astro:after-swap', swapped);
    leaving = true;
    close();
  };
}
