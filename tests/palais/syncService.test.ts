import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { syncService } from '../../src/services/api/syncService';

beforeEach(() => vi.stubGlobal('localStorage', { getItem: (key: string) => (key === 'token' ? 'abc' : null) }));
afterEach(() => vi.unstubAllGlobals());

it('sends the sign-in along', async () => {
  const fetcher = vi.fn(async () => Response.json({ success: true, characterCount: 1 }));
  vi.stubGlobal('fetch', fetcher);
  expect((await syncService.syncCharactersToGoogleAppsScript([{ name: 'Maya' }])).characterCount).toBe(1);
  expect((fetcher.mock.calls[0] as any)[1].headers.Authorization).toBe('Bearer abc');
});

it.each([[401, '請先重新登入'], [403, '只有管理員可以同步'], [502, '試算表']])('does not report success after a %i', async (status, words) => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ success: false }, { status })));
  await expect(syncService.syncCharactersToGoogleAppsScript([{ name: 'Maya' }])).rejects.toThrow(words);
});
