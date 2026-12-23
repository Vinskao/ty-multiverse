import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { callWithSignIn, SignedOut } from '../../src/scripts/auth/callWithSignIn';
import { initMyRuns, initRunInvite, uploadRun } from '../../src/scripts/home/myRuns';
import { initRunFlyover, type MineSource } from '../../src/scripts/home/runFlyoverPanel';
import { findRun, runImage } from '../../src/services/server/runImage';

const segment = { d: [0, 100], t: [0, 30], lat: [25, 25.001], lon: [121, 121.001], alt: [0, 1], hr: [120, 120] };
const ID = '11111111-1111-1111-1111-111111111111';
const run = (over = {}) => ({ id: ID, day: '2026-12-20', km: 6.02, seconds: 2100, ascentM: 30, ...over });
const json = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => ({ data }) });
let store: Record<string, string>;
let lang: 'zh' | 'en';
beforeEach(() => {
  store = {};
  lang = 'zh';
  vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; }, removeItem: (k: string) => { delete store[k]; } });
  (window as any).AppLang = { get: () => lang, onChange: () => {} };
});
afterEach(() => { document.dispatchEvent(new Event('astro:before-swap')); document.body.innerHTML = ''; vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('a call with the sign-in of this browser', () => {
  it('waits once for a sign-in that is being renewed', async () => {
    store.token = 'old';
    const seen: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_: string, init: any) => { seen.push(init.headers.Authorization); store.token = 'new'; return json({}, init.headers.Authorization === 'Bearer new' ? 200 : 401); }));
    expect((await callWithSignIn('/x', {}, 600)).status).toBe(200);
    expect(seen).toEqual(['Bearer old', 'Bearer new']);
  });
  it('says signed out instead of asking without a sign-in', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    await expect(callWithSignIn('/x')).rejects.toBeInstanceOf(SignedOut);
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe('uploading', () => {
  const file = (name = 'run.tcx') => new File(['<x/>'], name);
  it('goes through the site itself, because /tymb takes 1 MB at most, and explains every refusal', async () => {
    store.token = 't';
    const answers: Record<number, string> = { 400: 'unreadable', 409: 'full', 413: 'big', 422: 'indoor', 429: 'often', 502: 'failed' };
    for (const [status, word] of Object.entries(answers)) {
      const fetcher = vi.fn(async () => json(null, Number(status)));
      vi.stubGlobal('fetch', fetcher);
      expect(await uploadRun(file())).toBe(word);
      expect(fetcher).toHaveBeenCalledWith('/api/my-runs', expect.objectContaining({ method: 'POST' }));
    }
    vi.stubGlobal('fetch', vi.fn(async () => json({ id: ID })));
    expect(await uploadRun(file())).toBe('saved');
    vi.stubGlobal('fetch', vi.fn(async () => json({ saved: 1, route: 'none' })));
    expect(await uploadRun(file())).toBe('noMap');
    expect(await uploadRun(file('run.gpx'))).toBe('type');
  });
});

describe('the page /vitality', () => {
  const page = () => { document.body.innerHTML = readFileSync('src/pages/vitality/index.astro', 'utf8').split('<BaseLayout')[1].replace(/^[^>]*>/, '').split('</BaseLayout>')[0]
    .replace('<RunFlyover />', '<div data-run-flyover><p data-rf-status></p><div data-rf-cards></div></div>'); };
  const el = (name: string) => document.querySelector(`[data-my-${name}]`) as HTMLElement;
  const shown = (when: string) => !(document.querySelector(`.my-runs-actions[data-when=${when}]`) as HTMLElement).hidden;

  it('shows a visitor the guide, the sign-in and only the newest example', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => { urls.push(url); return json([run(), run({ id: 'b' })]); }));
    page(); initMyRuns();
    await vi.waitFor(() => expect(document.querySelectorAll('.rf-card')).toHaveLength(1));
    expect([shown('out'), shown('in')]).toEqual([true, false]);
    expect((el('guide') as HTMLDetailsElement).open).toBe(true);
    expect(urls.some(url => url.includes('my-runs'))).toBe(false);
    expect(document.querySelector('.rf-own')).toBeNull();
  });

  it('shows a member only their own runs, never the public list', async () => {
    store.token = 't';
    const urls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => { urls.push(url); return json({ founder: false, runs: [run()] }); }));
    page(); initMyRuns();
    await vi.waitFor(() => expect(document.querySelectorAll('.rf-card')).toHaveLength(1));
    expect(el('heading').textContent).toBe('我的紀錄（1 筆）');
    expect(document.querySelector('.rf-own')!.textContent).toContain('只有你看得到');
    expect(urls.filter(url => url.includes('health-data'))).toEqual([]);
    expect((document.querySelector('[data-member]') as HTMLElement).hidden).toBe(false);
  });

  it('shows the founder one set of records without sharing or delete buttons', async () => {
    store.token = 't';
    vi.stubGlobal('fetch', vi.fn(async () => json({ founder: true, runs: [run()] })));
    page(); initMyRuns();
    await vi.waitFor(() => expect(document.querySelectorAll('.rf-card')).toHaveLength(1));
    expect(document.querySelector('.rf-own')).toBeNull();
    expect((document.querySelector('[data-member]') as HTMLElement).hidden).toBe(true);
    expect(el('status').textContent).toContain('同一份紀錄');
  });

  it('counts a workout without a route and lets it be deleted on the second press', async () => {
    store.token = 't';
    const calls: string[] = [];
    let others = [{ ...run(), activity: 'Cycling' }];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      calls.push(`${init?.method ?? 'GET'} ${url}`);
      if (init?.method === 'DELETE') others = [];
      return json({ founder: false, runs: [], others });
    }));
    page(); initMyRuns();
    await vi.waitFor(() => expect(el('others').hidden).toBe(false));
    expect(el('others').textContent).toContain('單車');
    expect((document.querySelector('[data-member]') as HTMLElement).hidden).toBe(false);
    const press = () => (document.querySelector('[data-remove-other]') as HTMLButtonElement).click();
    press();
    expect(calls.some(call => call.startsWith('DELETE'))).toBe(false);
    press();
    await vi.waitFor(() => expect(el('others').hidden).toBe(true));
    expect(calls.some(call => call.startsWith('DELETE') && call.includes('/my-runs/'))).toBe(true);
  });

  it('draws a member’s figures from their own answer and a visitor’s from the founder’s', async () => {
    const panel = '<section data-health-record data-health-hold="true"><p data-health-status hidden></p><div data-health-body></div></section>';
    const urls: string[] = [];
    const empty = { running: { runs: 0, totalKm: 0, peakDay: null, fastest: null, thisWeekKm: 0, peakWeek: null, weeks: [], lastRun: null }, workouts: [] };
    const answer = async (url: string) => { urls.push(url); return json(url.endsWith('/my-runs') ? { founder: false, runs: [run()] } : url.endsWith('/routes') ? [run()] : empty); };
    vi.stubGlobal('fetch', vi.fn(answer));
    page(); document.querySelector('[data-my-runs]')!.insertAdjacentHTML('beforeend', panel); initMyRuns();
    await vi.waitFor(() => expect(urls.some(url => url.endsWith('/health-data/summary'))).toBe(true));
    expect(el('stats-heading').textContent).toBe('範例：創辦人的活力指標');
    store.token = 't';
    document.dispatchEvent(new Event('astro:before-swap'));   // the visitor's page is left
    urls.length = 0;
    page(); document.querySelector('[data-my-runs]')!.insertAdjacentHTML('beforeend', panel); initMyRuns();
    await vi.waitFor(() => expect(urls.some(url => url.endsWith('/my-runs/stats'))).toBe(true));
    expect(urls.filter(url => url.endsWith('/health-data/summary'))).toEqual([]);
    expect(el('stats-heading').textContent).toBe('我的活力指標');
  });
});

