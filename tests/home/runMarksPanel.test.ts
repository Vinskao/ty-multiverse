import { describe, expect, it, vi } from 'vitest';
import type { RunRoute } from '../../src/scripts/home/runFlyover';
import { initRunFlyover } from '../../src/scripts/home/runFlyoverPanel';

const d = Array.from({ length: 1201 }, (_, i) => i * 10);
const route: RunRoute = { id: 'a', day: '2026-01-02', km: 12, seconds: 4800, ascentM: null,
  segments: [{ d, t: d.map(m => m * 0.4), lon: d.map(m => 20 + m / 1e5), lat: d.map(() => 10), alt: d.map(() => null), hr: d.map(() => null) }] };
const best = [{ key: 'fastest10kPace', value: 400, day: '2026-01-02' }];

/** Shows one run by its address; `listed`: it is one of the founder's own. */
async function shown(listed: boolean) {
  document.body.innerHTML = '<section data-run-flyover data-rf-only="a"><p data-rf-status></p><div data-rf-cards></div></section>';
  const asked: string[] = [];
  const fetcher = async (url: string) => {
    asked.push(url.split('/health-data/')[1]);
    const { segments, ...summary } = route;
    return { ok: true, json: async () => ({ data: url.endsWith('/routes') ? (listed ? [summary] : []) : url.endsWith('/summary') ? { records: { prs: best } } : route }) };
  };
  const mark = vi.fn();
  initRunFlyover(document, 'https://x/tymb', { fetch: fetcher as any, lang: () => 'zh', onLang: () => {}, calm: () => true, roads: async marks => marks,
    map: async () => ({ show: vi.fn(), overview: vi.fn(), destroy: vi.fn(), mark }) });
  await vi.waitFor(() => expect(mark).toHaveBeenCalled());
  return { asked, records: mark.mock.calls[0][0].filter((m: any) => m.record).length, kinds: mark.mock.calls[0][0].map((m: any) => m.kind) };
}

describe('medals on the map', () => {
  it('gives the founder’s run its record', async () => {
    expect(await shown(true)).toMatchObject({ records: 1, kinds: ['1k', 'split', '5k', 'split', 'whole'] });
  });
  it('never compares somebody else’s run with the founder’s records', async () => {
    const { asked, records } = await shown(false);
    expect(records).toBe(0);
    expect(asked).not.toContain('summary');
  });
});
