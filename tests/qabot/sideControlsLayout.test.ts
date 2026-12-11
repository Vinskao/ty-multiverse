import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const platform = readFileSync('src/components/QAPlatform.astro', 'utf8');
const styles = readFileSync('src/styles/qabot-flat.css', 'utf8');
const glass = readFileSync('src/styles/liquid-glass.css', 'utf8');

it('places the five actions on a separate vertical rail beside the conversation', () => {
  expect(platform).toMatch(/<\/div>\s*<\/div>\s*<div class="header-controls">/);
  expect(styles).toMatch(/\.qa-bot-container\.show\s*\{[^}]*display:\s*grid/);
  expect(styles).toMatch(/\.qa-bot-container > \.header-controls\s*\{[^}]*grid-column:\s*2[^}]*flex-direction:\s*column[^}]*justify-content:\s*flex-start/);
  expect(styles).toMatch(/--qa-ctl-size:\s*40px/);
});

it('keeps the composer outline on its wrapper and lets the text field shrink', () => {
  expect(glass).not.toMatch(/\.qa-bot-container \.chat-input\s*\{/);
  expect(styles).toMatch(/\.chat-input-container \.input-wrapper:focus-within\s*\{[^}]*border-color:\s*var\(--accent-regular\)/);
  expect(styles).toMatch(/\.chat-input-container \.chat-input\s*\{[^}]*min-width:\s*0[^}]*border:\s*0/);
});
