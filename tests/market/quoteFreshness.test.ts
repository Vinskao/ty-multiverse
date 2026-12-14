import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REFRESH_MS } from '../../src/scripts/market/trendTurn';

// Owner's limit: 20 minutes of delay on screen. Collection takes up to 11, so an open page must refetch within 5.
describe('open pages refresh market quotes by themselves', () => {
  it('refetches the turning-point card and the company events every five minutes', () => {
    expect(REFRESH_MS).toBe(300_000);
    expect(readFileSync('src/scripts/index.ts', 'utf8')).toMatch(/fetchMarketCompanyEvents\(\); \}, 300_000\)/);
  });
});

describe('holdings on an open page', () => {
  it('are refetched every five minutes', () => {
    expect(readFileSync('src/scripts/index.ts', 'utf8')).toContain('setInterval(fetchPortfolio, 300_000)');
  });
});
