import { afterEach, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createProblemDesk, DAY_LIMIT, problemMail } from '../../src/services/server/problemMail';
import { POST } from '../../src/pages/api/problem';
import type { Problem } from '../../src/scripts/notice/problem';

const problem: Problem = { kind: 'updating', page: '/stocks/', path: '/maya-sawa/qa/chat-history/:id', status: 500, code: 'ab8ebf4d', language: 'zh', width: 390, version: 'c5173ce6', at: Date.parse('2026-12-25T14:38:00Z') };
afterEach(() => vi.unstubAllEnvs());

it('writes a mail that says what to look for', () => {
  const { subject, text } = problemMail(problem, true, problem.at + 5_000);
  expect(subject).toBe('[網站問題] 服務更新中｜/stocks/');
  for (const part of ['https://tymultiverse.cc/stocks/', '（500）', '22:38', 'ab8ebf4d', '手機', '服務已經正常', 'c5173ce6']) expect(text).toContain(part);
  expect(problemMail({ ...problem, status: 0, code: undefined }, false).text).toContain('沒有回應');
});

it('sends one mail for one outage, another for another problem, and the same again after half an hour', async () => {
  let now = 0; const send = vi.fn(async () => {}); const desk = createProblemDesk(send, () => now);
  expect(await desk(problem, false)).toBe('sent');
  expect(await desk({ ...problem, kind: 'slow', page: '/' }, false)).toBe('known');
  expect(await desk({ ...problem, kind: 'broken' }, true)).toBe('sent');
  now = 31 * 60_000;
  expect(await desk(problem, false)).toBe('sent');
  expect(send).toHaveBeenCalledTimes(3);
});

it('cannot flood the inbox, and a mail that failed does not count', async () => {
  const send = vi.fn(async () => {}); const desk = createProblemDesk(send, () => 0);
  send.mockRejectedValueOnce(new Error('smtp'));
  await expect(desk(problem, true)).rejects.toThrow();
  for (let n = 0; n < DAY_LIMIT; n += 1) expect(await desk({ ...problem, kind: 'broken', path: `/api/${n}` }, true)).toBe('sent');
  expect(await desk({ ...problem, kind: 'broken', path: '/api/more' }, true)).toBe('full');
});

const call = (headers: Record<string, string>, body: unknown = problem) => POST({ request: new Request('http://localhost/api/problem', { method: 'POST', headers: { host: 'tymultiverse.cc', ...headers }, body: JSON.stringify(body) }) } as never) as Promise<Response>;
it('takes reports from our own pages only and says so when mail is not set up', async () => {
  vi.stubEnv('BRIEF_MAIL_SMTP_HOST', '');
  expect((await call({})).status).toBe(403);
  expect((await call({ origin: 'https://evil.example', 'x-forwarded-host': 'tymultiverse.cc' })).status).toBe(403);
  const own = { origin: 'https://tymultiverse.cc', 'x-forwarded-host': 'tymultiverse.cc' };
  expect((await call(own, { ...problem, kind: 'x' })).status).toBe(400);
  expect((await call(own)).status).toBe(503);
});

it('gets the mail account in every deployment', () => {
  for (const file of ['Jenkinsfile', 'k8s/deployment.yaml']) for (const name of ['SMTP_HOST', 'SMTP_USERNAME', 'SMTP_PASSWORD', 'FROM'])
    expect(readFileSync(file, 'utf8'), `${file} ${name}`).toContain(`BRIEF_MAIL_${name}`);
  const patch = /'(\{"spec":\{"template":\{"spec":\{"containers":\[\{"name":"ty-multiverse-frontend","env".*\})'/.exec(readFileSync('Jenkinsfile', 'utf8'))![1];
  expect(JSON.parse(patch).spec.template.spec.containers[0].env).toHaveLength(7);
});
