// The page that the social channels link to, and the panel in the Palais (docs/FEEDBACK.md).
import '../format/today';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { whereIs, type Feedback } from '../../src/scripts/feedback/feedback';
import { startLanding } from '../../src/scripts/feedback/landing';
import { renderFeedback, testResult, type FeedbackView } from '../../src/scripts/palais/feedbackBoard';

describe('back to the thing itself', () => {
  it.each([['reading', '2026-12-25', '/tools/reading/2026-12-25'], ['stock', '2330.7', '/stocks/?stock=2330'], ['stock', 'AVGO-US.4', '/stocks/?stock=AVGO-US'], ['research', '2330.2', '/stocks/?stock=2330&tab=research'],
    ['peer', 'memory.2026-12-23', '/tools/peers/memory'], ['card', 'volume-week.2026-12-25', '/tools/cards/volume-week/2026-12-25'], ['tool', 'fear', '/tools/fear'], ['article', 'oke-upgrade', '/work/oke-upgrade'],
    ['macro', 'US.36', '/macro/'], ['report', '6b28', '/reports/'], ['video', 'founder-message', '/about/'], ['video', 'run-film', '/vitality'], ['video', 'product-intro', '/tools/intro'], ['post', '12', '/']] as const)(
    '%s %s', (kind, target, address) => expect(whereIs({ kind, target })).toBe(address));
});

describe('the page behind a link in a post', () => {
  let sent: Feedback[];
  let works: boolean;
  const start = (query = '') => {
    document.body.innerHTML = `<section data-feedback-page data-channel="threads" data-thing="stock:2330.7"><p role="status"></p><div class="feedback-buttons">${['useful', 'okay', 'unclear'].map(answer => `<button data-answer="${answer}">${answer}</button>`).join('')}</div></section>`;
    return startLanding(document, `https://tymultiverse.cc/feedback/threads/stock-2330.7${query}`, true, async payload => { sent.push(payload); return works; });
  };
  const text = () => document.querySelector('[role=status]')!.textContent;
  beforeEach(() => { sent = []; works = true; });
  afterEach(() => { document.body.innerHTML = ''; vi.restoreAllMocks(); });

  it('stores what is pressed, under the channel of the link', async () => {
    await start();
    expect(sent.map(row => row.answer)).toEqual([undefined]);
    document.querySelector<HTMLButtonElement>('[data-answer=okay]')!.click();
    await vi.waitFor(() => expect(text()).toContain('哪裡不夠好'));
    expect(sent.at(-1)).toMatchObject({ channel: 'threads', kind: 'stock', target: '2330.7', answer: 'okay' });
    document.querySelector<HTMLButtonElement>('[data-reason=hard]')!.click();
    await vi.waitFor(() => expect(text()).toContain('謝謝'));
    expect(sent.at(-1)).toMatchObject({ answer: 'okay', reason: 'hard' });
  });

  it('one press in a mail is enough: the answer in the address is stored right away', async () => {
    await start('?a=useful');
    expect(sent).toHaveLength(1);
    expect(sent[0].answer).toBe('useful');
    expect(text()).toContain('謝謝');
  });

  it('ignores a made-up answer, and says so when nothing was stored', async () => {
    await start('?a=great');
    expect(sent.map(row => row.answer)).toEqual([undefined]);
    works = false;
    document.querySelector<HTMLButtonElement>('[data-answer=useful]')!.click();
    await vi.waitFor(() => expect(text()).toContain('沒有存到'));
  });

  it('is not for search engines, and an unknown thing is a 404', () => {
    const page = readFileSync('src/pages/feedback/[channel]/[item].astro', 'utf8');
    expect(page).toContain('indexable={false}');
    expect(page).toContain('status: 404');
  });
});

