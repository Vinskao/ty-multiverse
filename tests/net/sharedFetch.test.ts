import { expect, it, vi } from 'vitest';
import { createSharedFetch } from '../../src/scripts/net/sharedFetch';

it('lets every caller read the same response body independently', async () => {
  const request = vi.fn(async () => new Response(JSON.stringify({ n: 1 }), { status: 200, headers: { 'Content-Type': 'application/json' } })) as unknown as typeof fetch;
  const shared = createSharedFetch(0, request);
  const [a, b] = await Promise.all([shared('/x'), shared('/x')]);
  expect(await a.json()).toEqual({ n: 1 });
  expect(await b.json()).toEqual({ n: 1 });
  expect(a.status).toBe(200);
  expect(request).toHaveBeenCalledTimes(1);
});

it('does not share failures or different urls', async () => {
  const request = vi.fn(async (url: RequestInfo | URL) => String(url) === '/bad' ? Promise.reject(new Error('down')) : new Response('ok')) as unknown as typeof fetch;
  const shared = createSharedFetch(1000, request);
  await expect(shared('/bad')).rejects.toThrow('down');
  await expect(shared('/bad')).rejects.toThrow('down');
  await shared('/a'); await shared('/b');
  expect(request).toHaveBeenCalledTimes(4);
});

it('never hands a signed-in answer to a visitor', async () => {
  const request = vi.fn(async (_: RequestInfo | URL, init?: RequestInit) => new Response(new Headers(init?.headers).get('Authorization') ?? 'visitor')) as unknown as typeof fetch;
  const shared = createSharedFetch(1000, request);
  const [mine, theirs, again] = await Promise.all([shared('/x', { Authorization: 'Bearer a' }), shared('/x', {}), shared('/x', { Authorization: 'Bearer a' })]);
  expect(await mine.text()).toBe('Bearer a');
  expect(await theirs.text()).toBe('visitor');
  expect(await again.text()).toBe('Bearer a');
  expect(request).toHaveBeenCalledTimes(2);
});
