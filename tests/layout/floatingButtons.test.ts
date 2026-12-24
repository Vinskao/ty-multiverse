import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const chat = readFileSync('src/styles/qabot.css', 'utf8'), theme = readFileSync('src/styles/theme-toggle.css', 'utf8');
const rule = (css: string, start: string) => css.slice(css.indexOf(start), css.indexOf('}', css.indexOf(start)));

// 2026-12-24: only the chat button knew the iPhone's safe area, so the two round buttons stood at different heights.
it('puts the chat button and the theme button on one line, on every phone', () => {
  const left = rule(chat, '.qa-bot-toggle {'), right = rule(theme, 'body .theme-toggle {');
  expect(left).toContain('bottom: calc(var(--qa-dock-offset) + env(safe-area-inset-bottom, 0px))');
  expect(right).toContain('bottom: calc(var(--qa-dock-offset) + (var(--dock-size) - var(--theme-size)) / 2 + env(safe-area-inset-bottom, 0px))');
  expect(left).toContain('left: var(--dock-edge)');
  expect(right).toContain('right: var(--dock-edge)');
});

it('makes them the same size on the phone', () => {
  const phone = [...chat.matchAll(/:root\s*\{([^}]*)\}/g)].map(found => found[1]).find(block => block.includes('--qa-dock-offset: 20px'))!;
  expect(phone).toContain('--dock-size: 48px');
  expect(phone).toContain('--theme-size: 48px');
  expect(chat).toMatch(/\.qa-bot-toggle \.avatar-img-wrap \{ margin: 0; \}/);
});

// 2026-12-24: the theme button lay on top of the "Got it" button of the cookie notice.
it('steps aside while the cookie notice lies over the corners', () => {
  expect(theme).toMatch(/^body:has\(\.cookie-notice:not\(\[hidden\]\)\) \.theme-toggle \{\s*visibility: hidden;/m);
  expect(theme).toMatch(/@media \(max-width: 768px\) \{\s*body:has\(\.cookie-notice:not\(\[hidden\]\)\) \.qa-bot-toggle \{\s*visibility: hidden;/);
});

// The site's reset takes the browser's own centring away from <dialog>, and the page footer's rules reached the dialog's footer.
it('opens the cookie choices in the middle, with its last row on one line', () => {
  const css = readFileSync('src/styles/cookieConsent.css', 'utf8');
  expect(css).toMatch(/^\.cookie-dialog \{ margin:auto;/m);
  expect(css).toMatch(/\.cookie-dialog footer \{ flex-direction:row; margin:1\.2rem 0 0; padding:0;/);
});
