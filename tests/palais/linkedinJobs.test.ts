import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('gives both headings the size of the other headings in the panel', () => {
  const headings = readFileSync('src/components/LinkedInJobsPanel.astro', 'utf8').match(/<h3[^>]*>/g)!;
  expect(headings).toHaveLength(2);
  for (const heading of headings) expect(heading).toMatch(/class="aiv-sub[ "]/);
});

it('places the job review directly under social metrics', () => {
  const panel = readFileSync('src/components/AiVisibilityPanel.astro', 'utf8');
  expect(panel).toMatch(/id="ai-visibility-social-note"[^]*?<\/div>\s*<LinkedInJobsPanel \/>/);
});
