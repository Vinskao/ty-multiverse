import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('loads the shared scrollbar rules on the site and standalone subscription pages', () => {
  const layout = readFileSync('src/layouts/BaseLayout.astro', 'utf8');
  const subscription = readFileSync('src/pages/api/market/subscriptions/[action].ts', 'utf8');

  expect(layout).toContain("../styles/scrollbars.css?url");
  expect(layout).toContain('href={scrollbarsCssUrl}');
  expect(subscription).toContain('styles/scrollbars.css?url');
  expect(subscription).toContain('href="${scrollbarsCssUrl}"');
});

it('hides viewport and nested scrollbars without changing overflow', () => {
  const css = readFileSync('src/styles/scrollbars.css', 'utf8');

  expect(css).toMatch(/\*\s*\{[^}]*scrollbar-width:\s*none\s*!important/);
  expect(css).toMatch(/\*::-webkit-scrollbar\s*\{[^}]*display:\s*none\s*!important/);
  expect(css).not.toMatch(/\boverflow(?:-[xy])?\s*:/);
});
