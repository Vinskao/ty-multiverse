import { afterEach, expect, it, vi } from 'vitest';
import { loadGreetingNames, loadGreetings, shouldRemind } from '../../src/scripts/qabot/greetings';

afterEach(() => vi.unstubAllGlobals());

const reply = (body: unknown, ok = true) => vi.fn(async () => ({ ok, json: async () => body }));

it('reads one character lines once per language', async () => {
  const fetcher = reply({ welcome: ['嗨'], saucy: ['還在嗎'] });
  vi.stubGlobal('fetch', fetcher);
  expect(await loadGreetings('/maya-sawa', 'Maya', 'chinese')).toEqual({ welcome: ['嗨'], saucy: ['還在嗎'] });
  await loadGreetings('/maya-sawa', 'Maya', 'chinese');
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('greets with a plain line when the server cannot answer, and tries again next time', async () => {
  vi.stubGlobal('fetch', reply({}, false));
  expect((await loadGreetings('/maya-sawa', 'Down', 'english')).welcome).toHaveLength(1);
  expect(await loadGreetingNames('/maya-sawa')).toBeNull();
  vi.stubGlobal('fetch', reply({ welcome: ['Hi'], saucy: [] }));
  expect((await loadGreetings('/maya-sawa', 'Down', 'english')).welcome).toEqual(['Hi']);
});

it('reminds only once, and only while the open chat is being looked at', () => {
  expect(shouldRemind({ loggedIn: true, sent: 0, chatOpen: true, pageVisible: true, thinking: false })).toBe(true);
  expect(shouldRemind({ loggedIn: true, sent: 1, chatOpen: true, pageVisible: true, thinking: false })).toBe(false);
  expect(shouldRemind({ loggedIn: true, sent: 0, chatOpen: false, pageVisible: true, thinking: false })).toBe(false);
  expect(shouldRemind({ loggedIn: true, sent: 0, chatOpen: true, pageVisible: false, thinking: false })).toBe(false);
});

it('never nudges a visitor who is not signed in', () => {
  expect(shouldRemind({ loggedIn: false, sent: 0, chatOpen: true, pageVisible: true, thinking: false })).toBe(false);
});
