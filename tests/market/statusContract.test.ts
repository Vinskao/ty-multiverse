/** The same sample the maya-sawa tests hold the backend to (maya-sawa/contracts/market-status.json). */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pickHeat, type HeatStatus } from '../../src/scripts/market/marketHeat';

const sample = JSON.parse(readFileSync(resolve(process.cwd(), 'tests/fixtures/contracts/market-status.json'), 'utf8')) as HeatStatus;

describe('market status shared with the backend', () => {
  it.each(['zh', 'en'] as const)('shows one linked row per market in %s', (lang) => {
    const heat = pickHeat(sample, lang)!;
    expect(heat.level).toBe('alert');
    expect(heat.dir).toBe('down');
    expect(heat.rows.map((row) => row.group)).toEqual(['tw', 'us']);
    expect(heat.rows.flatMap((row) => row.parts)).toEqual(sample.items!.map((item) => ({ text: item[lang], href: item.href })));
    expect(heat.footnote).toContain(sample.asOf!);
  });
});
