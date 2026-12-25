// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bindAboutLanguage, clearAboutPrefetch, replaceAboutContent } from '../../src/scripts/aboutLanguage';
import { initForeignFlowStrip } from '../../src/scripts/home/foreignFlowStrip';
import { initTrendTurn } from '../../src/scripts/market/trendTurn';

// 2026-12-25: the switch wrote ?lang=zh first, About then compared that address with the new language, found them equal and
// never replaced its text. The older tests used a stand-in for the switch, so these run the real public/scripts/lang.js.
type Api = { get(): string; set(code: 'zh' | 'en'): void; onChange(callback: (event: { code: string }) => void): () => void };
const api = () => (window as unknown as { AppLang: Api }).AppLang;
const page = (language: 'zh' | 'en') => `<main class="about-mono" data-language="${language}"><p data-about-language-status hidden></p><h1>${language === 'zh' ? '關於' : 'About'}</h1></main>`;
const heading = () => document.querySelector('h1')?.textContent;
const settle = () => new Promise((done) => setTimeout(done, 0));

let stop: (() => void) | undefined;
beforeEach(() => {
  delete (window as unknown as { AppLang?: Api }).AppLang;
  const store = new Map([['site_language', 'en']]);
  Object.defineProperty(window, 'localStorage', { configurable: true, value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) } });
  vi.stubGlobal('localStorage', window.localStorage);
  // tests/setup.ts replaces location with an inert object, so give it one that follows history.replaceState.
  const place = { href: '', pathname: '', search: '', hash: '', origin: 'http://localhost:4321' };
  Object.defineProperty(window, 'location', { configurable: true, writable: true, value: place });
  window.history.replaceState = ((_: unknown, __: string, url: string) => {
    const next = new URL(url, 'http://localhost:4321');
    Object.assign(place, { href: next.href, pathname: next.pathname, search: next.search, hash: next.hash });
  }) as History['replaceState'];
  window.history.replaceState(null, '', '/about/?lang=en');
  document.documentElement.lang = 'en';
  window.eval(readFileSync('public/scripts/lang.js', 'utf8'));
  clearAboutPrefetch();
});
afterEach(() => { stop?.(); stop = undefined; document.dispatchEvent(new Event('astro:before-swap')); vi.unstubAllGlobals(); });

describe('the real language switch', () => {
  it('changes <html lang>, which screen readers and several panels follow', () => {
    api().set('zh');
    expect(document.documentElement.lang).toBe('zh-Hant');
    api().set('en');
    expect(document.documentElement.lang).toBe('en');
  });

  it('replaces the About text both ways, although the address already names the new language', async () => {
    document.body.innerHTML = page('en');
    vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok: true, text: async () => page(url.includes('lang=zh') ? 'zh' : 'en') })));
    stop = bindAboutLanguage(api());
    api().set('zh');
    await vi.waitFor(() => expect(heading()).toBe('關於'));
    api().set('en');
    await vi.waitFor(() => expect(heading()).toBe('About'));
  });

  it('keeps the page and the button in agreement when the reader changes their mind before the text arrives', async () => {
    document.body.innerHTML = page('en');
    let answer!: (value: unknown) => void;
    vi.stubGlobal('fetch', vi.fn(() => new Promise((done) => { answer = done; })));
    stop = bindAboutLanguage(api());
    api().set('zh');
    api().set('en');
    answer({ ok: true, text: async () => page('zh') });
    await settle(); await settle();
    expect(heading()).toBe('About');
    expect(api().get()).toBe('en');
  });

  it('asks for the text once when the page starts up twice, and shows it as soon as it arrives', async () => {
    document.body.innerHTML = page('en');
    const fetcher = vi.fn(async () => ({ ok: true, text: async () => page('zh') }));
    vi.stubGlobal('fetch', fetcher);
    await Promise.all([replaceAboutContent('zh'), replaceAboutContent('zh')]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(heading()).toBe('關於');
  });

  it('puts the button and the address back when the text cannot be loaded', async () => {
    document.body.innerHTML = page('en');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    stop = bindAboutLanguage(api());
    api().set('zh');
    await vi.waitFor(() => expect(api().get()).toBe('en'));
    expect(window.location.search).toBe('?lang=en');
    expect(heading()).toBe('About');
  });

  it('rewrites the foreign-flow strip on the home page without asking the server again', async () => {
    document.body.innerHTML = '<div id="foreign-flow-strip" hidden><span class="foreign-flow-badge"></span><span class="foreign-flow-text"></span></div>';
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ latest: { date: '2026-12-24', foreignYi: 300, trustYi: -20, level: 'big-buy', streak: 2, ratio: 1.1, trustRatio: 0.3, priorDays: 20 } }) });
    vi.stubGlobal('fetch', fetchMock);
    await initForeignFlowStrip('/x', 'en');
    const text = () => document.querySelector('.foreign-flow-text')!.textContent!;
    expect(text()).not.toMatch(/外資/);
    api().set('zh');
    expect(text()).toMatch(/外資/);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('rewrites the trend card without asking the server again', async () => {
    document.body.innerHTML = '<div id="trend-turn"></div>';
    const fixture = {
      state: 'bear', counts: { bear: 4, bull: 1 }, verdictCount: 4, missing: [], markets: [],
      levels: { date: '2026-12-24', close: 38040, averages: { '240': { label: '年線', level: 39000, distancePct: -2.5, above: false } }, high60: { date: '2026-10-30', level: 49822 }, low60: { date: '2026-12-11', level: 36814 } },
      signals: [{ key: 'annual', name: '年線', side: 'bear', detail: '收盤 38,040', detailEn: 'Close 38,040', bearRule: '收盤跌破年線', bullRule: '收盤站回年線之上' }],
    };
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => fixture });
    vi.stubGlobal('fetch', fetchMock);
    await initTrendTurn('/x', 'en');
    const text = () => document.getElementById('trend-turn')!.textContent!;
    expect(text()).toMatch(/See the evidence/);
    api().set('zh');
    expect(text()).toMatch(/看判斷依據/);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
