import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { aiPrompt, changeList, initAssetsHome, initMyAssets, toCsv } from '../../src/scripts/assets/myAssets';

const row = (over = {}) => ({ account: '永豐', market: 'TW', code: '2330', name: '台積電', quantity: 1000, cost: 800, currency: 'TWD', price: null, ...over });
const held = (over = {}) => ({ ...row(), id: 'h1', price: 1000, priceDate: '2026-12-23', changePercent: 1, valueTwd: 1_000_000, gainTwd: 200_000, gainPercent: 25, ...over });
const mine = (over = {}) => ({ founder: false, version: 'v1', holdings: [held()], fx: {}, totals: { valueTwd: 1_000_000, gainTwd: 200_000, gainPercent: 25, missing: 0 }, history: [], proposals: [], aiAddress: null, ...over });
const empty = (over = {}) => mine({ version: 'v0', holdings: [], totals: { valueTwd: 0, gainTwd: null, gainPercent: null, missing: 0 }, ...over });
const changes = (over = {}) => ({ added: [], changed: [], removed: [], same: 0, ...over });
let store: Record<string, string>;
let lang: 'zh' | 'en';
let calls: { url: string; method: string; body: any }[];
let answers: Record<string, any>;
const serve = () => vi.stubGlobal('fetch', vi.fn(async (url: string, init: any = {}) => {
  const method = init.method ?? 'GET', path = url.replace('/maya-sawa/market/my-assets', '');
  calls.push({ url, method, body: init.body ? JSON.parse(init.body) : undefined });
  const answer = answers[`${method} ${path}`];
  const status = typeof answer === 'number' ? answer : answer === undefined ? 404 : 200;
  return { ok: status < 400, status, json: async () => answer };
}));
beforeEach(() => {
  store = { token: 't' }; lang = 'zh'; calls = []; answers = {};
  vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null, setItem: () => {}, removeItem: () => {} });
  (window as any).AppLang = { get: () => lang, onChange: () => {} };
  serve();
});
afterEach(() => { document.body.innerHTML = ''; vi.unstubAllGlobals(); });

const open = () => { document.body.innerHTML = readFileSync('src/pages/my-assets/index.astro', 'utf8').split('<BaseLayout')[1].replace(/^[^>]*>/, '').split('</BaseLayout>')[0]; initMyAssets(); };
const part = (name: string) => document.querySelector(`[data-asset-${name}]`) as HTMLElement;
const page = () => document.querySelector<HTMLElement>('[data-my-assets]')!;
const button = (text: string, box: ParentNode = document) => [...box.querySelectorAll('button')].find(item => item.textContent!.includes(text)) as HTMLButtonElement;
const ready = (state: string) => vi.waitFor(() => expect(page().dataset.state).toBe(state));

