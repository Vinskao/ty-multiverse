// The buttons that appear by themselves when something was read, heard or watched to the end (docs/FEEDBACK.md).
//   a player:  data-feedback="reading:2026-12-25"            asks when it ends
//   a text:    <div data-feedback-end="stock:2330.7"></div>  as its last element, asks when it is reached
// Nothing else is needed, also for things drawn later: one listener and one observer serve the whole site.
import { readerId } from '../analytics/readerEvents';
import { ANSWERS, reasonsFor, sendFeedback, thingOf, visitChannel, wordsOf, type Answer, type Feedback, type Reason, type Thing } from './feedback';

const MEMORY_KEY = 'tym-feedback-v1';
const KEPT = 300;
const READING_SECONDS = 15;     // somebody who scrolls straight to the bottom has not read it
const THANKS_MS = 2_500;
const REASONS_MS = 20_000;

const nameOf = (thing: Thing) => `${thing.kind}:${thing.target}`;
function done(): string[] {
  try { const kept = JSON.parse(localStorage.getItem(MEMORY_KEY) ?? '[]'); return Array.isArray(kept) ? kept : []; } catch { return []; }
}
function remember(thing: Thing): void {
  try { localStorage.setItem(MEMORY_KEY, JSON.stringify([...done().filter(name => name !== nameOf(thing)), nameOf(thing)].slice(-KEPT))); } catch { /* asked again next time */ }
}
/** Seconds that were really played; dragging the handle to the end is not listening. */
function heard(media: HTMLMediaElement): number {
  let total = 0;
  for (let index = 0; index < media.played.length; index += 1) total += media.played.end(index) - media.played.start(index);
  return total;
}
function onScreen(element: Element): boolean {
  const box = element.getBoundingClientRect();
  return box.height > 0 && box.bottom > 0 && box.top < window.innerHeight;
}

type Options = { language: () => string; send?: (payload: Feedback) => Promise<boolean> };

