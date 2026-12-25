import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('mobile navigation layout', () => {
  const navCss = readFileSync('src/styles/nav.css', 'utf8');
  const cookieCss = readFileSync('src/styles/cookieConsent.css', 'utf8');

  it('floats the expanded menu under the header as a scrollable drawer', () => {
    const glass = readFileSync('src/styles/liquid-glass.css', 'utf8');
    expect(navCss).toMatch(/@media\s*\(max-width:\s*71\.99em\)\s*\{[\s\S]*?backdrop-filter:\s*none/);
    expect(navCss).toMatch(/\.menu-content\[hidden\]\s*\{\s*display:\s*none/);
    expect(glass).toMatch(/\.menu-content\s*\{[^}]*position:\s*absolute;[^}]*max-height:\s*calc\(100dvh - var\(--nav-height\)\);[^}]*overflow-y:\s*auto/);
  });

  it('keeps the signed-in name and sign-out button on the same row as the other controls', () => {
    expect(navCss).toMatch(/\.nav-auth\[data-auth-logged-in="true"\]\s*\{[^}]*flex:\s*1 1 0;[^}]*flex-wrap:\s*nowrap;[^}]*min-width:\s*5\.5rem/);
  });

  it('opens the social, account and settings menus as a row of the drawer, never over its links', () => {
    const phone = navCss.slice(navCss.indexOf('@media (max-width: 71.99em)'), navCss.indexOf('@media (max-width: 30em)'));
    for (const menu of ['.social-popover', '.nav-user-menu', '.menu-footer .cookie-settings-menu']) {
      const rule = phone.match(new RegExp(`${menu.replaceAll('.', '\\.')}\\s*\\{([^}]*)\\}`))![1];
      expect(rule).toContain('position: static');
      expect(rule).toContain('flex: 1 0 100%');
    }
  });

  it('uses two columns for mobile links without a large empty footer', () => {
    const mobile = navCss.split('/* 手機版 RWD 樣式 */')[1].split('/* 小螢幕手機版 RWD 樣式 */')[0];
    expect(mobile).toMatch(/\.nav-items\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
    expect(mobile).not.toMatch(/padding-bottom:\s*calc\(6\.5rem/);
  });

  it('anchors the cookie notice above the mobile safe area', () => {
    expect(cookieCss).toContain('bottom:max(.5rem,env(safe-area-inset-bottom))');
  });
});
