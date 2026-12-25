import { beforeEach, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { chatFailure, KINDS, plainPath, problemPayload, reportProblem, sendKept, wordsOf, type Problem } from '../../src/scripts/notice/problem';
import { DetailedApiError, getErrorMessage } from '../../src/services/core/apiError';

const problem: Problem = { kind: 'broken', page: '/stocks/', path: '/api/market/dashboard', status: 502, language: 'zh', width: 390, version: 'c5173ce6', at: 1_798_209_480_000 };
const reply = (status: number, body: object = {}) => vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
const kept = new Map<string, string>();
const useStorage = () => {
  kept.clear();
  vi.spyOn(localStorage, 'getItem').mockImplementation(key => kept.get(key) ?? null);
  vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => { kept.set(key, value); });
  vi.spyOn(localStorage, 'removeItem').mockImplementation(key => { kept.delete(key); });
};
beforeEach(useStorage);

it('never says who is reading: no query, no chat id, no unknown field', () => {
  expect(plainPath('/stocks/?token=secret&stock=2330')).toBe('/stocks/');
  expect(plainPath('https://tymultiverse.cc/maya-sawa/qa/chat-history/user_1793952875128_e32i227lrt9')).toBe('/maya-sawa/qa/chat-history/:id');
  expect(plainPath('/vitality/0f8fad5b-d9cb-469f-a165-70867728950e')).toBe('/vitality/:id');
  expect(problemPayload({ ...problem, email: 'a@b.c' })).toEqual(problem);
});

it('accepts only known kinds and shapes', () => {
  expect(problemPayload({ ...problem, code: 'ab8ebf4d' })?.code).toBe('ab8ebf4d');
  for (const bad of [null, 'x', { ...problem, kind: 'back' }, { ...problem, kind: 'odd' }, { ...problem, page: 'https://evil.example/' }, { ...problem, page: '/a\nBcc: x@y.z' },
    { ...problem, path: '/<b>' }, { ...problem, status: 1000 }, { ...problem, status: '502' }, { ...problem, code: 'zz' }, { ...problem, language: 'fr' }, { ...problem, version: 'a b' }, { ...problem, at: -1 }]) {
    expect(problemPayload(bad), JSON.stringify(bad)).toBeNull();
  }
});

it('has every sentence in both languages, and none shows an error number', () => {
  const zh = wordsOf(true), en = wordsOf(false);
  for (const kind of KINDS) { expect(zh.kinds[kind]).toMatch(/\p{Script=Han}/u); expect(en.kinds[kind]).not.toMatch(/\p{Script=Han}/u); }
  for (const text of [...Object.values(zh.chat), ...Object.values(zh.kinds)]) expect(text).not.toMatch(/errorId|伺服器內部錯誤|管理員員/);
});

it('says thank you only for what the server confirmed, and keeps the rest on the device', async () => {
  expect(await reportProblem(problem, reply(200, { outcome: 'sent' }))).toBe('sent');
  expect(await reportProblem(problem, reply(200, { outcome: 'known' }))).toBe('known');
  expect(await reportProblem(problem, reply(429))).toBe('full');
  expect(kept.size).toBe(0);
  expect(await reportProblem(problem, reply(503))).toBe('kept');
  expect(await reportProblem(problem, vi.fn(async () => { throw new TypeError('Failed to fetch'); }))).toBe('kept');
  const again = reply(200, { outcome: 'sent' });
  await sendKept(again, problem.at + 60_000);
  expect(again).toHaveBeenCalledOnce();
  expect(kept.size).toBe(0);
});

it('keeps a report that still cannot go out, and drops one older than a day', async () => {
  await reportProblem(problem, reply(503));
  await sendKept(reply(503), problem.at + 60_000);
  expect(kept.size).toBe(1);
  const late = reply(200);
  await sendKept(late, problem.at + 90_000_000);
  expect(late).not.toHaveBeenCalled();
  expect(kept.size).toBe(0);
});

it('turns the message of 2026-12-25 into a sentence a visitor understands', async () => {
  const raw = { detail: '伺服器內部錯誤，請將 errorId=ab8ebf4d 提供給管理員' };
  const error = new DetailedApiError({ status: 500, message: raw.detail, raw });
  expect(getErrorMessage(error)).toBe('服務暫時出了問題，請稍後再試。');
  expect(await chatFailure(error, 'history', '/x', true, reply(200, { ok: false }))).toEqual({ kind: 'updating', text: wordsOf(true).chat.waiting, failure: { path: '/x', status: 500, code: 'ab8ebf4d' } });
  expect((await chatFailure(error, 'history', '/x', true, reply(200, { ok: true }))).text).toBe(wordsOf(true).chat.history);
  expect((await chatFailure(new TypeError('Failed to fetch'), 'answer', '/x', false, vi.fn(async () => { throw new TypeError(); }))).kind).toBe('offline');
});

it('leaves an answer that is meant for the reader alone', async () => {
  const status = reply(200, { ok: true });
  const limit = await chatFailure(new Error('今天的次數用完了'), 'answer', '/x', true, status);
  expect(limit).toMatchObject({ text: '今天的次數用完了' });
  expect(limit.kind).toBeUndefined();
  expect((await chatFailure(new DetailedApiError({ status: 413, message: '太長了' }), 'answer', '/x', true, status)).kind).toBeUndefined();
  expect(status).not.toHaveBeenCalled();
});

it('stands in both layouts before anything that reads data, and the chat uses it', () => {
  for (const layout of ['BaseLayout', 'ToolLayout']) {
    const source = readFileSync(`src/layouts/${layout}.astro`, 'utf8');
    const body = source.slice(source.indexOf('<body'));
    expect(body.indexOf('<ServiceNotice />')).toBeGreaterThan(0);
    expect(body.indexOf('<ServiceNotice />')).toBeLessThan(body.search(/<main|<Nav/));
  }
  const chat = readFileSync('src/components/QABot.astro', 'utf8');
  expect(chat.match(/this\.explainFailure\(error/g)).toHaveLength(3);
  expect(chat).not.toContain('getErrorMessage');
});
