import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it, vi } from 'vitest';
import { goToAccount, setAccountSections } from '../../src/scripts/market/accountSections';

// Signed-out visitors saw an empty "Account Portfolio" (all "--") on the homepage (reported 2026-10-26).
it('hides account-only blocks until the visitor is signed in', () => {
    document.body.innerHTML = '<section id="a" data-account-only></section><div id="b" data-account-only></div><section id="public"></section>';
    setAccountSections(document, false);
    expect(document.getElementById('a')!.hidden).toBe(true);
    expect(document.getElementById('b')!.hidden).toBe(true);
    expect(document.getElementById('public')!.hidden).toBe(false);
    setAccountSections(document, true);
    expect(document.getElementById('a')!.hidden).toBe(false);
    expect(document.getElementById('b')!.hidden).toBe(false);
});

it('marks the portfolio card, allocation donuts and daily history as account-only and hidden in server HTML', () => {
    const home = readFileSync(resolve(process.cwd(), 'src/pages/index.astro'), 'utf8');
    expect(home).toMatch(/<section id="portfolio-section"[^>]*data-account-only[^>]*hidden/);
    expect(home).toMatch(/<div class="portfolio-donuts-fullwidth"[^>]*data-account-only[^>]*hidden/);
    expect(home).toMatch(/<section id="portfolio-history-section"[^>]*data-account-only[^>]*hidden/);
});

// 2026-12-28: 「到首頁看」 led to the top of the home page, because the zone was still hidden when the browser looked for it.
it('goes to the account zone once it is shown, and leaves a reader who has moved alone', () => {
    const visit = () => { document.body.innerHTML = '<section id="zone-account" data-account-only hidden></section>'; const zone = document.getElementById('zone-account')!; zone.scrollIntoView = vi.fn(); return zone; };
    location.hash = '#zone-account';
    let zone = visit();
    goToAccount();
    expect(zone.scrollIntoView).not.toHaveBeenCalled();
    setAccountSections(document, true); goToAccount(); goToAccount(true); goToAccount(true);
    expect(zone.scrollIntoView).toHaveBeenCalledTimes(2);
    zone = visit(); setAccountSections(document, true); goToAccount();
    window.dispatchEvent(new Event('wheel')); goToAccount(true);
    expect(zone.scrollIntoView).toHaveBeenCalledTimes(1);
    location.hash = ''; zone = visit(); setAccountSections(document, true); goToAccount(true);
    expect(zone.scrollIntoView).not.toHaveBeenCalled();
});
