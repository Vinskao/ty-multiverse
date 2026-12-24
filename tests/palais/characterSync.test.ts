import { expect, it, vi } from 'vitest';
import { syncCharacters } from '../../src/services/server/characterSync';

const authUrl = 'http://gateway/tymg/auth/admin', sheetUrl = 'https://script.google.com/x/exec';
const ask = (body: unknown, authorization?: string) => new Request('https://tymultiverse.cc/api/sync-characters', {
  method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(authorization ? { Authorization: authorization } : {}) },
});
const answers = (auth: Response, sheet = new Response('ok')) => vi.fn(async (url: any) => (String(url) === authUrl ? auth : sheet));
const people = [{ name: 'Maya' }, { name: 'Chin' }];

// 2026-12-24: anyone could write to the founder's sheet through this address.
it('turns a visitor away before anything is asked of the sheet or the sign-in service', async () => {
  const fetcher = answers(new Response('{}'));
  expect((await syncCharacters(ask(people), { authUrl, sheetUrl, fetcher })).status).toBe(401);
  expect(fetcher).not.toHaveBeenCalled();
});

it.each([401, 403])('passes on %i when the account is not an administrator, and never reaches the sheet', async status => {
  const fetcher = answers(new Response('', { status }));
  expect((await syncCharacters(ask(people, 'Bearer member'), { authUrl, sheetUrl, fetcher })).status).toBe(status);
  expect(fetcher.mock.calls.map(call => call[0])).toEqual([authUrl]);
});

it('refuses when the sign-in service cannot be reached or is not configured', async () => {
  const fetcher = vi.fn().mockRejectedValue(new Error('down'));
  expect((await syncCharacters(ask(people, 'Bearer a'), { authUrl, sheetUrl, fetcher })).status).toBe(502);
  expect((await syncCharacters(ask(people, 'Bearer a'), { authUrl: undefined, sheetUrl, fetcher })).status).toBe(503);
});

it('sends the characters for an administrator, without passing the sign-in on to Google', async () => {
  const fetcher = answers(new Response('{}'));
  const answer = await syncCharacters(ask(people, 'Bearer admin'), { authUrl, sheetUrl, fetcher });
  expect(answer.status).toBe(200);
  expect(await answer.json()).toMatchObject({ success: true, characterCount: 2 });
  const [url, init] = fetcher.mock.calls[1] as any;
  expect(url).toBe(sheetUrl);
  expect(JSON.parse(init.body)).toEqual(people);
  expect(JSON.stringify(init.headers)).not.toContain('admin');
});

it.each([['not json'], [{}], [[]], [['Maya']]])('refuses a body that is not a list of characters: %j', async body => {
  const fetcher = answers(new Response('{}'));
  expect((await syncCharacters(ask(body, 'Bearer admin'), { authUrl, sheetUrl, fetcher })).status).toBe(400);
  expect(fetcher.mock.calls.some(call => call[0] === sheetUrl)).toBe(false);
});

it('says that the sheet failed without giving its address away', async () => {
  const answer = await syncCharacters(ask(people, 'Bearer admin'), { authUrl, sheetUrl, fetcher: answers(new Response('{}'), new Response('boom', { status: 500 })) });
  expect(answer.status).toBe(502);
  expect(await answer.text()).not.toContain('script.google');
});
