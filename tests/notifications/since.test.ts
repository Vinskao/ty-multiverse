import { describe, it, expect, vi } from 'vitest';
import { notificationsSince } from '../../src/scripts/notifications/since';
import { collectNotifications } from '../../src/scripts/notifications/center';

const memory = (initial: Record<string, string> = {}) => {
  const data = { ...initial };
  return { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; }, key: (i: number) => Object.keys(data)[i] ?? null, get length() { return Object.keys(data).length; } } as Storage;
};

describe('a new visitor only sees messages from when they started using the site', () => {
  const now = new Date('2026-12-01T10:00:00Z');

  it('stamps the first visit and keeps that moment afterwards', () => {
    const storage = memory();
    expect(notificationsSince(storage, now)).toBe('2026-12-01T10:00:00.000Z');
    expect(notificationsSince(storage, new Date('2026-12-05T00:00:00Z'))).toBe('2026-12-01T10:00:00.000Z');
  });

  it('does not hide history from a visitor who already used the bell before this rule existed', () => {
    const storage = memory({ 'tym:notifications:read:alice': '["routine:3"]' });
    expect(notificationsSince(storage, now)).toBeNull();
    expect(notificationsSince(storage, new Date('2026-12-05T00:00:00Z'))).toBeNull();
  });

  it('asks the server for messages since then', async () => {
    const request = vi.fn(async () => new Response(JSON.stringify({ notifications: [] }), { status: 200 }));
    await collectNotifications({ token: null, username: '', lang: 'zh', request: request as any, getDiary: async () => ({ pending: false }), since: '2026-12-01T10:00:00.000Z' });
    expect((request.mock.calls[0] as any[])[0]).toContain('since=2026-12-01T10%3A00%3A00.000Z');
    await collectNotifications({ token: null, username: '', lang: 'zh', request: request as any, getDiary: async () => ({ pending: false }), since: null });
    expect((request.mock.calls[1] as any[])[0]).not.toContain('since');
  });
});
