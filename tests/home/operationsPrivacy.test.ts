import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('shows public AI usage without exposing returning-reader statistics', () => {
  const home = readFileSync('src/pages/index.astro', 'utf8');
  const script = readFileSync('src/scripts/index.ts', 'utf8');
  expect(home).not.toContain('north-star-readout');
  expect(home).toContain('href="/ai-usage/"');
  expect(readFileSync('src/pages/ai-usage.astro', 'utf8')).not.toContain('/login');   // the footer sends visitors there
  expect(script).not.toContain('loadNorthStar');
});
