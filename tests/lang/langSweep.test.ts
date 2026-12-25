import { describe, expect, it } from 'vitest';
import { isForeign, pickPages } from '../../scripts/lang-sweep.mjs';

// The daily live check (scripts/lang-sweep.mjs, .github/workflows/language-check.yml).
describe('which pages the live check opens', () => {
  it('finds every page on its own, and one page of each kind that has many', () => {
    const pages = pickPages(['/', '/work/a/', '/work/b', '/tools/cards/x/2026-12-24', '/tools/cards/y', '/brand-new'], ['index.astro', 'learn.astro', 'tools\\index.astro', 'brand-new/index.astro', 'work/[slug].astro', 'palais/party.astro', '404.astro', 'llms.txt.ts']);
    expect(pages).toEqual(['/', '/learn', '/tools', '/brand-new', '/work/a', '/tools/cards/x/2026-12-24', '/404-check']);
  });
});

describe('what counts as the other language', () => {
  it('any Chinese in English mode', () => { expect(isForeign('Revision 37 · 版本', 'en')).toBe(true); expect(isForeign('Revision 37', 'en')).toBe(false); });
  it('an English sentence in Chinese mode, but not a name, an address or a line in capitals', () => {
    expect(isForeign('Loading portfolio history now', 'zh')).toBe(true);
    for (const text of ['TY Multiverse', 'postmaster@tymultiverse.cc', 'GET /api/market/x', 'TY MULTIVERSE / CONTACT US', '讀取 Portfolio history data feed']) expect(isForeign(text, 'zh')).toBe(false);
  });
});
