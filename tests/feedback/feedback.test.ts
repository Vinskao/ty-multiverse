import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ANSWERS, CHANNELS, KINDS, REASONS, feedbackPayload, landingPath, parseItem, thingOf, visitChannel, wordsOf } from '../../src/scripts/feedback/feedback';

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const good = { visitor: ID, channel: 'site', kind: 'reading', target: '2026-12-25' };

describe('what the server passes on', () => {
  it('takes only the known words', () => {
    expect(feedbackPayload(good)).toEqual(good);
    expect(feedbackPayload({ ...good, answer: 'unclear', reason: 'hard', page: 'https://x', ip: '1.2.3.4' })).toEqual({ ...good, answer: 'unclear', reason: 'hard' });
    for (const bad of [null, 'x', {}, { ...good, visitor: 'me' }, { ...good, channel: 'fax' }, { ...good, kind: 'portfolio' }, { ...good, target: '' }, { ...good, target: 'a b' },
      { ...good, target: 'x'.repeat(81) }, { ...good, answer: 'great' }, { ...good, reason: 'hard' }, { ...good, answer: 'useful', reason: 'hard' }, { ...good, answer: 'okay', reason: 'call me' }]) {
      expect(feedbackPayload(bad), JSON.stringify(bad)).toBeNull();
    }
  });

  it('has words for everything in both languages', () => {
    for (const zh of [true, false]) {
      const words = wordsOf(zh);
      for (const kind of KINDS) expect(words.ask(kind)).toMatch(zh ? /幫助嗎？$/ : /useful\?$/);
      for (const answer of ANSWERS) expect(words.answers[answer]).toBeTruthy();
      for (const reason of REASONS) expect(words.reasons[reason]).toBeTruthy();
    }
  });
});

describe('names of things', () => {
  it('reads what a page or an address says', () => {
    expect(thingOf('stock:AVGO-US.7')).toEqual({ kind: 'stock', target: 'AVGO-US.7' });
    expect(parseItem('stock-AVGO-US.7')).toEqual({ kind: 'stock', target: 'AVGO-US.7' });
    expect(parseItem('reading-2026-12-25')).toEqual({ kind: 'reading', target: '2026-12-25' });
    for (const bad of ['', 'stock', 'stock-', 'fax-1', 'test-palais', 'stock-a b']) expect(parseItem(bad), bad).toBeNull();
  });

  it('gives a thing its address in a channel', () => {
    expect(landingPath('threads', { kind: 'stock', target: '2330.7' })).toBe('/feedback/threads/stock-2330.7');
  });
});

describe('where the visit came from', () => {
  beforeEach(() => sessionStorage.clear());
  it('is remembered for the visit, whatever is opened next', () => {
    expect(visitChannel('https://tymultiverse.cc/tools/reading/2026-12-25?utm_source=line&utm_campaign=invite', '', sessionStorage)).toBe('line');
    expect(visitChannel('https://tymultiverse.cc/stocks/', 'https://tymultiverse.cc/', sessionStorage)).toBe('line');
  });
  it.each([['?utm_source=youtube', '', 'youtube'], ['?utm_source=podcast', '', 'podcast'], ['', 'https://l.facebook.com/', 'facebook'], ['', 'https://www.google.com/', 'site'], ['', '', 'site'], ['?utm_source=x', '', 'site']])(
    '%s %s is %s', (query, referrer, channel) => {
      expect(visitChannel(`https://tymultiverse.cc/${query}`, referrer, sessionStorage)).toBe(channel);
    });
});

describe('the route', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.resetModules(); });
  const load = async (secret: string | undefined, answer: () => Promise<Response>) => {
    vi.stubEnv('MARKET_INTERNAL_SECRET', secret ?? '');
    const calls: [string, RequestInit][] = [];
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => { calls.push([url, init]); return answer(); });
    vi.resetModules();
    return { ...await import('../../src/pages/api/market/feedback'), calls };
  };
  const post = (body: unknown) => ({ request: new Request('https://tymultiverse.cc/api/market/feedback', { method: 'POST', body: JSON.stringify(body), headers: { 'User-Agent': 'secret browser', 'X-Forwarded-For': '1.2.3.4' } }) }) as never;

  it('adds the secret, forwards nothing about the visitor and says whether it was stored', async () => {
    const { POST, calls } = await load('internal', async () => Response.json({ recorded: true }));
    expect((await POST(post({ ...good, answer: 'useful', extra: 1 }))).status).toBe(204);
    expect(calls[0][0]).toMatch(/\/market\/internal\/feedback$/);
    expect(JSON.parse(String(calls[0][1].body))).toEqual({ ...good, answer: 'useful' });
    expect(JSON.stringify(calls[0][1].headers)).not.toMatch(/secret browser|1\.2\.3\.4/);
  });

  it('never says thank you for something that was not stored', async () => {
    for (const answer of [async () => Response.json({ recorded: false }), async () => new Response('', { status: 503 }), async () => { throw new Error('down'); }]) {
      const { POST } = await load('internal', answer);
      expect((await POST(post(good))).status).toBe(503);
    }
    expect((await (await load(undefined, async () => Response.json({ recorded: true }))).POST(post(good))).status).toBe(503);
  });

  it('refuses what it does not know, and the overview without a sign-in', async () => {
    const { POST, GET, calls } = await load('internal', async () => Response.json({ groups: [] }));
    expect((await POST(post({ ...good, channel: 'fax' }))).status).toBe(400);
    expect((await GET({ request: new Request('https://tymultiverse.cc/api/market/feedback') } as never)).status).toBe(401);
    expect(calls).toHaveLength(0);
    const answer = await GET({ request: new Request('https://tymultiverse.cc/api/market/feedback', { headers: { Authorization: 'Bearer t' } }) } as never);
    expect(answer.status).toBe(200);
    expect(calls[0][0]).toMatch(/\/market\/admin\/feedback/);
  });
});

it('uses the same words as the database', () => {
  // Written down in maya-sawa databases/feedback_db.py; a word that is only here would be refused there.
  expect([...CHANNELS]).toEqual(['site', 'line', 'threads', 'facebook', 'instagram', 'linkedin', 'youtube', 'podcast', 'email']);
  expect([...KINDS]).toEqual(['reading', 'stock', 'macro', 'research', 'peer', 'card', 'tool', 'report', 'article', 'video', 'post', 'test']);
  expect([...REASONS]).toEqual(['long', 'hard', 'known', 'wrong', 'sound']);
});

it('is on every page: both layouts load it, and it is glass like the other windows', () => {
  for (const layout of ['BaseLayout', 'ToolLayout']) expect(readFileSync(`src/layouts/${layout}.astro`, 'utf8')).toContain('<FeedbackPrompt />');
  expect(readFileSync('src/styles/liquid-glass.css', 'utf8').match(/:root \.feedback-card/g)!.length).toBe(3);
  const css = readFileSync('src/styles/feedback.css', 'utf8');
  expect(css).toContain('env(safe-area-inset-bottom');
  expect(css).toMatch(/@media print[^}]*\.feedback-card[^}]*display:\s*none/);
});
