import { describe, it, expect, vi } from 'vitest';
import { visitStart } from '../../src/scripts/notifications/since';
import { collectNotifications } from '../../src/scripts/notifications/center';

const memory = (initial: Record<string, string> = {}) => {
  const data = { ...initial };
  return { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; }, key: (i: number) => Object.keys(data)[i] ?? null, get length() { return Object.keys(data).length; } } as Storage;
};

describe('a visitor only sees messages of this visit', () => {
  const now = new Date('2026-12-25T10:00:00Z');

  it('stamps the start of the visit and keeps it while the visit lasts', () => {
    const session = memory();
    expect(visitStart(session, now)).toBe('2026-12-25T10:00:00.000Z');
    expect(visitStart(session, new Date('2026-12-25T18:00:00Z'))).toBe('2026-12-25T10:00:00.000Z');
  });

  it('does not collect weeks of messages for somebody who comes back (84 unread on 2026-12-25)', () => {
    const forget = vi.spyOn(localStorage, 'removeItem');
    expect(visitStart(memory(), new Date('2026-12-26T09:00:00Z'))).toBe('2026-12-26T09:00:00.000Z');       // a new tab
    expect(forget).toHaveBeenCalledWith('tym:notifications:since');
    const open = memory(); visitStart(open, now);
    expect(visitStart(open, new Date('2026-12-27T09:00:00Z'))).toBe('2026-12-27T09:00:00.000Z');           // a tab left open for days
  });

  it('starts now when the stored time is unusable or storage is blocked', () => {
    expect(visitStart(memory({ 'tym:notifications:visit': 'soon' }), now)).toBe(now.toISOString());
    expect(visitStart(memory({ 'tym:notifications:visit': '2030-01-01T00:00:00Z' }), now)).toBe(now.toISOString());
    expect(visitStart({ getItem: () => { throw new Error('blocked'); } } as unknown as Storage, now)).toBe(now.toISOString());
  });

  it('asks the server for messages since then', async () => {
    const request = vi.fn(async () => new Response(JSON.stringify({ notifications: [] }), { status: 200 }));
    await collectNotifications({ token: null, username: '', lang: 'zh', request: request as any, getDiary: async () => ({ pending: false }), since: '2026-12-01T10:00:00.000Z' });
    expect((request.mock.calls[0] as any[])[0]).toContain('since=2026-12-01T10%3A00%3A00.000Z');
    await collectNotifications({ token: null, username: '', lang: 'zh', request: request as any, getDiary: async () => ({ pending: false }), since: null });
    expect((request.mock.calls[1] as any[])[0]).not.toContain('since');
  });
});
