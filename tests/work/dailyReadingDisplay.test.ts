import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('daily reading article', () => {
  it('does not repeat the truncated generated summary above the full article', () => {
    const page = readFileSync('src/pages/work/[...slug].astro', 'utf8');
    expect(page).toContain('const marketReading = article && isDailyReading({ id: slug, tags: article.tags })');
    expect(page).toContain('!marketReading && <p class="knowledge-intro">{article.description}</p>');
  });
});
