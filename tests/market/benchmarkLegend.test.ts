import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('explains the diagram with an icon legend and both comparison thresholds', () => {
  const page = readFileSync('src/components/SemiconductorBenchmark.astro', 'utf8');
  expect(page).toContain('class="benchmark-icons"');
  expect(page).toContain('benchmark-icon--compare');
  expect(page).toContain('≥10');
  expect(page).toContain('≤−10');
  expect(page).not.toContain('用途：龍頭年報定出');
});
