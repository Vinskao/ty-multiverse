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

// 2026-12-23: a legend only helps reading the diagram, so it starts closed and leaves the space to the diagram.
it('keeps every legend line inside one closed fold', () => {
  const page = readFileSync('src/components/SemiconductorBenchmark.astro', 'utf8');
  const fold = page.match(/<details class="benchmark-key">[\s\S]*?<\/details>/)![0];
  expect(fold).toContain('<summary>圖例</summary>');
  expect(fold).toContain('benchmark-legend');
  expect(fold).toContain('benchmark-icons');
  expect(page.replace(fold, '')).not.toMatch(/class="benchmark-(legend|icons)"/);
});
