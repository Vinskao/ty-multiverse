import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const page = (path: string) => readFileSync(`src/pages/${path}`, 'utf8');

describe('public research journey', () => {
  it('offers a search and a source-backed example before the topic rankings', () => {
    const home = page('index.astro');
    expect(home).toMatch(/id="home-hero-search"[\s\S]+benchmark=2330#benchmark-overview[\s\S]+home-topic-ranking/);
  });

  it('puts the dedicated report search and macro logic ahead of their supporting charts', () => {
    const home = page('index.astro');
    expect(home).toMatch(/id="market-report-search"[\s\S]+view === 'reports' && <SemiconductorBenchmark/);
    expect(home).toMatch(/id="macro-chains"[\s\S]+view === 'macro' && <section id="macro-leverage"/);
  });

  it('offers symbol search above the stock watchlist and recognizes market articles', () => {
    expect(page('index.astro')).toMatch(/data-site-search-trigger[\s\S]+id="market-watchlist"/);
    expect(page('work.astro')).toContain('isDailyReading(row)');
    expect(page('work/[...slug].astro')).toContain('/macro/#macro-chains');
  });
});
