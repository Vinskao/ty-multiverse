import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// 2026-12-24, founder's decision: pages no link led to. The ZIP download of /wildland lives on in /palais/group.
it.each(['pages/wildland.astro', 'pages/people-management.astro', 'pages/runpod-cost.astro', 'pages/api/runpod/cost.ts'])('%s stays removed', file => {
  expect(existsSync(`src/${file}`)).toBe(false);
});

it('gives the browser no way to delete every character', () => {
  expect(readFileSync('src/services/api/peopleService.ts', 'utf8')).not.toContain('/people/delete-all');
});