describe('the page /my-assets', () => {
  it('shows a visitor the sign-in and sample numbers, and asks the server nothing', async () => {
    store = {}; open(); await ready('out');
    expect(calls).toEqual([]);
    expect(document.querySelector<HTMLElement>('[data-when="out"]')!.hidden).toBe(false);
    expect(document.body.textContent).toContain('範例數字');
  });

  it('sends the founder to the one existing set and offers no input', async () => {
    answers['GET '] = { founder: true }; open(); await ready('founder');
    expect(part('summary').hidden).toBe(true);
    expect([...document.querySelectorAll<HTMLElement>('[data-when="in"]')].every(item => item.hidden)).toBe(true);
    expect(document.querySelector('[data-when="founder"] a')!.getAttribute('href')).toBe('/#zone-account');
  });

  it('shows the founder the beta after the hedge here too, and says so when it cannot', async () => {
    const part2 = (before: number, after: number) => ({ before, after, hedgedPercent: 0, longExposure: 0, shortExposure: 0, netExposure: 0 });
    answers['GET '] = { founder: true };
    answers['GET /api/market/portfolio'] = { beta: { before: 1.1, after: 0.6, hedgedPercent: 45.5, longExposure: 1_100_000, shortExposure: -500_000, netExposure: 600_000,
      accounts: { taiwan: part2(0.9, 0.2), ibkr: null }, missing: [], indexDate: '2026-12-28', sessions: 240, ibkrFetchedAt: null } };
    open(); await ready('founder');
    await vi.waitFor(() => expect(part('beta').textContent).toContain('避險前 1.10，避掉 46%'));
    expect(part('beta').hidden).toBe(false);
    expect(part('beta').querySelector('strong')!.textContent).toBe('0.60');
    answers['GET /api/market/portfolio'] = 502; open(); await ready('founder');
    await vi.waitFor(() => expect(part('beta').textContent).toContain('暫時算不出來'));
  });

  it('shows the total, the gain and each holding, and opens the form only when there is nothing yet', async () => {
    answers['GET '] = mine(); open(); await ready('in');
    expect(part('summary').textContent).toContain('NT$ 1,000,000');
    expect(part('summary').textContent).toContain('+NT$ 200,000'.replace('+NT$ ', 'NT$ +'));
    expect(part('list').textContent).toContain('台積電 2330');
    expect(document.querySelector<HTMLDetailsElement>('[data-asset-way="form"]')!.open).toBe(false);
    document.body.innerHTML = ''; answers['GET '] = empty(); open(); await ready('in');
    expect(document.querySelector<HTMLDetailsElement>('[data-asset-way="form"]')!.open).toBe(true);
  });

  it('says which holdings have no price instead of leaving them out silently', async () => {
    answers['GET '] = mine({ holdings: [held(), held({ id: 'h2', code: '2317', name: '', price: null, valueTwd: null, gainTwd: null, gainPercent: null })], totals: { valueTwd: 1_000_000, gainTwd: null, gainPercent: null, missing: 1 } });
    open(); await ready('in');
    expect(part('summary').textContent).toContain('1 筆還沒有報價');
    expect(part('list').textContent).toContain('報價抓取中');
  });

  it('previews pasted text and stores only what was confirmed, with the version that was looked at', async () => {
    answers = { 'GET ': empty(), 'POST /preview': { rows: [row()], errors: [], changes: changes({ added: [row()] }), version: 'v0' }, 'PUT /holdings': { saved: 1 } };
    open(); await ready('in');
    (part('paste') as HTMLTextAreaElement).value = '市場,代號,數量\nTW,2330,1000';
    part('read').click();
    await vi.waitFor(() => expect(button('確認，存 1 筆')).toBeTruthy());
    expect(calls.some(call => call.method === 'PUT')).toBe(false);
    expect(part('preview').textContent).toContain('台積電 2330');
    answers['GET '] = mine();
    button('確認，存 1 筆').click();
    await vi.waitFor(() => expect(part('list').textContent).toContain('台積電'));
    expect(calls.find(call => call.method === 'PUT')!.body).toEqual({ rows: [row()], mode: 'merge', version: 'v0' });
    expect(part('preview').hidden).toBe(true);
  });

  it('names unreadable rows and refuses a complete list while there are any', async () => {
    answers = { 'GET ': mine(), 'POST /preview': { rows: [row({ quantity: 5 })], errors: [{ line: 3, problem: 'quantity', code: '2317' }], changes: changes({ changed: [{ before: row(), after: row({ quantity: 5 }) }] }), version: 'v1' } };
    open(); await ready('in');
    part('read').click();
    await vi.waitFor(() => expect(part('preview').textContent).toContain('第 3 列（2317）：數量看不懂'));
    expect(button('確認，存').disabled).toBe(false);
    const whole = [...part('preview').querySelectorAll<HTMLInputElement>('[type=radio]')][1];
    whole.checked = true; whole.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(calls.at(-1)!.body.mode).toBe('replace'));
    await vi.waitFor(() => expect(button('確認，存').disabled).toBe(true));
  });

  it('shows a fresh preview when the assets changed on another device', async () => {
    answers = { 'GET ': mine(), 'POST /preview': { rows: [row()], errors: [], changes: changes({ added: [row()] }), version: 'v1' }, 'PUT /holdings': 409 };
    open(); await ready('in');
    part('read').click();
    await vi.waitFor(() => expect(button('確認，存 1 筆')).toBeTruthy());
    button('確認，存 1 筆').click();
    await vi.waitFor(() => expect(part('preview').textContent).toContain('剛才在別的地方改過'));
    expect(calls.filter(call => call.url.endsWith('/preview'))).toHaveLength(2);
  });

  it('sends one typed holding through the same preview', async () => {
    answers = { 'GET ': empty(), 'POST /preview': { rows: [], errors: [], changes: changes(), version: 'v0' } };
    open(); await ready('in');
    const form = part('form') as HTMLFormElement;
    for (const [name, value] of Object.entries({ market: 'US', code: 'AAPL', quantity: '1,234.5', cost: '' })) (form.elements.namedItem(name) as HTMLInputElement).value = value;
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await vi.waitFor(() => expect(calls.at(-1)!.body).toEqual({ rows: [{ account: '', market: 'US', code: 'AAPL', name: '', quantity: 1234.5, cost: null, currency: '', price: null }], mode: 'merge' }));
  });

  it('puts what the AI sent on top and stores it only after confirming', async () => {
    answers = { 'GET ': mine({ proposals: [{ id: 'p1', createdAt: '2026-12-24T00:00:00Z', mode: 'merge', count: 1, changes: changes({ changed: [{ before: row(), after: row({ quantity: 3000 }) }] }) }] }), 'POST /proposals/p1/confirm': { saved: 1 } };
    open(); await ready('in');
    expect(part('proposals').textContent).toContain('1,000 股，成本 800 → 3,000 股，成本 800');
    expect(calls.some(call => call.method === 'POST')).toBe(false);
    button('確認存檔').click();
    await vi.waitFor(() => expect(calls.find(call => call.url.endsWith('/p1/confirm'))!.body).toEqual({ version: 'v1' }));
  });

  it('asks twice before deleting everything', async () => {
    answers = { 'GET ': mine(), 'DELETE ': { deleted: true } };
    open(); await ready('in');
    part('erase').click();
    expect(calls.some(call => call.method === 'DELETE')).toBe(false);
    expect(part('erase').textContent).toContain('不能復原');
    part('erase').click();
    await vi.waitFor(() => expect(calls.filter(call => call.method === 'DELETE')).toHaveLength(1));
  });

  it('offers the AI connection only when the server has one', async () => {
    answers['GET '] = mine(); open(); await ready('in');
    expect(part('connect').hidden).toBe(true);
    document.body.innerHTML = ''; answers['GET '] = mine({ aiAddress: 'https://x.test/mcp' }); open(); await ready('in');
    expect(part('connect').hidden).toBe(false);
    expect(part('address').textContent).toBe('https://x.test/mcp');
  });

  it('never asks for a broker login', () => {
    const html = readFileSync('src/pages/my-assets/index.astro', 'utf8');
    expect(html).not.toMatch(/type="password"/);
    expect(aiPrompt()).toContain('不要寫帳號、姓名、身分證字號');
    expect(aiPrompt()).toContain('帳戶,市場,代號,名稱,數量,平均成本,幣別,單價');
  });
});

