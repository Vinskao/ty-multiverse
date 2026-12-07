import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('nav login button on mobile', () => {
  const css = readFileSync('src/styles/nav.css', 'utf8');
  const mobile = css.slice(css.indexOf('@media (max-width: 49.99em)'), css.indexOf('@media (max-width: 30em)'));

  it('is not left transparent with dark text by the generic mobile .link rule', () => {
    expect(mobile).toMatch(/\.link\.nav-auth-trigger\s*\{[^}]*background:\s*var\(--gray-100\)/);
    expect(mobile).toMatch(/\.link\.nav-auth-trigger\s*\{[^}]*color:\s*var\(--gray-999\)/);
  });

  it('keeps a long signed-in name on the first footer row by shrinking it', () => {
    expect(mobile).toMatch(/\.nav-auth\[data-auth-logged-in="true"\]\s*\{[^}]*flex:\s*1 1 0/);
    expect(mobile).toMatch(/\.nav-user-name\s*\{[^}]*text-overflow:\s*ellipsis/);
  });

  it('opens the sign-in popover inside the clipped drawer so the market banner cannot cover it', () => {
    expect(mobile).toMatch(/\.nav-auth-popover\s*\{[^}]*position:\s*static/);
    // Always shown while signed out: opening it on hover / focus reflowed the drawer under the finger.
    expect(mobile).toMatch(/\.nav-auth-popover\s*\{[^}]*visibility:\s*visible[^}]*pointer-events:\s*auto/);
    expect(mobile).toMatch(/\.nav-auth\[data-auth-logged-in="true"\] \.nav-auth-popover\s*\{\s*display:\s*none/);
  });
});