describe('the invitation on the home page', () => {
  const card = () => { document.body.innerHTML = '<a data-run-invite hidden><b data-invite-title></b><small data-invite-text></small><span data-invite-action></span></a>'; initRunInvite(); return document.querySelector('a') as HTMLElement; };
  it('invites visitors, shows members their latest run and stays away from the founder', async () => {
    const visitor = card();
    await vi.waitFor(() => expect(visitor.hidden).toBe(false));
    expect(visitor.textContent).toContain('你也可以有自己的活力頁');
    store.token = 't';
    vi.stubGlobal('fetch', vi.fn(async () => json({ founder: false, runs: [run()] })));
    const member = card();
    await vi.waitFor(() => expect(member.hidden).toBe(false));
    expect(member.textContent).toContain('你的最近一次：6.02 公里');
    const fetcher = vi.fn(async () => json({ founder: true, runs: [run()] }));
    vi.stubGlobal('fetch', fetcher);
    const founder = card();
    await vi.waitFor(() => expect(fetcher).toHaveBeenCalled());
    await new Promise(done => setTimeout(done, 20));
    expect(founder.hidden).toBe(true);
  });
});

describe('own cards', () => {
  const show = (over: Partial<MineSource> = {}) => {
    document.body.innerHTML = '<div data-run-flyover><p data-rf-status></p><div data-rf-cards></div></div>';
    const source: MineSource = { founder: false, runs: [run()], route: async () => ({ ...run(), segments: [segment] }), share: vi.fn(async () => {}), remove: vi.fn(async () => {}), removed: vi.fn(), ...over };
    const fetcher = vi.fn();
    const drop = initRunFlyover(document, '/tymb', { fetch: fetcher as any, lang: () => 'zh', onLang: () => {}, map: async () => ({ show() {}, overview() {}, destroy() {} }), calm: () => true }, source);
    return { source, fetcher, drop };
  };
  const button = (text: string) => [...document.querySelectorAll('button')].find(b => b.textContent === text) as HTMLButtonElement;

  it('makes a run public only when its address is copied, and private again', async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    vi.stubGlobal('fetch', vi.fn(async () => json(null, 404)));
    const { source, fetcher } = show();
    await vi.waitFor(() => expect(document.querySelector('.rf-share')).not.toBeNull());
    (document.querySelector('.rf-share') as HTMLButtonElement).click();
    expect(source.share).not.toHaveBeenCalled();
    button('公開並複製 3D 路線網址').click();
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith(expect.stringMatching(new RegExp(`/run/${ID}$`))));
    expect(source.share).toHaveBeenCalledWith(ID, true);
    expect(document.querySelector('.rf-own')!.textContent).toContain('已公開');
    button('改回只有我看得到').click();
    await vi.waitFor(() => expect(source.share).toHaveBeenLastCalledWith(ID, false));
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('does not copy an address when the run could not be made public', async () => {
    const writeText = vi.fn();
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    vi.stubGlobal('fetch', vi.fn(async () => json(null, 404)));
    show({ share: async () => { throw new Error('HTTP 503'); } });
    await vi.waitFor(() => expect(document.querySelector('.rf-share')).not.toBeNull());
    (document.querySelector('.rf-share') as HTMLButtonElement).click();
    button('公開並複製 3D 路線網址').click();
    await vi.waitFor(() => expect(document.querySelector('.rf-own')!.textContent).toContain('沒有存成功'));
    expect(writeText).not.toHaveBeenCalled();
  });

  it('deletes only on the second press', async () => {
    const { source } = show();
    await vi.waitFor(() => expect(button('刪除')).toBeTruthy());
    button('刪除').click();
    expect(source.remove).not.toHaveBeenCalled();
    button('確定刪除').click();
    await vi.waitFor(() => expect(document.querySelectorAll('.rf-card')).toHaveLength(0));
    expect(source.remove).toHaveBeenCalledWith(ID);
    expect(source.removed).toHaveBeenCalled();
  });

  it('never puts the founder’s photo behind a member’s run', async () => {
    vi.stubGlobal('navigator', {});
    const calls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => { calls.push(url); return json(null, 404); }));
    show();
    await vi.waitFor(() => expect(document.querySelector('.rf-share')).not.toBeNull());
    (document.querySelector('.rf-share') as HTMLButtonElement).click();
    (document.querySelector('[data-look=photo]') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(document.querySelector('.rf-story-side p')!.textContent).toContain('先選一張照片'));
    expect((document.querySelector('.rf-photo img') as HTMLElement).hidden).toBe(true);
    expect(calls.filter(url => url.includes('site-photo'))).toEqual([]);
  });

  it('can be taken away again, so another list can be shown', async () => {
    const { drop } = show();
    await vi.waitFor(() => expect(document.querySelectorAll('.rf-card')).toHaveLength(1));
    drop();
    expect(document.querySelectorAll('.rf-card')).toHaveLength(0);
    show();
    await vi.waitFor(() => expect(document.querySelectorAll('.rf-card')).toHaveLength(1));
  });
});

describe('the address of a shared member run', () => {
  const route = { ...run(), segments: [segment] };
  it('opens although it is not in the public list, and a private one does not', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => (url.endsWith('/routes') ? json([]) : url.endsWith(ID) ? json(route) : json(null, 404))));
    expect(await findRun(ID)).toMatchObject({ day: '2026-12-20', member: true });
    expect(await findRun('22222222-2222-2222-2222-222222222222')).toBeNull();
  });
  it('has a preview picture without the founder’s photo', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    expect((await runImage(route, true)).length).toBeGreaterThan(1000);
    expect(fetcher).not.toHaveBeenCalled();
  });
});

it('keeps ads away from the page and describes the stored data', async () => {
  const { showsPublisherAds } = await import('../../src/scripts/ads/placement');
  expect([showsPublisherAds('/run'), showsPublisherAds('/vitality'), showsPublisherAds('/my-assets'), showsPublisherAds(`/run/${ID}`)]).toEqual([false, false, false, true]);
  const privacy = readFileSync('src/pages/privacy.astro', 'utf8');
  for (const word of ['從起點到終點完整保存', '包含起點和終點', '心率', '刪除單筆或全部', '/vitality', '每 100 公尺的配速與心率']) expect(privacy).toContain(word);
});