describe('pieces', () => {
  it('writes names as text, never as markup', () => {
    const box = changeList(changes({ added: [row({ name: '<img src=x onerror=alert(1)>' })] }) as any);
    expect(box.querySelector('img')).toBeNull();
  });
  it('exports a file that can be pasted back, with formulas made harmless', () => {
    const text = toCsv([row({ name: '=HYPERLINK("x")', cost: null }), row({ market: 'CASH', code: 'USD', name: '', quantity: -5, cost: null, currency: 'USD' })] as any);
    expect(text).toContain(`永豐,TW,2330,"'=HYPERLINK(""x"")",1000,,TWD,`);
    expect(text).toContain('永豐,CASH,USD,,-5,,USD,');
  });
});

describe('the home page switch', () => {
  const home = () => { document.body.innerHTML = readFileSync('src/components/AssetsHome.astro', 'utf8').replace(/\r\n/g, '\n').split('---\n')[2].split('<script>')[0]; initAssetsHome(); };
  const zone = () => document.querySelector<HTMLElement>('[data-assets-home]')!;
  const demo = { '/api/market/dashboard': { automatic: { positions: [{ code: '2330', name: '台積電' }] } }, '/api/market/research-economics': { history: [{ date: '2026-07-01', returnPercent: 0 }, { date: '2026-12-23', returnPercent: 12.3 }], basis: { accounts: ['sinopac', 'schwab'], estimated: [] } } };
  const withDemo = () => { for (const [url, answer] of Object.entries(demo)) answers[`GET ${url}`] = answer; };

  it('shows visitors the largest holdings, says what a sign-in adds, and never asks for the return', async () => {
    store = {}; withDemo(); answers['GET /api/market/dashboard'] = { automatic: { ...demo['/api/market/dashboard'].automatic, more: 14 } }; home();
    await vi.waitFor(() => expect(zone().textContent).toContain('台積電 2330'));
    expect(zone().textContent).toContain('還有 14 檔和報酬率，登入後可看。');
    expect(zone().querySelector('.holdings-more a')!.getAttribute('href')).toMatch(/^\/login\?redirect=/);
    expect(zone().textContent).not.toMatch(/NT\$|%/);
    expect(calls.some(call => call.url.includes('research-economics'))).toBe(false);
    button('我的資產').click();
    expect(zone().querySelector('a')!.getAttribute('href')).toBe('/my-assets');
  });
  it('opens a member’s own assets first and still offers the demo', async () => {
    withDemo(); answers['GET '] = mine(); home();
    await vi.waitFor(() => expect(zone().textContent).toContain('NT$ 1,000,000'));
    button('創辦人示範').click();
    await vi.waitFor(() => expect(zone().textContent).toContain('台積電 2330'));
    expect(zone().textContent).toContain('+12.30%');
    expect(zone().textContent).toContain('永豐、嘉信合計。');
    expect(zone().textContent).not.toMatch(/NT\$|登入後可看/);
  });
  it('still shows the holdings when only the return cannot be read', async () => {
    withDemo(); answers['GET /api/market/research-economics'] = 503; answers['GET '] = mine(); home();
    await vi.waitFor(() => expect(zone().textContent).toContain('NT$ 1,000,000'));
    button('創辦人示範').click();
    await vi.waitFor(() => expect(zone().textContent).toContain('台積電 2330'));
    expect(zone().textContent).toContain('報酬率暫時讀不到');
  });
  it('stays away for the founder, who already has the account zone', async () => {
    withDemo(); answers['GET '] = { founder: true }; home();
    await vi.waitFor(() => expect(calls).toHaveLength(1));
    await new Promise(done => setTimeout(done, 20));
    expect(zone().hidden).toBe(true);
    expect(calls).toHaveLength(1);
  });
});
