import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../format/today';

// "登入才能看創辦人前三大以外的標的物以及報酬率" (2026-12-25). maya-sawa decides what each reader gets; these tests make sure
// the site passes the sign-in on, never mixes the two answers, and says what a sign-in would add. Made-up companies.
let sent: { url: string; authorization: string | null }[];
beforeEach(() => {
  sent = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: any = {}) => {
    const authorization = new Headers(init.headers).get('authorization');
    sent.push({ url: String(url), authorization });
    if (authorization === 'Bearer old') return Response.json({ detail: 'Token expired' }, { status: 401 });
    const all = !!authorization;
    if (String(url).endsWith('/portfolio/returns')) return all ? Response.json({ history: [{ date: '2026-10-12', returnPercent: 0, totalAssets: 99 }], basis: { accounts: ['sinopac'], estimated: [] }, extra: 1 }) : Response.json({ detail: 'no' }, { status: 401 });
    if (String(url).endsWith('/company-names')) return Response.json({ names: { 甲公司: 'ALPHA' } });
    return Response.json({ automatic: { positions: all ? [1, 2, 3, 4, 5] : [1, 2, 3], more: all ? undefined : 2 }, more: all ? undefined : 2 });
  }));
});
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); document.body.innerHTML = ''; });
const ask = (GET: any, authorization?: string) => GET({ request: new Request('https://site.test/x', { headers: authorization ? { authorization } : {} }) }) as Promise<Response>;

describe('the site passes a sign-in on', () => {
  it.each([
    ['dashboard', () => import('../../src/pages/api/market/dashboard')],
    ['dashboard/brief', () => import('../../src/pages/api/market/dashboard/brief')],
    ['benchmark/monitor', () => import('../../src/pages/api/market/benchmark/monitor')],
  ])('%s: one answer for visitors, the reader’s own when signed in, neither kept', async (_, route) => {
    const { GET } = await route();
    const visitor = await ask(GET), member = await ask(GET, 'Bearer abc'), after = await ask(GET);
    expect((await member.json()).automatic.positions).toHaveLength(5);
    for (const answer of [visitor, after]) expect((await answer.json()).automatic.positions).toHaveLength(3);
    for (const answer of [visitor, member, after]) expect(answer.headers.get('cache-control')).toBe('no-store');
    expect(sent.map(call => call.authorization)).toEqual([null, 'Bearer abc', null]);
  });
  it('company events: visitors share an answer for half a minute, a member’s own answer is never kept', async () => {
    const { GET } = await import('../../src/pages/api/market/dashboard/events');
    const visitor = await ask(GET), member = await ask(GET, 'Bearer abc'), after = await ask(GET);
    expect((await member.json()).automatic.positions).toHaveLength(5);
    for (const answer of [visitor, after]) expect((await answer.json()).automatic.positions).toHaveLength(3);
    expect(sent.map(call => call.authorization)).toEqual([null, 'Bearer abc']);
  });
  it('an expired sign-in gets what visitors get, not an error; the page asks again once the sign-in is renewed', async () => {
    const { GET } = await import('../../src/pages/api/market/dashboard');
    const answer = await ask(GET, 'Bearer old');
    expect(answer.status).toBe(200);
    expect((await answer.json()).automatic.positions).toHaveLength(3);
    expect(sent.map(call => call.authorization)).toEqual(['Bearer old', null]);
  });
  it('gives the return only to a signed-in reader, and only dates and percentages', async () => {
    const { GET } = await import('../../src/pages/api/market/research-economics.ts');
    expect((await ask(GET)).status).toBe(401);
    expect(sent).toHaveLength(0);
    const answer = await ask(GET, 'Bearer abc');
    expect(await answer.json()).toEqual({ history: [{ date: '2026-10-12', returnPercent: 0 }], basis: { accounts: ['sinopac'], estimated: [] } });
    expect(answer.headers.get('cache-control')).toBe('no-store');
    expect(sent.some(call => call.url.includes('internal'))).toBe(false);
  });
});

describe('what a visitor is told', () => {
  it('says how many more there are and where to sign in, and nothing when all are shown', async () => {
    const { moreHoldings } = await import('../../src/scripts/market/founderView');
    const line = moreHoldings(document, 14, true, '/stocks/')!;
    expect(line.textContent).toBe('還有 14 檔，登入後可看。登入');
    expect(line.querySelector('a')!.getAttribute('href')).toBe('/login?redirect=%2Fstocks%2F');
    expect(moreHoldings(document, 1, false, '/')!.textContent).toBe('1 more after you sign in. Sign in');
    expect(moreHoldings(document, 0, true, '/')).toBeNull();
    expect(moreHoldings(document, undefined, true, '/')).toBeNull();
  });
  it('says how many events are left out', async () => {
    const { moreEvents } = await import('../../src/scripts/market/founderView');
    expect(moreEvents(document, 12, true, '/')!.textContent).toBe('還有 12 則事件，登入後可看。登入');
    expect(moreEvents(document, 1, false, '/')!.textContent).toBe('1 more event after you sign in. Sign in');
    expect(moreEvents(document, 12, false, '/')!.textContent).toBe('12 more events after you sign in. Sign in');
    expect(moreEvents(document, 0, true, '/')).toBeNull();
  });
  it('the home page has a place for that line and does not call the events holdings', async () => {
    const { readFileSync } = await import('node:fs');
    expect(readFileSync('src/pages/index.astro', 'utf-8')).toContain('id="market-company-events-more"');
    const home = JSON.parse(readFileSync('src/storages/i18n.json', 'utf-8')).home;
    for (const key of ['marketEventsEmpty', 'marketEventsLoadingRows', 'marketEventsLoading']) {
      expect(home[key].zh).not.toContain('持股');
      expect(home[key].en).not.toMatch(/holdings|\?/);       // the ellipsis had been stored as a question mark
    }
  });
  it('names the accounts in the return, and the estimate only when there is one', async () => {
    const { returnNote } = await import('../../src/scripts/market/founderView');
    const accounts = ['sinopac', 'ibkr', 'schwab', 'cash', 'binance'];
    expect(returnNote({ accounts, estimated: [] }, true)).toBe('永豐、IBKR、嘉信、場外現金、加密貨幣合計。');
    expect(returnNote({ accounts, estimated: [{ account: 'schwab', before: '2026-12-11' }] }, true))
      .toBe('永豐、IBKR、嘉信、場外現金、加密貨幣合計。嘉信在 12/11 前沒有紀錄，用第一筆金額往前推，屬估計值。');
    expect(returnNote({ accounts: ['sinopac', 'ibkr'], estimated: [] }, false)).toBe('SinoPac and IBKR together.');
    expect(returnNote(undefined, true)).toBe('');
  });
});
