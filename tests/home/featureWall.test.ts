import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import rows from '../../src/storages/featureWall.json';
import dict from '../../src/storages/literalEn.json';

// /stocks/ and /macro/ render index.astro with one zone, so their sections are in the same markup.
const home = readFileSync('src/pages/index.astro', 'utf8') + ['SemiconductorBenchmark', 'MarketBrief', 'MarketHeat', 'Briefing', 'PortfolioPreview']
  .map((name) => readFileSync(`src/components/${name}.astro`, 'utf8')).join('');

describe('home feature wall', () => {
  it('has three rows of tiles', () => {
    expect(rows).toHaveLength(3);
    rows.forEach((row) => expect(row.length).toBeGreaterThanOrEqual(5));
  });
  it('shows only trading-product features, never the character world', () => {
    for (const item of rows.flat()) expect(item.href).not.toMatch(/palais|wildland|about|contact|ai-usage/);
  });
  it('every tile opens a page or a section that exists, with English text', () => {
    for (const item of rows.flat()) {
      const [path, hash] = item.href.split('#');
      if (hash) expect(home, item.href).toContain(`id="${hash}"`);
      else {
        const page = path.replace(/^\/|\/$/g, '');
        expect(existsSync(`src/pages/${page}.astro`) || existsSync(`src/pages/${page}/index.astro`), item.href).toBe(true);
      }
      if ('image' in item) expect(existsSync(`public${item.image}`), item.image as string).toBe(true);
      for (const text of [item.title, item.tag]) if (/[一-鿿]/.test(text)) expect((dict as Record<string, string>)[text], text).toBeTruthy();
    }
  });
});
