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

it('is about every place applications go to; LinkedIn is only the notices waiting for review', () => {
  const panel = readFileSync('src/components/LinkedInJobsPanel.astro', 'utf8').replace(/\r\n/g, '\n');
  expect(panel).toMatch(/<h3 id="linkedin-jobs-heading"[^>]*>職缺與投遞<\/h3>/);
  expect(panel.indexOf('data-applications')).toBeLessThan(panel.indexOf('等你審核的 LinkedIn 通知'));
  expect(panel).toContain('review.hidden = !jobs.length');
});
