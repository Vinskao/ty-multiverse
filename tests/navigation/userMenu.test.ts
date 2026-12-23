import { beforeEach, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { initUserMenu } from '../../src/scripts/navigation/userMenu';

beforeEach(() => {
  document.body.innerHTML = '<div class="nav-auth"><button data-auth-user-name aria-expanded="false">Ada</button><button data-auth-logout></button></div><div data-user-menu hidden><a href="#x">map</a><button data-user-menu-logout>out</button></div><p>page</p>';
  initUserMenu();
  initUserMenu();   // bound once although every page calls it
});
const name = () => document.querySelector('[data-auth-user-name]') as HTMLElement;
const menu = () => document.querySelector('[data-user-menu]') as HTMLElement;

it('opens on the account name and closes on a second press, elsewhere and Escape', () => {
  name().click();
  expect([menu().hidden, name().getAttribute('aria-expanded')]).toEqual([false, 'true']);
  name().click();
  expect(menu().hidden).toBe(true);
  name().click();
  document.querySelector('p')!.click();
  expect(menu().hidden).toBe(true);
  name().click();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect([menu().hidden, document.activeElement]).toEqual([true, name()]);
});

it('signs out with the existing sign-out button', () => {
  const out = vi.fn();
  document.querySelector('[data-auth-logout]')!.addEventListener('click', out);
  name().click();
  (document.querySelector('[data-user-menu-logout]') as HTMLElement).click();
  expect(out).toHaveBeenCalledTimes(1);
});

it('leads to the running maps from every page, also in the phone menu', () => {
  const nav = readFileSync('src/components/Nav.astro', 'utf8');
  expect(nav.match(/href="\/vitality"/g)).toHaveLength(2);
  expect(nav).toContain('nav-item-phone');
});