/** Starts watching the page; returns the function that ends it. */
export function startFeedback({ language, send = sendFeedback }: Options): () => void {
  const asked = new Set<string>();       // recorded as shown on this page already
  const channel = visitChannel(location.href, document.referrer, sessionStorage);
  let card: HTMLElement | null = null;
  let closing: ReturnType<typeof setTimeout> | undefined;

  let relabel: (() => void) | undefined; // writes the open card again in the reader's language
  const close = () => { clearTimeout(closing); card?.remove(); card = null; relabel = undefined; };
  const closeIn = (ms: number) => { clearTimeout(closing); closing = setTimeout(close, ms); };

  const ask = (thing: Thing, near: Element) => {
    const name = nameOf(thing);
    if ((card?.isConnected && card.dataset.thing === name) || done().includes(name)) return;
    close();
    let words = wordsOf(!language().toLowerCase().startsWith('en'));
    let stage: 'ask' | 'why' | 'thanks' | 'failed' = 'ask';
    const reader = readerId(localStorage);
    // With statistics off an answer still counts, under an id made for this one card.
    const visitor = reader ?? crypto.randomUUID();
    const box = document.createElement('aside');
    box.className = 'feedback-card';
    box.dataset.thing = name;
    const say = document.createElement('p');
    say.setAttribute('role', 'status');
    const row = document.createElement('div');
    row.className = 'feedback-buttons busy-row';
    const shut = document.createElement('button');
    shut.type = 'button';
    shut.className = 'feedback-close';
    shut.textContent = '×';
    shut.addEventListener('click', () => { remember(thing); close(); });
    box.append(say, shut, row);
    const write = () => {
      words = wordsOf(!language().toLowerCase().startsWith('en'));
      box.setAttribute('aria-label', words.label);
      shut.setAttribute('aria-label', words.close);
      say.textContent = stage === 'ask' ? words.ask(thing.kind) : words[stage];
      row.querySelectorAll('button').forEach(button => {
        button.textContent = button.dataset.answer ? words.answers[button.dataset.answer as Answer] : words.reasons[button.dataset.reason as Reason];
      });
    };

    const press = async (answer: Answer, reason?: Reason) => {
      clearTimeout(closing);
      row.setAttribute('aria-busy', 'true');
      row.querySelectorAll('button').forEach(button => { button.disabled = true; });
      const stored = await send({ visitor, channel, ...thing, answer, ...(reason ? { reason } : {}) });
      row.removeAttribute('aria-busy');
      if (!stored) {
        stage = 'failed'; write();
        row.querySelectorAll('button').forEach(button => { button.disabled = false; });
        return;
      }
      remember(thing);
      if (answer !== 'useful' && !reason) {
        stage = 'why';
        row.replaceChildren(...reasonsFor(thing.kind).map(one => choice('reason', one, () => press(answer, one))));
        write();
        closeIn(REASONS_MS);
        return;
      }
      stage = 'thanks'; write();
      row.remove();
      closeIn(THANKS_MS);
    };
    const choice = (kind: 'answer' | 'reason', value: string, act: () => void) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset[kind] = value;
      button.addEventListener('click', act);
      return button;
    };
    row.append(...ANSWERS.map(answer => choice('answer', answer, () => void press(answer))));
    write();
    // While a dialog is open nothing outside it can be pressed.
    (near.closest('dialog[open]') ?? document.body).append(box);
    // On a first visit the cookie notice stands at the bottom too: the question goes above it.
    const notice = document.querySelector<HTMLElement>('[data-cookie-banner]:not([hidden])');
    if (notice) box.style.setProperty('--feedback-lift', `${notice.getBoundingClientRect().height + 12}px`);
    card = box;
    relabel = write;
    if (reader && !asked.has(name)) { asked.add(name); void send({ visitor: reader, channel, ...thing }); }
  };

  // ---- recordings and films ----
  const played = (event: Event) => {
    const media = event.target as HTMLMediaElement;
    const thing = thingOf(media.dataset?.feedback);
    if (!thing || !(media.duration > 0) || !Number.isFinite(media.duration)) return;
    if (event.type === 'pause' && media.currentTime < media.duration * .9) return;
    if (event.type === 'seeked' && !(media.loop && media.currentTime < 1 && heard(media) > media.duration * .9)) return;
    if (heard(media) < media.duration * .5 || (media.tagName === 'VIDEO' && !onScreen(media))) return;
    ask(thing, media);
  };
  // These events do not bubble, but they can be caught on the way down. A film in a loop never ends: it jumps back to its start.
  const EVENTS = ['ended', 'pause', 'seeked'];
  for (const event of EVENTS) document.addEventListener(event, played, true);

  const switched = () => relabel?.();
  window.addEventListener('site:language-change', switched);

  // ---- texts ----
  /** `since`: when any part of the text (the element around the mark) was first on the screen. */
  type Text = { value: string; since: number | null; visible: boolean; timer?: ReturnType<typeof setTimeout> };
  const texts = new Map<HTMLElement, Text>();
  const reached = (element: HTMLElement, text: Text) => {
    const thing = thingOf(text.value);
    if (!thing) return;
    clearTimeout(text.timer);
    text.since ??= Date.now();
    const wait = Number(element.dataset.feedbackAfter ?? READING_SECONDS) * 1000 - (Date.now() - text.since);
    if (wait <= 0) ask(thing, element);
    else text.timer = setTimeout(() => { if (text.visible && texts.get(element) === text) ask(thing, element); }, wait);
  };
  const ends = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) for (const [element, text] of texts) if (element.parentElement === target) text.since ??= Date.now();
      const text = texts.get(target as HTMLElement);
      if (!text) continue;
      text.visible = isIntersecting;
      if (isIntersecting) reached(target as HTMLElement, text);
    }
  });
  const around = new Map<HTMLElement, Element>();
  const forget = (element: HTMLElement) => {
    clearTimeout(texts.get(element)?.timer);
    texts.delete(element);
    ends.unobserve(element);
    const box = around.get(element);
    around.delete(element);
    if (box && ![...around.values()].includes(box)) ends.unobserve(box);
  };
  const scan = () => {
    for (const element of [...texts.keys()]) if (!element.isConnected || element.dataset.feedbackEnd !== texts.get(element)!.value) forget(element);
    for (const element of document.querySelectorAll<HTMLElement>('[data-feedback-end]')) {
      const value = element.dataset.feedbackEnd ?? '';
      if (texts.has(element) || !thingOf(value)) continue;
      texts.set(element, { value, since: null, visible: false });
      if (element.parentElement) { around.set(element, element.parentElement); ends.observe(element.parentElement); }
      ends.observe(element);
    }
  };
  let scanning: ReturnType<typeof setTimeout> | undefined;
  const drawn = new MutationObserver(() => { scanning ??= setTimeout(() => { scanning = undefined; scan(); }, 300); });
  drawn.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-feedback-end'] });
  scan();

  return () => {
    for (const event of EVENTS) document.removeEventListener(event, played, true);
    window.removeEventListener('site:language-change', switched);
    drawn.disconnect();
    clearTimeout(scanning);
    [...texts.keys()].forEach(forget);
    ends.disconnect();
    close();
  };
}
