import { expect, it, vi } from 'vitest';
import { createServerSnapshot } from '../../src/services/server/serverSnapshot';
import { GET as macroGet } from '../../src/pages/api/market/dashboard/macro/index';
import type { APIContext } from 'astro';

it('labels the saved futures quote as the last price in both languages', () => {
  const script = readFileSync('src/scripts/index.ts', 'utf8');
  const section = script.slice(script.indexOf('function renderTxfQuote'), script.indexOf('function renderMarketUsage'));
  expect(section).toContain("marketText('Last price', '最後價格')");
  expect(section).not.toContain("'10m'");
});

it('renders holdings before waiting for the industry map or opportunity ratings', () => {
  const source = readFileSync('src/scripts/index.ts', 'utf8');
  const dashboard = source.slice(source.indexOf('async function fetchMarketDashboard()'), source.indexOf('function marketEventLabel'));
  const holdings = dashboard.indexOf("renderDashboardRows('market-auto-list', marketAutoInstruments");
  expect(holdings).toBeGreaterThan(-1);
  expect(holdings).toBeLessThan(dashboard.indexOf('await loadAllIndustryGroups'));
  expect(holdings).toBeLessThan(dashboard.indexOf('await eligible'));
});

it('joins concurrent cold reads and reuses the fresh result', async () => {
  const load = vi.fn(async () => 'summary');
  const read = createServerSnapshot(load, { freshMs: 100, maxAgeMs: 500 });
  expect(await Promise.all([read(), read()])).toEqual(['summary', 'summary']);
  expect(await read()).toBe('summary');
  expect(load).toHaveBeenCalledTimes(1);
});

it('serves the last result during refresh, preserves it on failure, and stops serving expired data', async () => {
  let now = 0;
  const load = vi.fn<() => Promise<string>>()
    .mockResolvedValueOnce('previous')
    .mockRejectedValue(new Error('upstream unavailable'));
  const read = createServerSnapshot(load, { freshMs: 100, maxAgeMs: 500 }, () => now);
  expect(await read()).toBe('previous');
  now = 101;
  expect(await Promise.all([read(), read()])).toEqual(['previous', 'previous']);
  expect(load).toHaveBeenCalledTimes(2);
  now = 350;
  expect(await read()).toBe('previous');
  now = 501;
  await expect(read()).rejects.toThrow('upstream unavailable');
});

it('returns a refreshed snapshot and retries a cold failure', async () => {
  let now = 0;
  const load = vi.fn<() => Promise<string>>()
    .mockRejectedValueOnce(new Error('cold failure'))
    .mockResolvedValueOnce('first')
    .mockResolvedValueOnce('updated');
  const read = createServerSnapshot(load, { freshMs: 100, maxAgeMs: 500 }, () => now);
  await expect(read()).rejects.toThrow('cold failure');
  expect(await read()).toBe('first');
  now = 101;
  expect(await read()).toBe('first');
  await vi.waitFor(async () => expect(await read()).toBe('updated'));
});

it('keeps macro proxy snapshots separate and never caches an upstream error', async () => {
  const fetcher = vi.fn()
    .mockResolvedValueOnce(Response.json({ error: 'initializing' }, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ months: 12 }))
    .mockResolvedValueOnce(Response.json({ months: 60 }));
  vi.stubGlobal('fetch', fetcher);
  try {
    const read = (months: number) => macroGet({
      url: new URL(`https://example.test/api/market/dashboard/macro?historyMonths=${months}`),
    } as APIContext);
    expect((await read(12)).status).toBe(503);
    expect(await (await read(12)).json()).toEqual({ months: 12 });
    expect(await (await read(60)).json()).toEqual({ months: 60 });
    const cached = await read(12);
    expect(cached.headers.get('Cache-Control')).toBe('no-store');
    expect(await cached.json()).toEqual({ months: 12 });
    expect(fetcher).toHaveBeenCalledTimes(3);
  } finally {
    vi.unstubAllGlobals();
  }
});
import { readFileSync } from 'node:fs';
