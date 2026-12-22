import { afterEach, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { initRunFlyover } from '../../src/scripts/home/runFlyoverPanel';

afterEach(() => { document.dispatchEvent(new Event('astro:before-swap')); document.body.innerHTML = ''; vi.unstubAllGlobals(); });

it('reveals each run as a card and loads maps only near the viewport', async () => {
  let observer: any;
  vi.stubGlobal('IntersectionObserver', class {
    callback: any; constructor(callback: any) { this.callback = callback; observer = this; }
    observe() {} unobserve() {} disconnect() {}
  });
  document.body.innerHTML = '<section data-run-flyover><p data-rf-status></p><div data-rf-cards></div></section>';
  const segment = { d: [0, 100], t: [0, 30], lat: [25, 25.001], lon: [121, 121.001], alt: [0, 1], hr: [120, 120] };
  const runs = ['a', 'b'].map((id, i) => ({ id, day: `2026-12-${22 - i}`, km: 5, seconds: 1500, ascentM: 42 }));
  const fetcher = vi.fn(async (url: string) => ({ ok: true, json: async () => ({ data: url.endsWith('/routes') ? runs : { ...runs.find(r => url.endsWith(r.id)), segments: [segment] } }) }));
  const map = { show: vi.fn(), overview: vi.fn(), destroy: vi.fn() };
  initRunFlyover(document, '/api', { fetch: fetcher as any, lang: () => 'zh', onLang: () => {}, map: async () => map, calm: () => false });
  await vi.waitFor(() => expect(document.querySelectorAll('[data-rf-card]')).toHaveLength(2));
  expect(document.querySelector('select, input, [data-rf-play], [data-rf-speed]')).toBeNull();
  expect(fetcher).toHaveBeenCalledTimes(1);
  const cards = document.querySelectorAll('[data-rf-card]');
  observer.callback([{ target: cards[0], isIntersecting: true }]);
  await vi.waitFor(() => expect(map.overview).toHaveBeenCalled());
  expect(fetcher).toHaveBeenCalledTimes(2);
  observer.callback([{ target: cards[0], isIntersecting: false }]);
  expect(map.destroy).toHaveBeenCalledTimes(1);
});

it('keeps the activity section outside the skills disclosure and after the maintainer section', () => {
  const home = readFileSync('src/pages/index.astro', 'utf8');
  const maintainer = readFileSync('src/components/MaintainerExperience.astro', 'utf8');
  expect(home.indexOf('<HealthRecord />')).toBeGreaterThan(home.indexOf('<MaintainerExperience />'));
  expect(maintainer).not.toContain('<HealthRecord />');
});

it('ignores a route list arriving after navigation', async () => {
  document.body.innerHTML = '<section data-run-flyover><p data-rf-status></p><div data-rf-cards></div></section>';
  let respond!: (value: any) => void;
  const fetcher = vi.fn(() => new Promise(resolve => { respond = resolve; }));
  initRunFlyover(document, '/api', { fetch: fetcher as any, lang: () => 'zh', onLang: () => {}, map: vi.fn() as any, calm: () => true });
  document.dispatchEvent(new Event('astro:before-swap'));
  respond({ ok: true, json: async () => ({ data: [{ id: 'a', day: '2026-12-22', km: 5, seconds: 1500, ascentM: 0 }] }) });
  await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
  expect(document.querySelectorAll('[data-rf-card]')).toHaveLength(0);
});
