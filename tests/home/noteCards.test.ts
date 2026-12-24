import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// 2026-12-24: one long summary made every row as tall as the tallest card and left a hole under each short one on the phone.
it('gives every row of article cards its own height', () => {
  expect(readFileSync('src/styles/grid.css', 'utf8')).not.toMatch(/grid-auto-rows:\s*1fr/);
});

it('lets a card fill its place, so cards beside each other end together and the grid gap is the only space', () => {
  const css = readFileSync('src/styles/index.css', 'utf8');
  expect(css).toMatch(/\.home-page \.gallery \.knowledge-note\s*\{[^}]*margin-top:0[^}]*height:100%[^}]*box-sizing:border-box/);
});
