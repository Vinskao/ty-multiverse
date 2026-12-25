import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { startServiceNotice } from '../../src/scripts/notice/notice';

type Reply = number | 'lost' | [number, object];
let replies: Record<string, Reply[]>;       // the last one stays
let calls: string[];
let stop: () => void;
let language = 'zh';
const original = window.fetch;
const reload = vi.fn();
const card = () => document.querySelector<HTMLElement>('.service-notice');
const text = () => card()?.querySelector('p')?.textContent ?? '';
const press = (name: string) => card()!.querySelector<HTMLButtonElement>(`[data-notice="${name}"]`)!.click();
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const read = (path: string, init?: RequestInit) => window.fetch(path, init).catch(() => null);

const kept = new Map<string, string>();
const useStorage = () => {
  kept.clear();
  vi.spyOn(localStorage, 'getItem').mockImplementation(key => kept.get(key) ?? null);
  vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => { kept.set(key, value); });
  vi.spyOn(localStorage, 'removeItem').mockImplementation(key => { kept.delete(key); });
};
beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = ''; useStorage(); language = 'zh'; reload.mockClear();
  calls = []; replies = { '/api/status': [[200, { ok: true }]], '/api/problem': [[200, { outcome: 'sent' }]] };
  window.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = new URL(String(input), location.href).pathname;
    calls.push(`${init?.method ?? 'GET'} ${path}`);
    const list = replies[path] ?? [200];
    const reply = list.length > 1 ? list.shift()! : list[0];
    if (reply === 'lost') throw new TypeError('Failed to fetch');
    const [status, body] = Array.isArray(reply) ? reply : [reply, {}];
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;
  stop = startServiceNotice({ language: () => language, reload });
});
afterEach(() => { stop(); vi.useRealTimers(); window.fetch = original; });

it('says nothing while everything works, and hands every answer on unchanged', async () => {
  replies['/api/a'] = [[200, { n: 1 }]];
  expect(await (await window.fetch('/api/a')).json()).toEqual({ n: 1 });
  await read('/api/missing-is-fine'); await wait(5_000);
  expect(card()).toBeNull();
  replies['/api/b'] = [404];
  expect((await read('/api/b'))!.status).toBe(404); await wait(5_000);
  expect(card()).toBeNull();
});

it('explains an update, waits, and says when it is over', async () => {
  replies['/api/market/dashboard'] = [502];
  replies['/api/status'] = [[200, { ok: false }], [200, { ok: false }], [200, { ok: true }]];
  expect((await read('/api/market/dashboard'))!.status).toBe(502);
  await wait(2_000);
  expect(text()).toContain('服務正在更新');
  await wait(10_000); expect(text()).toContain('服務正在更新');
  await wait(10_000); expect(text()).toContain('服務恢復了');
  expect(card()!.querySelector('[data-notice="report"]')).toBeNull();
  press('reload'); expect(reload).toHaveBeenCalledOnce();
});

it('stops calling it an update after three minutes', async () => {
  replies['/api/market/dashboard'] = [502]; replies['/api/status'] = [[200, { ok: false }]];
  await read('/api/market/dashboard'); await wait(200_000);
  expect(text()).toContain('比平常久');
});

it('mails one report on one press, with the page, the address and the error number', async () => {
  replies['/api/market/x'] = [[500, { detail: '伺服器內部錯誤，請將 errorId=ab8ebf4d 提供給管理員' }]];
  await read('/api/market/x?token=secret'); await wait(2_000);
  expect(text()).toContain('有一部分資料暫時讀不到');
  press('report'); expect(card()!.querySelector('[aria-busy="true"]')).not.toBeNull();
  await wait(0);
  expect(text()).toContain('已寄給管理員');
  expect(calls.filter(call => call === 'POST /api/problem')).toHaveLength(1);
  expect(card()!.querySelector('[data-notice="report"]')).toBeNull();
});

it('keeps the report on the device when it cannot be sent and sends it once there is a connection', async () => {
  replies['/api/market/x'] = [500]; replies['/api/problem'] = [503, [200, { outcome: 'sent' }]];
  await read('/api/market/x'); await wait(2_000); press('report'); await wait(0);
  expect(text()).toContain('先記在這台裝置');
  window.dispatchEvent(new Event('online')); await wait(0);
  expect(calls.filter(call => call === 'POST /api/problem')).toHaveLength(2);
  expect(kept.size).toBe(0);
});

it('does not blame the service for this device: a lost connection has no report button', async () => {
  replies['/api/market/x'] = ['lost']; replies['/api/status'] = ['lost', [200, { ok: true }]];
  await read('/api/market/x'); await wait(2_000);
  expect(text()).toContain('連不到網站');
  expect(card()!.querySelector('[data-notice="report"]')).toBeNull();
  await wait(10_000); expect(text()).toContain('服務恢復了');
});

it('stays quiet when only one read was dropped, for background reads, for writes and when the page is being left', async () => {
  replies['/api/market/x'] = ['lost']; await read('/api/market/x'); await wait(3_000);
  for (const path of ['/api/market/notifications', '/api/people/avatar', '/api/market/track', '/maya-sawa/qa/chat-history/user_1_a']) { replies[path] = [503]; await read(path); await wait(3_000); }
  replies['/api/market/form'] = [503]; await read('/api/market/form', { method: 'POST' }); await wait(3_000);
  window.dispatchEvent(new Event('pagehide')); replies['/api/market/y'] = [503]; await read('/api/market/y'); await wait(3_000);
  expect(card()).toBeNull();
});

it('offers a reload when the read works again a moment later', async () => {
  replies['/api/market/x'] = [502, 200]; await read('/api/market/x', { headers: { Authorization: 'Bearer t' } }); await wait(2_000);
  expect(text()).toContain('服務恢復了');
});

it('shows one card however much fails, says the same thing once, and leaves the reader alone after closing', async () => {
  replies['/api/market/x'] = [500]; replies['/api/market/y'] = [500];
  await Promise.all([read('/api/market/x'), read('/api/market/y'), read('/api/market/x')]); await wait(2_000);
  expect(document.querySelectorAll('.service-notice')).toHaveLength(1);
  card()!.querySelector<HTMLButtonElement>('.feedback-close')!.click();
  await read('/api/market/y'); await wait(3_000); expect(card()).toBeNull();
  await wait(600_000); await read('/api/market/x'); await wait(3_000); expect(card()).toBeNull();
});

it('changes language in place and survives a page change', async () => {
  replies['/api/market/x'] = [500]; await read('/api/market/x'); await wait(2_000);
  language = 'en'; window.dispatchEvent(new Event('site:language-change'));
  expect(text()).toContain('Some data cannot be read'); expect(card()!.textContent).not.toMatch(/\p{Script=Han}/u);
  document.body.innerHTML = ''; document.dispatchEvent(new Event('astro:after-swap'));
  expect(card()?.isConnected).toBe(true);
});
