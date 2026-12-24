import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const page = readFileSync('src/pages/about.astro', 'utf8');
const css = readFileSync('src/styles/about.css', 'utf8');

// 2026-12-23: a small chevron in the top corner was easy to miss; the control sits under the card and says what it does.
it('puts a worded expand button under each experience card', () => {
  const summaries = page.match(/<summary class="job-header"[^>]*>/g)!;
  expect(summaries).toHaveLength(1);   // one job list since 1.21.0
  for (const tag of summaries) expect(tag).toMatch(/data-more=\{[^}]*"展開內容"[^}]*\}.*data-less=\{[^}]*"收合"/);
  expect(css).toMatch(/summary\.job-header::after \{[^}]*content: attr\(data-more\)[^}]*align-self: center/);
  expect(css).toMatch(/\[open\] > summary\.job-header::after \{[^}]*content: attr\(data-less\)/);
});

it('keeps the copy button in the top right corner, clear of the title', () => {
  expect(css).toMatch(/summary\.job-header \{[^}]*position: relative/);
  expect(css).toMatch(/summary\.job-header > \.copy-resume-btn \{[^}]*position: absolute[^}]*top: 0[^}]*right: 0/);
  expect(css).toMatch(/summary\.job-header > \.job-header-main \{[^}]*padding-inline-end/);
});
