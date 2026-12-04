import { expect, it, vi } from 'vitest';
import { shareInFlight } from '../../src/scripts/net/shareInFlight';

it('runs one task for concurrent callers with the same key', async () => {
  const task = vi.fn(async () => 'x');
  const share = shareInFlight(0);
  const [a, b, c] = await Promise.all([share('k', task), share('k', task), share('k', task)]);
  expect([a, b, c]).toEqual(['x', 'x', 'x']);
  expect(task).toHaveBeenCalledTimes(1);
});

it('keeps different keys apart and runs again once settled', async () => {
  const task = vi.fn(async () => 'x');
  const share = shareInFlight(0);
  await Promise.all([share('a', task), share('b', task)]);
  expect(task).toHaveBeenCalledTimes(2);
  await share('a', task);
  expect(task).toHaveBeenCalledTimes(3);
});

it('reuses a fresh result within the ttl, then refetches', async () => {
  let now = 1000;
  const task = vi.fn(async () => now);
  const share = shareInFlight(2000, () => now);
  expect(await share('k', task)).toBe(1000);
  now = 2500;
  expect(await share('k', task)).toBe(1000);
  now = 3500;
  expect(await share('k', task)).toBe(3500);
});

it('does not cache failures', async () => {
  const task = vi.fn().mockRejectedValueOnce(new Error('no')).mockResolvedValueOnce('ok');
  const share = shareInFlight(5000);
  await expect(share('k', task)).rejects.toThrow('no');
  expect(await share('k', task)).toBe('ok');
});
