import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// The privacy statement is two full texts, not a dictionary: a paragraph or a link added to one must be added to the other.
it('the privacy page says the same in both languages', () => {
  const [zh, en] = [...readFileSync('src/pages/privacy.astro', 'utf8').matchAll(/<article[^>]*>([\s\S]*?)<\/article>/g)].map((match) => match[1]);
  const shape = (html: string) => [...html.matchAll(/<(h1|h2|p|a href="[^"]*")/g)].map((match) => match[1]);
  expect(shape(en)).toEqual(shape(zh));
  expect(en).not.toMatch(/[\u3400-\u9fff]/);
});
