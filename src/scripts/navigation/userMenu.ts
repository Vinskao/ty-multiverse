/** The menu behind the account name: my running maps, account settings, sign out. Bound once; the bar is replaced on page changes. */
export function initUserMenu(doc: Document = document): void {
  const root = doc.documentElement;
  if (root.dataset.userMenuBound) return;
  root.dataset.userMenuBound = 'true';
  const parts = () => [...doc.querySelectorAll<HTMLElement>('.nav-auth')].map(box => ({ box, button: box.querySelector<HTMLElement>('[data-auth-user-name]'), menu: box.parentElement?.querySelector<HTMLElement>('[data-user-menu]') ?? null }));
  const set = (button: HTMLElement | null, menu: HTMLElement | null, open: boolean) => {
    if (menu) menu.hidden = !open;
    button?.setAttribute('aria-expanded', String(open));
  };
  doc.addEventListener('click', event => {
    const target = event.target as Element;
    for (const { box, button, menu } of parts()) {
      if (target.closest('[data-user-menu-logout]') && menu?.contains(target)) box.querySelector<HTMLElement>('[data-auth-logout]')?.click();
      set(button, menu, Boolean(button?.contains(target)) && Boolean(menu?.hidden));
    }
  });
  doc.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    for (const { button, menu } of parts()) if (menu && !menu.hidden) { set(button, menu, false); button?.focus(); }
  });
}
