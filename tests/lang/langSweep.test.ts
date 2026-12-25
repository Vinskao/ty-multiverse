import { describe, expect, it } from 'vitest';
import { chineseName, isForeign, pickPages } from '../../scripts/lang-sweep.mjs';

// The daily live check (scripts/lang-sweep.mjs, .github/workflows/language-check.yml).
describe('which pages the live check opens', () => {
  it('finds every page on its own, and one page of each kind that has many', () => {
    const pages = pickPages(['/', '/work/a/', '/work/b', '/tools/cards/x/2026-12-24', '/tools/cards/y', '/brand-new'], ['index.astro', 'learn.astro', 'tools\\index.astro', 'brand-new/index.astro', 'work/[slug].astro', 'palais/party.astro', '404.astro', 'llms.txt.ts', 'partials/market-brief.astro']);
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

describe('company names in English mode', () => {
  const names = new Set(['光寶科', '台積電']);
  it('counts a Chinese name only when the company has an official English one', () => {
    for (const text of ['光寶科', '2301 光寶科', '光寶科 · Stock', '小型台積電期貨01 · Futures']) expect(chineseName(text, names)).toBe(true);
    for (const text of ['2301 LTC', '某公司 · Stock', '光寶科法說會重點整理', '光寶科 2026 法說摘要（Fugle）']) expect(chineseName(text, names)).toBe(false);
  });
});
