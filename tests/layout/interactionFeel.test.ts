import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');

it('glides to in-page anchors only when motion is allowed', () => {
  expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)\s*\{\s*html \{ scroll-behavior: smooth; \}/);
  expect(css).not.toMatch(/^html\s*\{[^}]*scroll-behavior:\s*smooth/m);
});

it('keeps anchored sections clear of the sticky nav and removes the tap delay', () => {
  expect(css).toContain('scroll-margin-top: 5.5rem');
  expect(css).toMatch(/touch-action: manipulation/);
});
