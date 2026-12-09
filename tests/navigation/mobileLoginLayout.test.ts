import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// 2026-12-01: on a phone the "登入" button jumped. The drawer put it and the Google popover in one wrapping row, and the
// popover went from display:none to a full row on :hover / :focus-within, which a tap triggers. The button moved
// 231px left and 96px down between touch-down and touch-up (measured in a 389px viewport), and iOS needed a second tap.
describe('mobile sign-in layout', () => {
  const css = readFileSync('src/styles/nav.css', 'utf8');
  const start = css.indexOf('@media (max-width: 49.99em) {');
  const mobile = css.slice(start, css.indexOf('/* 小螢幕手機版 RWD 樣式 */', start));

  it('does not reflow the drawer when the sign-in button is touched', () => {
    expect(start).toBeGreaterThan(-1);
    expect(mobile).not.toMatch(/\.nav-auth:(hover|focus-within)/);
    expect(mobile).toMatch(/\.nav-auth-popover\s*\{[^}]*display:\s*block[^}]*visibility:\s*visible[^}]*opacity:\s*1[^}]*pointer-events:\s*auto/);
  });

  it('still hides the Google sign-in row once the user is signed in', () => {
    expect(mobile).toMatch(/\.nav-auth\[data-auth-logged-in="true"\]\s+\.nav-auth-popover\s*\{[^}]*display:\s*none/);
  });

  it('shows a compact, accessible Google icon beside the mobile sign-in button', () => {
    const nav = readFileSync('src/components/Nav.astro', 'utf8');
    expect(nav).toContain('class="nav-google-label"');
    expect(mobile).toMatch(/\.nav-google-label\s*\{[^}]*position:\s*absolute/);
    expect(mobile).toMatch(/\.nav-auth-popover a\s*\{[^}]*min-width:\s*2\.75rem;[^}]*min-height:\s*2\.75rem/);
  });

  it('lifts the sign-in button on hover only where a real pointer exists, not on a sticky touch hover', () => {
    expect(css).toMatch(/@media\s*\(hover:\s*hover\)\s*\{[^}]*\.nav-auth \.nav-auth-trigger\.link:hover\s*\{[^}]*transform:\s*translateY\(-1px\)/);
    const base = css.slice(0, css.indexOf('@media (hover: hover)'));
    expect(base).not.toMatch(/\.nav-auth \.nav-auth-trigger\.link:hover\s*\{[^}]*transform/);
  });
});
