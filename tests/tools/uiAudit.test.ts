import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('keeps the layout check out of the reader statistics', () => {
  expect(readFileSync('scripts/ui-audit.mjs', 'utf8')).toMatch(/setBlockedURLs', \{ urls: \['\*\/api\/market\/track', '\*\/api\/market\/feedback'\] \}/);
});
