import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../../src/pages/api/market/notifications';

afterEach(() => vi.unstubAllGlobals());

describe('notifications proxy', () => {
  it('forwards since, so a new browser sees only messages from its first visit on', async () => {
    const calls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => { calls.push(url); return new Response('{"notifications":[]}'); }));
    const url = new URL('https://x/api/market/notifications?limit=100&since=2026-12-12T01%3A00%3A00.000Z');
    await GET({ request: new Request(url), url } as any);
    expect(calls[0]).toContain('limit=100');
    expect(calls[0]).toContain('since=2026-12-12T01%3A00%3A00.000Z');
  });

  it('drops a since that is not a time', async () => {
    const calls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => { calls.push(url); return new Response('{}'); }));
    const url = new URL('https://x/api/market/notifications?since=abc%26limit%3D999');
    await GET({ request: new Request(url), url } as any);
    expect(calls[0]).not.toContain('since');
  });
});
