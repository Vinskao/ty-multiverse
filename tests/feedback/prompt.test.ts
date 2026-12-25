// The buttons that appear by themselves when something was read, heard or watched to the end (docs/FEEDBACK.md).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COOKIE_CONSENT_STORAGE_KEY, saveCookieConsent } from '../../src/scripts/cookies/consent';
import { READER_ID_KEY } from '../../src/scripts/analytics/readerEvents';
import type { Feedback } from '../../src/scripts/feedback/feedback';
import { startFeedback } from '../../src/scripts/feedback/prompt';

let sent: Feedback[];
let works: boolean;
let stop: () => void;
let seen: Map<Element, (visible: boolean) => void>;
const card = () => document.querySelector<HTMLElement>('.feedback-card');
const buttons = () => [...document.querySelectorAll<HTMLButtonElement>('.feedback-card [data-answer], .feedback-card [data-reason]')];
const press = async (name: string) => { buttons().find(button => button.textContent === name)!.click(); await vi.advanceTimersByTimeAsync(0); };
const switchTo = (code: string) => { now = code; window.dispatchEvent(new CustomEvent('site:language-change', { detail: { code } })); };
let now = 'zh';
const start = (language = 'zh') => { stop = now = language; stop = startFeedback({ language: () => now, send: async payload => { sent.push(payload); return works; } }); };

/** A player of 100 seconds of which `played` were really heard. */
function player(tag: 'audio' | 'video', attribute: string, played = 100, at = played) {
  const media = document.createElement(tag);
  media.dataset.feedback = attribute;
  Object.defineProperties(media, { duration: { value: 100 }, currentTime: { value: at }, played: { value: { length: 1, start: () => 0, end: () => played } } });
  media.getBoundingClientRect = () => ({ top: 10, bottom: 200, left: 0, right: 300, width: 300, height: 190 }) as DOMRect;
  document.body.append(media);
  return media;
}
/** A text whose last element is the mark. `show` puts the text on the screen, its end only when `end` is given. */
const marker = (value: string) => { const text = document.createElement('section'), end = document.createElement('div'); end.dataset.feedbackEnd = value; text.append(end); document.body.append(text); return end; };
const show = (end: HTMLElement) => seen.get(end.parentElement!)!(true);

