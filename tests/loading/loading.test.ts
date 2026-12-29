import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadInto, startLoading, waitHtml, whileBusy, writeStatus, writeWait } from '../../src/scripts/loading/loading';

const box = () => document.querySelector<HTMLElement>('#box')!;
beforeEach(() => { document.body.innerHTML = '<div id="box">old</div>'; });

describe('saying "wait" in a place', () => {
  it('shows the words with the ring, and any later content ends it', () => {
    writeWait(box(), '載入新聞中…');
    expect(box().textContent).toBe('載入新聞中…');
    expect(box().querySelector('.wait')!.getAttribute('role')).toBe('status');
    box().textContent = 'news';
    expect(box().querySelector('.wait')).toBeNull();
  });

  it('does not nest a live region in one that is there', () => {
    document.body.innerHTML = '<p id="box" role="status"></p>';
    writeWait(box(), 'x');
    expect(box().querySelector('.wait')!.hasAttribute('role')).toBe(false);
  });

  it('a status turns only while it waits', () => {
    writeStatus(box(), '讀取中…', true); expect(box().querySelector('.wait')).not.toBeNull();
    writeStatus(box(), '好了', false); expect(box().innerHTML).toBe('好了');
    writeStatus(box(), '', true); expect(box().innerHTML).toBe('');
  });

  it('escapes the words when code builds HTML', () => expect(waitHtml('<b>', true)).toBe('<span class="wait is-block">&lt;b&gt;</span>'));

  it('a button turns until its work is over, also when that fails', async () => {
    const button = document.createElement('button');
    let fail!: (error: Error) => void;
    const work = whileBusy(button, () => new Promise((_, no) => { fail = no; }));
    expect([button.disabled, button.getAttribute('aria-busy')]).toEqual([true, 'true']);
    fail(new Error('no')); await expect(work).rejects.toThrow('no');
    expect([button.disabled, button.hasAttribute('aria-busy')]).toEqual([false, false]);
  });
});

describe('loading into a place', () => {
  const words = { wait: 'Loading the news…', failed: 'Not available', retry: 'Try again' };

  it('draws the answer, and says so when there is nothing', async () => {
    const draw = (items: string[], target: HTMLElement) => { if (!items.length) return 'No news'; target.append(...items); };
    const first = loadInto(box(), { ...words, read: async () => ['a', 'b'], draw });
    expect(box().querySelector('.wait')!.textContent).toBe('Loading the news…');
    await first; expect(box().innerHTML).toBe('ab');
    await loadInto(box(), { ...words, read: async () => [], draw }); expect(box().innerHTML).toBe('No news');
  });

  it('says when it failed and can be tried again', async () => {
    const read = vi.fn().mockRejectedValueOnce(new Error('502')).mockResolvedValueOnce('news');
    await loadInto(box(), { ...words, read, draw: (text: string, target) => { target.textContent = text; } });
    expect(box().querySelector('[role=alert]')!.textContent).toBe('Not available');
    box().querySelector('button')!.click();
    await vi.waitFor(() => expect(box().textContent).toBe('news'));
  });

  it('a slower earlier answer never replaces a later one', async () => {
    let early!: (text: string) => void;
    const draw = (text: string, target: HTMLElement) => { target.textContent = text; };
    const first = loadInto(box(), { ...words, read: () => new Promise<string>(done => { early = done; }), draw });
    await loadInto(box(), { ...words, read: async () => 'new', draw });
    early('old'); await first;
    expect(box().textContent).toBe('new');
  });
});