describe('the Palais panel', () => {
  const channel = (name: string, shown = 0, answered = 0, likes = 0, lastAt: string | null = null) => ({ channel: name, shown, answered, likes, lastAt });
  const view: FeedbackView = { days: 30, lastTest: null, totals: { shown: 12, answered: 4, today: 2, lastAt: '2026-12-25T02:00:00+00:00' },
    channels: [channel('site', 10, 4, 0, '2026-12-25T02:00:00+00:00'), channel('line', 2), channel('threads', 0, 0, 7, '2026-12-25T01:00:00+00:00'), channel('email')],
    groups: [{ channel: 'site', kind: 'reading', shown: 10, answered: 4, useful: 2, okay: 1, unclear: 1, likes: 0, lastAt: '2026-12-25T02:00:00+00:00' }],
    latest: [{ channel: 'site', kind: 'reading', target: '2026-12-25', answer: 'unclear', reason: 'hard', votes: 1, at: '2026-12-25T02:00:00+00:00' }] };
  const draw = (data: FeedbackView, lang: 'zh' | 'en' = 'zh') => { const box = document.createElement('div'); renderFeedback(box, data, lang); return box; };

  it('says for every channel whether data arrives', () => {
    const rows = [...draw(view).querySelectorAll('tbody tr')].map(row => [...row.children].map(cell => cell.textContent));
    expect(rows.map(row => [row[0], row[1]])).toEqual([['網站', '收得到'], ['LINE', '沒人按'], ['Threads', '收得到'], ['電子報', '沒資料']]);
    expect(rows[0].slice(2)).toEqual(['10', '4', '0', '12/25 10:00']);
  });

  it('tells a channel that works but has nothing yet from one that cannot be read', () => {
    const read = (ok: boolean, why: string | null = null) => ({ ok, posts: ok ? 12 : 0, at: '2026-12-25T02:00:00+00:00', why });
    const rows = [...draw({ ...view, channels: [{ ...channel('threads'), read: read(true) }, { ...channel('facebook'), read: read(false, 'permission') }, { ...channel('facebook', 3, 1), read: read(false, 'permission') }] }).querySelectorAll('tbody tr')];
    expect(rows.map(row => row.children[1].textContent)).toEqual(['已連上', '讀不到讚', '收得到']);
    expect(rows[1].children[1].getAttribute('title')).toContain('權限');
    const title = (why: string) => draw({ ...view, channels: [{ ...channel('threads'), read: read(false, why) }] }).querySelector('tbody td[title]')?.getAttribute('title');
    expect(title('token')).toBe('登入過期或還沒設定');
    expect(title('failed')).toBe('這一輪一篇都沒讀到，6 小時後再試');
  });

  it('shows the newest answers in words, with a way to the thing', () => {
    const item = draw(view).querySelector('.feedback-latest li')!;
    expect(item.textContent).toMatch(/不太懂.*太難/);
    expect(item.textContent).toContain('每日精讀');
    expect(item.querySelector('a')!.getAttribute('href')).toBe('/tools/reading/2026-12-25');
  });

  it('starts empty without looking broken, and in English', () => {
    const empty = draw({ ...view, totals: { shown: 0, answered: 0, today: 0, lastAt: null }, groups: [], latest: [], channels: [channel('site')] });
    expect(empty.textContent).toContain('還沒有人回答');
    expect(draw(view, 'en').textContent).toMatch(/Website.*Arriving/s);
    expect(draw(view, 'en').textContent).not.toMatch(/[一-鿿]/);
  });

  it('reports a test as stored only when the database gives its time back', () => {
    expect(testResult('2026-12-25T02:05:00+00:00', 'zh')).toContain('12/25 10:05');
    expect(testResult(null, 'zh')).toContain('收不到');
    expect(testResult(undefined, 'en')).toContain('Not stored');
  });

  it('is in the Palais, for the owner only, with a test of the whole way into the database', () => {
    expect(readFileSync('src/pages/palais.astro', 'utf8')).toContain('<FeedbackPanel />');
    const panel = readFileSync('src/components/FeedbackPanel.astro', 'utf8');
    expect(panel).toMatch(/id="feedback-inbox"[^>]*hidden/);
    expect(panel).toContain("kind: 'test'");
  });
});

it('the privacy page says what is kept', () => {
  const page = readFileSync('src/pages/privacy.astro', 'utf8');
  expect(page).toContain('<h2>回饋按鈕</h2>');
  expect(page).toMatch(/feedback buttons/i);
});
