// The one way this site says "wait" (docs/LOADING.md, style: src/styles/loading.css).
// The words of a wait are content (`.wait`), so writing the result over them also ends the wait: there is nothing to switch off.

/** Reads nobody waits for: counting, notifications, looking whether the services run. The chat shows its own answer line. */
const QUIET = [/^\/api\/(status|problem|people\/avatar)\b/, /^\/api\/market\/(feedback|track|notifications|notification-receipts)\b/, /^\/maya-sawa\/qa\//];
const READS = /^\/(api|maya-sawa|tymb|tymg)\//;
const SHOW_AFTER_MS = 400;      // a quick answer shows nothing
const ASKED_MS = 2_000;         // a read this soon after a press belongs to the press
const SLOW_MS = 10_000;
const LATE_MS = 60_000;
const LOOK_MS = 2_000;
const PICTURE_PX = 96;

const NOTES = {
  slow: { zh: '比平常久，還在讀取。', en: 'This is taking longer than usual.' },
  late: { zh: '還沒有讀到。可以再等一下，或重新整理頁面。', en: 'Nothing has arrived yet. Wait a little longer, or reload the page.' },
};

export function waitLine(text: string, block = false): HTMLElement {
  const line = document.createElement('span');
  line.className = block ? 'wait is-block' : 'wait';
  line.textContent = text;
  return line;
}

/** The same line for code that builds HTML. */
export const waitHtml = (text: string, block = false): string => waitLine(text, block).outerHTML;

/** Says in `box` that something is on its way. Whatever is written there next ends it. */
export function writeWait(box: Element, text: string, block = false): void {
  const line = waitLine(text, block);
  if (!box.closest('[role="status"], [aria-live], button, output')) line.setAttribute('role', 'status');
  box.replaceChildren(line);
}

/** For a status line whose words depend on a state: the ring shows only while `waiting`. */
export function writeStatus(box: Element, text: string, waiting: boolean): void {
  if (waiting && text) writeWait(box, text); else box.textContent = text;
}

/** A pressed button turns, and cannot be pressed again, until the work is over. */
export async function whileBusy<T>(button: HTMLButtonElement | null | undefined, work: () => Promise<T>): Promise<T> {
  if (button) { button.disabled = true; button.setAttribute('aria-busy', 'true'); }
  try { return await work(); } finally { if (button) { button.disabled = false; button.removeAttribute('aria-busy'); } }
}

interface Load<T> {
  wait: string;
  failed: string;
  retry: string;
  read: () => Promise<T>;
  /** Draws the answer into the box. Return words instead when there is nothing to show. */
  draw: (answer: T, box: HTMLElement) => string | void;
}
const latest = new WeakMap<HTMLElement, object>();

/** For a new feature: waiting, the answer, nothing to show, failed with a button to try again. Only the newest load may write. */
export async function loadInto<T>(box: HTMLElement, load: Load<T>): Promise<void> {
  const mine = {};
  latest.set(box, mine);
  writeWait(box, load.wait, true);
  let answer: T;
  try { answer = await load.read(); } catch {
    if (latest.get(box) !== mine) return;
    const say = document.createElement('p');
    say.setAttribute('role', 'alert');
    say.textContent = load.failed;
    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'page-action';
    again.textContent = load.retry;
    again.addEventListener('click', () => void loadInto(box, load));
    box.replaceChildren(say, again);
    return;
  }
  if (latest.get(box) !== mine) return;
  box.replaceChildren();
  const nothing = load.draw(answer, box);
  if (nothing) box.textContent = nothing;
}

/** What covers everything without being asked: the line at the top for every read, a ring in slow pictures, and an end for every wait. */
export function startLoading({ language }: { language: () => string }): () => void {
  const root = document.documentElement;
  const real = window.fetch;
  const english = () => language().toLowerCase().startsWith('en');
  let page = new AbortController();     // ends with the page the reads were for
  let seen = new Set<string>();
  let shown = 0;
  let pressed = -ASKED_MS;
  const now = () => performance.now();
  const draw = () => root.toggleAttribute('data-reading', shown > 0);

  /** One wait. Returns what to call when it is over; after a minute it ends by itself. */
  const begin = (): (() => void) => {
    const { signal } = page;
    let on = false, over = false;
    const end = () => {
      if (over) return;
      over = true;
      clearTimeout(start); clearTimeout(stop);
      if (on && !signal.aborted) { shown -= 1; draw(); }
    };
    const start = setTimeout(() => { if (signal.aborted) return; on = true; shown += 1; draw(); }, SHOW_AFTER_MS);
    const stop = setTimeout(end, LATE_MS);
    return end;
  };

  const read = async (...args: Parameters<typeof fetch>): Promise<Response> => {
    const address = (() => { try { return new URL(args[0] instanceof Request ? args[0].url : String(args[0]), location.href); } catch { return null; } })();
    const path = address?.origin === location.origin ? address.pathname : '';
    const asked = now() - pressed < ASKED_MS;
    const first = !seen.has(path);
    seen.add(path);
    // Prices that are read again every few seconds stay quiet; the first read, and what somebody pressed for, does not.
    if (!READS.test(path) || QUIET.some(quiet => quiet.test(path)) || !(first || asked)) return real.apply(window, args);
    const end = begin();
    try { return await real.apply(window, args); } finally { end(); }
  };
  window.fetch = read;

  const press = () => { pressed = now(); };

  const playing = new Map<EventTarget, () => void>();
  const buffering = (event: Event) => {
    const media = event.target;
    // A silent film without controls is decoration.
    if (!(media instanceof HTMLMediaElement) || playing.has(media) || (media.muted && !media.controls) || media.readyState >= 3) return;
    playing.set(media, begin());
  };
  const plays = (event: Event) => { if (event.target) { playing.get(event.target)?.(); playing.delete(event.target); } };

  const pictures = (from: ParentNode) => {
    const found = [...from.querySelectorAll('img')];
    if (from instanceof HTMLImageElement) found.push(from);
    const open = found.filter(image => !image.complete);
    if (open.length) setTimeout(() => {
      for (const image of open) if (image.isConnected && !image.complete && Math.min(image.clientWidth, image.clientHeight) >= PICTURE_PX) image.setAttribute('data-wait-image', '');
    }, SHOW_AFTER_MS);
  };
  const arrived = (event: Event) => { if (event.target instanceof HTMLImageElement) event.target.removeAttribute('data-wait-image'); };
  const added = new MutationObserver(changes => {
    for (const change of changes) for (const node of change.addedNodes) if (node instanceof Element) pictures(node);
  });

  const since = new WeakMap<Element, number>();
  const look = () => {
    if (document.hidden) return;
    for (const line of document.querySelectorAll('.wait')) {
      if (line.checkVisibility && !line.checkVisibility()) { since.delete(line); continue; }
      const began = since.get(line);
      if (began === undefined) { since.set(line, now()); continue; }
      const state = now() - began > LATE_MS ? 'late' : now() - began > SLOW_MS ? 'slow' : null;
      if (!state) continue;
      const note = NOTES[state][english() ? 'en' : 'zh'];
      if (line.getAttribute('data-wait-note') === note) continue;
      line.setAttribute('data-wait-note', note);
      line.setAttribute('data-wait-state', state);
    }
  };
  const looking = setInterval(look, LOOK_MS);

  const swapped = () => {               // a page change replaces the body and the attributes of <html>
    page.abort(); page = new AbortController();
    seen = new Set(); shown = 0; playing.clear(); draw(); pictures(document);
  };
  const listen: [EventTarget, string, (event: Event) => void][] = [
    [document, 'pointerdown', press], [document, 'keydown', press], [document, 'change', press], [document, 'submit', press],
    [document, 'play', buffering], [document, 'waiting', buffering],
    ...['playing', 'canplay', 'pause', 'ended', 'error', 'emptied'].map((name): [EventTarget, string, (event: Event) => void] => [document, name, plays]),
    [document, 'load', arrived], [document, 'error', arrived],
    [document, 'astro:after-swap', swapped], [window, 'site:language-change', look],
  ];
  for (const [target, name, act] of listen) target.addEventListener(name, act, true);
  pictures(document);
  added.observe(document, { childList: true, subtree: true });

  return () => {
    if (window.fetch === read) window.fetch = real;
    for (const [target, name, act] of listen) target.removeEventListener(name, act, true);
    page.abort(); shown = 0; draw();
    added.disconnect(); clearInterval(looking);
  };
}
