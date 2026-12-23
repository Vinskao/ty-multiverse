import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { initPhoneUpload } from '../../src/scripts/home/phoneUpload';
import { phoneAnswer } from '../../src/services/server/phoneUpload';
import { POST } from '../../src/pages/api/my-runs';

const KEY = `tym_${'a'.repeat(43)}`;
const zh = (text: string) => text;
afterEach(() => { vi.unstubAllGlobals(); document.body.innerHTML = ''; });

describe('the iPhone shortcut on the vitality page', () => {
  const el = (name: string) => document.querySelector(`[data-phone-${name}]`) as any;
  beforeEach(() => {
    const page = readFileSync('src/pages/vitality/index.astro', 'utf8');
    document.body.innerHTML = page.slice(page.indexOf('<details class="my-runs-fold" id="shortcut"'), page.indexOf('<section aria-labelledby="my-runs-heading">'));
  });

  it('makes a key for a member, shows it once and can stop it', async () => {
    const ask = vi.fn(async (_path?: string, init?: RequestInit) => (init?.method === 'POST' ? { key: KEY } : {}));
    const show = initPhoneUpload(document, ask, zh);
    show({ signedIn: true, founder: false, hasKey: false });
    expect([el('make').hidden, el('stop').hidden, el('shown').hidden]).toEqual([false, true, true]);
    el('make').click();
    await vi.waitFor(() => expect(el('key').value).toBe(KEY));
    expect(ask).toHaveBeenCalledWith('/phone-key', { method: 'POST' });
    expect([el('shown').hidden, el('stop').hidden]).toEqual([false, false]);
    el('stop').click();
    expect(ask).toHaveBeenCalledTimes(1);   // asks once more first
    el('stop').click();
    await vi.waitFor(() => expect(el('stop').hidden).toBe(true));
    expect(el('key').value).toBe('');
  });

  it('forgets the key at sign-out, and offers none to visitors or the founder', () => {
    const show = initPhoneUpload(document, vi.fn(), zh);
    show({ signedIn: true, founder: false, hasKey: true });
    el('key').value = KEY;
    show({ signedIn: false, founder: false, hasKey: false });
    expect([el('key').value, el('make').hidden]).toEqual(['', true]);
    show({ signedIn: true, founder: true, hasKey: false });
    expect(el('make').hidden).toBe(true);
    expect(el('note').textContent).toContain('已經有自己的捷徑');
  });

  it('says when it did not work', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const show = initPhoneUpload(document, vi.fn(async () => { throw new Error('HTTP 502'); }), zh);
    show({ signedIn: true, founder: false, hasKey: false });
    el('make').click();
    await vi.waitFor(() => expect(el('note').textContent).toContain('再按一次'));
    warn.mockRestore();
  });

  it('teaches the values the server really takes', () => {
    expect([...document.querySelectorAll<HTMLElement>('[data-phone-copy]')].map(button => button.dataset.phoneCopy)).toEqual(['', 'https://tymultiverse.cc/api/my-runs', 'X-Upload-Key']);
  });
});

describe('what the phone gets back', () => {
  const send = (headers: Record<string, string>) => POST({ request: new Request('http://x/api/my-runs', { method: 'POST', body: '<x/>', headers }) } as any) as Promise<Response>;
  it('is one plain sentence in the language of the phone', () => {
    const body = JSON.stringify({ data: { day: '2026-12-24', activity: 'Running', km: 6.02, route: 'saved' } });
    expect(phoneAnswer(200, body, 'zh-TW,zh;q=0.9')).toBe('已存好：2026-12-24 跑步 6.02 公里。打開活力頁看 3D 地圖。');
    expect(phoneAnswer(200, body, 'en-US')).toBe('Saved: 2026-12-24 run 6.02 km. Open your vitality page for the 3D map.');
    expect(phoneAnswer(401, '', 'zh-TW')).toContain('重新產生');
    expect(phoneAnswer(503, '<html>', 'zh-TW')).toContain('再試一次');
  });
  it('goes to the phone address with the key, and never with a sign-in', async () => {
    const fetcher = vi.fn(async (..._: any[]) => new Response(JSON.stringify({ data: { day: '2026-12-24', activity: 'Hiking', km: 3, route: 'none' } })));
    vi.stubGlobal('fetch', fetcher);
    const answer = await send({ 'X-Upload-Key': ` ${KEY} `, Authorization: 'Bearer x', 'Accept-Language': 'zh-TW' });
    expect(await answer.text()).toContain('沒有地圖');
    expect(fetcher.mock.calls[0][0]).toMatch(/\/my-runs\/phone$/);
    expect(fetcher.mock.calls[0][1].headers).toEqual({ 'X-Upload-Key': KEY, 'Content-Type': 'application/octet-stream', Accept: 'application/json' });
  });
  it('refuses a key that cannot be one without troubling the backend', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    for (const headers of [{ 'X-Upload-Key': 'guess' }, { 'X-Upload-Key': '' }, {}] as Record<string, string>[]) expect((await send(headers)).status).toBe(401);
    expect(fetcher).not.toHaveBeenCalled();
  });
});
