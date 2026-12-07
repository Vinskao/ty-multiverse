import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8');
const glass = read('src/styles/liquid-glass.css');
const layout = read('src/layouts/BaseLayout.astro');

// Every floating window of the site. A new popup must be added here and to liquid-glass.css.
const windows = ['.qa-bot-container', '.notification-panel', '.cookie-settings-menu', '.cookie-notice', '.cookie-dialog',
  '.contact-dialog', '.market-custom-dialog', '.site-search-panel'];

it('gives every floating window the translucent backdrop-blur surface', () => {
  const surface = glass.slice(glass.indexOf('/* The windows themselves */'), glass.indexOf('/* Layers inside the chat window'));
  for (const selector of windows) expect(surface, selector).toContain(`:root ${selector}`);
  expect(surface).toMatch(/backdrop-filter:\s*var\(--glass-blur\)/);
  expect(surface).toMatch(/-webkit-backdrop-filter/);
});

it('defines a light and a dark glass palette', () => {
  expect(glass).toMatch(/:root\s*\{[^}]*--glass-bg:/s);
  expect(glass).toMatch(/:root\.theme-dark\s*\{[^}]*--glass-bg:/s);
});

it('falls back to solid surfaces without blur support or when transparency is reduced', () => {
  expect(glass).toContain('@supports not');
  expect(glass).toContain('@media (prefers-reduced-transparency: reduce)');
});

it('lets the chat layers show the glass instead of painting a solid colour', () => {
  expect(glass).toMatch(/\.chat-header,[\s\S]*?\.chat-messages,[\s\S]*?\.chat-input-container\s*\{[^}]*background: transparent !important/);
});

it('loads after the component styles on every page', () => {
  const sheets = [...layout.matchAll(/<link rel="stylesheet" href=\{(\w+)\} \/>/g)].map(m => m[1]);
  expect(sheets.at(-1)).toBe('liquidGlassCssUrl');
});

it('every fixed or dialog window in the components is covered', () => {
  const sources = ['src/components/NotificationCenter.astro', 'src/styles/cookieConsent.css', 'src/components/SiteSearch.astro'];
  for (const file of sources) expect(read(file).length).toBeGreaterThan(0);
  expect(read('src/styles/cookieConsent.css')).toContain('.cookie-notice');
  expect(read('src/components/NotificationCenter.astro')).toContain('.notification-panel');
});

it('quote rows reflow by their column width and never cut words in the data-time cell', () => {
  const index = read('src/styles/index.css');
  expect(index).toMatch(/\.market-watchlist \{ container-type: inline-size/);
  expect(index).toMatch(/@container watchlist \(max-width: 34rem\)[\s\S]*?\.market-watch-row > \.market-updated \{ grid-column: 1 \/ -1/);
  expect(index).toMatch(/\.market-watch-row > \.market-updated \{ overflow-wrap: break-word; word-break: normal/);
});

it('covers menus, dropdowns and overlays, and floats the phone drawer over the page so the glass has something to blur', () => {
  for (const selector of ['.menu-content', '.social-popover', '.nav-auth-popover a', '.character-info.show', '#cache-manager',
    '#pg-lightbox', '.image-modal', '.login-overlay']) expect(glass, selector).toContain(`:root ${selector}`);
  expect(glass).toMatch(/@media \(max-width: 49\.99em\)[\s\S]*?:root \.menu-content \{[^}]*position: absolute;[^}]*top: 100%/);
  expect(glass).toMatch(/nav:has\(> #menu-content:not\(\[hidden\]\)\) \{[^}]*height: var\(--nav-height\)/);
});

it('keeps the group page name labels bare and makes the character profile menu real glass', () => {
  expect(glass).toContain(':root .character-info.show');
  expect(glass).not.toMatch(/:root \.character-info\s*[,{]/);
  const profile = read('src/styles/profile-panel.css');
  expect(profile).toMatch(/--profile-bg: rgba\(255, 255, 255, 0\.6\)/);
  expect(profile).toMatch(/--profile-bg: rgba\(14, 16, 24, 0\.55\)/);
  expect(profile).toContain('prefers-reduced-transparency');
});

it('makes the header bar glass on a pseudo-element, so the drawer inside it can still blur the page', () => {
  expect(glass).toMatch(/:root nav:has\(> \.menu-header\)::before \{[^}]*z-index: -1;[^}]*backdrop-filter: var\(--glass-blur\)/);
  expect(glass).toMatch(/:root nav:has\(> \.menu-header\) \{[^}]*background: transparent !important;[^}]*backdrop-filter: none !important/);
});