describe('what covers everything by itself', () => {
  const original = window.fetch;
  let stop: () => void, answer: ((value: Response) => void)[], language = 'zh';
  const reading = () => document.documentElement.hasAttribute('data-reading');
  const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  beforeEach(() => {
    vi.useFakeTimers(); language = 'zh'; answer = [];
    window.fetch = vi.fn(() => new Promise<Response>(done => { answer.push(done); })) as typeof fetch;
    stop = startLoading({ language: () => language });
  });
  afterEach(() => { stop(); vi.useRealTimers(); window.fetch = original; });
  const done = async (at: number) => { answer[at](new Response('{}')); await wait(0); };

  it('a read that takes a moment shows the line at the top until its answer is there', async () => {
    void window.fetch('/api/new-feature'); await wait(300); expect(reading()).toBe(false);
    await wait(200); expect(reading()).toBe(true);
    await done(0); expect(reading()).toBe(false);
  });

  it('a quick answer shows nothing, and a failure ends it too', async () => {
    void window.fetch('/api/quick'); await wait(100); await done(0); await wait(1_000); expect(reading()).toBe(false);
    window.fetch = original; stop();
    window.fetch = vi.fn(() => new Promise<Response>((_, no) => setTimeout(() => no(new TypeError('lost')), 1_000))) as typeof fetch;
    stop = startLoading({ language: () => language });
    void window.fetch('/api/lost').catch(() => undefined);
    await wait(600); expect(reading()).toBe(true);
    await wait(600); expect(reading()).toBe(false);
  });

  it('prices that are read again and again stay quiet, unless somebody pressed for it', async () => {
    await wait(5_000);
    void window.fetch('/api/prices'); await done(0);
    await wait(5_000); void window.fetch('/api/prices'); await wait(600); expect(reading()).toBe(false); await done(1);
    await wait(5_000); document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    void window.fetch('/api/prices'); await wait(600); expect(reading()).toBe(true); await done(2); expect(reading()).toBe(false);
  });

  it('counting, the chat and other sites show nothing', async () => {
    void window.fetch('/api/market/track'); void window.fetch('/maya-sawa/qa/query'); void window.fetch('https://example.com/api/x');
    await wait(1_000); expect(reading()).toBe(false);
  });

  it('never runs for ever, and does not follow to the next page', async () => {
    void window.fetch('/api/stuck'); await wait(500); expect(reading()).toBe(true);
    await wait(60_000); expect(reading()).toBe(false);
    void window.fetch('/api/left'); await wait(500); expect(reading()).toBe(true);
    document.dispatchEvent(new Event('astro:after-swap')); expect(reading()).toBe(false);
    void window.fetch('/api/next'); await wait(500); expect(reading()).toBe(true);
    await done(1); expect(reading()).toBe(true);          // the page before does not end the wait of this one
    await done(2); expect(reading()).toBe(false);
  });

  it('a wait that takes long says so, in the language of the page, and stops turning after a minute', async () => {
    writeWait(box(), '載入中…');
    const line = box().querySelector('.wait')!;
    await wait(8_000); expect(line.hasAttribute('data-wait-note')).toBe(false);
    await wait(6_000); expect(line.getAttribute('data-wait-note')).toContain('比平常久');
    language = 'en'; window.dispatchEvent(new Event('site:language-change'));
    expect(line.getAttribute('data-wait-note')).toContain('longer than usual');
    await wait(60_000);
    expect(line.getAttribute('data-wait-state')).toBe('late');
    expect(line.getAttribute('data-wait-note')).toContain('reload the page');
    expect(box().textContent).toBe('載入中…');             // the words themselves stay
  });

  it('a large picture that is slow gets a ring in its frame until it is there', async () => {
    const image = document.createElement('img');
    Object.defineProperties(image, { complete: { value: false }, clientWidth: { value: 300 }, clientHeight: { value: 200 } });
    const small = document.createElement('img');
    Object.defineProperties(small, { complete: { value: false }, clientWidth: { value: 24 }, clientHeight: { value: 24 } });
    box().append(image, small); await wait(500);
    expect([image, small].map(one => one.hasAttribute('data-wait-image'))).toEqual([true, false]);
    image.dispatchEvent(new Event('load')); expect(image.hasAttribute('data-wait-image')).toBe(false);
  });

  it('a recording that is still coming shows the line until it plays', async () => {
    const audio = document.createElement('audio');
    box().append(audio);
    audio.dispatchEvent(new Event('play')); await wait(500); expect(reading()).toBe(true);
    audio.dispatchEvent(new Event('playing')); expect(reading()).toBe(false);
  });
});