beforeEach(() => {
  vi.useFakeTimers();
  sent = []; works = true; seen = new Map();
  document.body.innerHTML = '';
  // tests/setup.ts has a storage that forgets everything; this one keeps it.
  const kept = new Map<string, string>();
  vi.spyOn(localStorage, 'getItem').mockImplementation(key => kept.get(key) ?? null);
  vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => { kept.set(key, value); });
  vi.spyOn(localStorage, 'removeItem').mockImplementation(key => { kept.delete(key); });
  sessionStorage.clear();
  vi.stubGlobal('IntersectionObserver', class {
    constructor(private react: (entries: { target: Element; isIntersecting: boolean }[]) => void) {}
    observe(target: Element) { seen.set(target, visible => this.react([{ target, isIntersecting: visible }])); }
    unobserve(target: Element) { seen.delete(target); }
    disconnect() { seen.clear(); }
  });
});
afterEach(() => { stop?.(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('a recording or a film', () => {
  it('asks when it ends, keeps the answer and says thank you', async () => {
    start();
    player('audio', 'reading:2026-12-25').dispatchEvent(new Event('ended'));
    expect(card()!.textContent).toContain('這一集對你有幫助嗎');
    expect(buttons().map(button => button.textContent)).toEqual(['有幫助', '普通', '不太懂']);
    await press('有幫助');
    expect(sent.map(row => [row.channel, row.kind, row.target, row.answer])).toEqual([['site', 'reading', '2026-12-25', undefined], ['site', 'reading', '2026-12-25', 'useful']]);
    expect(sent[0].visitor).toBe(localStorage.getItem(READER_ID_KEY));
    expect(card()!.textContent).toContain('謝謝');
    await vi.advanceTimersByTimeAsync(4000);
    expect(card()).toBeNull();
  });

  it('asks for the reason once, by button, only when it was not useful', async () => {
    start();
    player('audio', 'reading:2026-12-25').dispatchEvent(new Event('ended'));
    await press('不太懂');
    expect(buttons().map(button => button.textContent)).toEqual(['太長', '太難', '都知道了', '內容有誤', '聲音不清楚']);
    await press('太難');
    expect(sent.at(-1)).toMatchObject({ answer: 'unclear', reason: 'hard', visitor: sent[0].visitor });
    expect(buttons()).toEqual([]);
  });

  it('does not ask somebody who only dragged to the end, or whose film played outside the screen', () => {
    start();
    player('audio', 'reading:1', 20, 100).dispatchEvent(new Event('ended'));
    const film = player('video', 'video:founder-message');
    film.getBoundingClientRect = () => ({ top: -900, bottom: -700, left: 0, right: 300, width: 300, height: 200 }) as DOMRect;
    film.dispatchEvent(new Event('ended'));
    expect(card()).toBeNull();
  });

  it('asks somebody who stops in the last tenth, not somebody who pauses in the middle', () => {
    start();
    player('audio', 'reading:1', 50).dispatchEvent(new Event('pause'));
    expect(card()).toBeNull();
    player('audio', 'reading:2', 93).dispatchEvent(new Event('pause'));
    expect(card()).not.toBeNull();
  });

  it('asks after the first round of a film that starts over by itself', () => {
    start();
    const film = player('video', 'video:run-film', 100, .1);
    film.loop = true;
    film.dispatchEvent(new Event('seeked'));
    expect(card()!.textContent).toContain('這支影片');
  });

  it('asks again on the next page when the page change took the card away', () => {
    start();
    player('audio', 'reading:1').dispatchEvent(new Event('ended'));
    document.body.innerHTML = '';
    player('audio', 'reading:1').dispatchEvent(new Event('ended'));
    expect(card()).not.toBeNull();
  });

  it('leaves players without a name alone', () => {
    start();
    const silent = player('video', '');
    delete silent.dataset.feedback;
    silent.dispatchEvent(new Event('ended'));
    expect(card()).toBeNull();
  });

  it('stands inside an open dialog, because nothing outside it can be pressed', () => {
    start();
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    document.body.append(dialog);
    const film = player('video', 'video:product-intro');
    dialog.append(film);
    film.dispatchEvent(new Event('ended'));
    expect(card()!.parentElement).toBe(dialog);
  });
});

describe('a text', () => {
  it('asks when the end is on the screen and enough time went by', async () => {
    const end = marker('stock:2330.7');
    start();
    await vi.advanceTimersByTimeAsync(60_000);           // a minute with something else on the same page does not count
    show(end);
    seen.get(end)!(true);
    expect(card()).toBeNull();                           // scrolled straight to the bottom
    await vi.advanceTimersByTimeAsync(15_000);
    expect(card()!.textContent).toContain('這篇分析');
    expect(sent).toHaveLength(1);
  });

  it('asks at once when the end is reached after a normal read', async () => {
    const end = marker('stock:2330.7');
    start();
    show(end);
    await vi.advanceTimersByTimeAsync(40_000);
    seen.get(end)!(true);
    expect(card()).not.toBeNull();
  });

  it('does not ask when the end left the screen before the time was up', async () => {
    const end = marker('stock:2330.7');
    start();
    show(end);
    seen.get(end)!(true);
    seen.get(end)!(false);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(card()).toBeNull();
  });

  it('finds a text that is drawn later, and asks again when another one takes its place', async () => {
    start();
    const end = marker('stock:2330.7');
    await vi.advanceTimersByTimeAsync(500);
    show(end);
    await vi.advanceTimersByTimeAsync(15_000);
    seen.get(end)!(true);
    await press('有幫助');
    await vi.advanceTimersByTimeAsync(4000);
    end.dataset.feedbackEnd = 'stock:2454.3';
    await vi.advanceTimersByTimeAsync(500);
    show(end);
    seen.get(end)!(true);
    expect(card()).toBeNull();                           // its own time starts now
    await vi.advanceTimersByTimeAsync(15_000);
    expect(card()).not.toBeNull();
    expect(sent.at(-1)!.target).toBe('2454.3');
  });

  it('ignores an empty or unknown name', async () => {
    for (const value of ['', 'stock', 'portfolio:1', 'stock:<b>']) marker(value);
    start();
    expect(seen.size).toBe(0);
  });
});

describe('how often', () => {
  it('asks once for each thing: an answer or a closed card is remembered, an ignored one is not', async () => {
    start();
    const first = player('audio', 'reading:1');
    first.dispatchEvent(new Event('ended'));
    await press('普通');
    await vi.advanceTimersByTimeAsync(20_000);
    first.dispatchEvent(new Event('ended'));
    expect(card()).toBeNull();
    const second = player('audio', 'reading:2');
    second.dispatchEvent(new Event('ended'));
    card()!.querySelector<HTMLButtonElement>('.feedback-close')!.click();
    second.dispatchEvent(new Event('ended'));
    expect(card()).toBeNull();
    stop(); start();                                      // the next page
    second.dispatchEvent(new Event('ended'));
    expect(card()).toBeNull();
  });

  it('shows one card at a time, the newest', () => {
    start();
    player('audio', 'reading:1').dispatchEvent(new Event('ended'));
    player('audio', 'reading:2').dispatchEvent(new Event('ended'));
    expect(document.querySelectorAll('.feedback-card')).toHaveLength(1);
  });

  it('lets the reader press again when the answer was not stored, and does not say thank you', async () => {
    works = false;
    start();
    player('audio', 'reading:1').dispatchEvent(new Event('ended'));
    await press('有幫助');
    expect(card()!.textContent).toContain('沒有存到');
    expect(card()!.textContent).not.toContain('謝謝');
    works = true;
    await press('有幫助');
    expect(card()!.textContent).toContain('謝謝');
  });
});

describe('privacy and language', () => {
  it('with statistics off it records nothing until an answer is given, and then with an id used only once', async () => {
    localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, saveCookieConsent({ analytics: false, advertising: true }));
    start();
    player('audio', 'reading:1').dispatchEvent(new Event('ended'));
    expect(sent).toEqual([]);
    await press('普通');
    await press('太長');
    expect(sent).toHaveLength(2);
    expect(sent[0].visitor).toBe(sent[1].visitor);
    expect(localStorage.getItem(READER_ID_KEY)).toBeNull();
  });

  it('counts an answer for the channel the visit came from', async () => {
    sessionStorage.setItem('tym-visit-channel', 'threads');
    start();
    player('audio', 'reading:1').dispatchEvent(new Event('ended'));
    expect(sent[0].channel).toBe('threads');
  });

  it('speaks the language of the page', () => {
    start('en');
    player('video', 'video:product-intro').dispatchEvent(new Event('ended'));
    expect(card()!.textContent).toContain('Was this video useful?');
    expect(buttons().map(button => button.textContent)).toEqual(['Useful', 'So-so', 'Unclear']);
  });
});

describe('switching the language while the question is open', () => {
  it('writes the question and its answers again, and records nothing twice', async () => {
    start('zh');
    player('audio', 'reading:2026-12-25').dispatchEvent(new Event('ended'));
    const before = sent.length;
    switchTo('en');
    expect(card()!.textContent).not.toMatch(/[\u3400-\u9fff]/);
    await press(buttons()[1].textContent!);
    expect(buttons()[0].dataset.reason).toBeTruthy();
    switchTo('zh');
    expect(buttons().every(button => /[\u3400-\u9fff]/.test(button.textContent!))).toBe(true);
    expect(sent.length).toBe(before + 1);
  });
});
