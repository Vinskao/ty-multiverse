// Checks that no top-bar control is cut off or overlaps its neighbour, signed out and signed in (admin: extra 皇宮 link,
// a long account name and a 99+ badge), at every width where the desktop bar shows. Browser zoom is the same as a narrower
// window. Usage: node scripts/nav-fit.mjs <base url>
import puppeteer from 'puppeteer-core';
const base = process.argv[2] || 'https://tymultiverse.cc';
const executablePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let failed = false;
await Promise.all(['zh', 'en'].map(async (lang) => {
  const browser = await puppeteer.launch({ executablePath, headless: true }); // one each: a background tab is paused
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 700 });
  await page.goto(`${base}/stocks/?lang=${lang}`, { waitUntil: 'domcontentloaded' });
  await new Promise((done) => setTimeout(done, 5000));
  for (const signedIn of [false, true]) {
    if (signedIn) await page.evaluate(() => {
      document.querySelectorAll('nav .admin-only').forEach((el) => { el.classList.remove('admin-only'); el.hidden = false; el.style.setProperty('display', 'list-item', 'important'); el.querySelector('a').style.display = 'inline-block'; });
      document.querySelectorAll('nav [data-auth-link]').forEach((el) => { el.hidden = true; el.style.display = 'none'; });
      document.querySelectorAll('nav [data-auth-user-name]').forEach((el) => { el.hidden = false; el.textContent = 'LongAccountName'; });
      document.querySelectorAll('nav [data-auth-logout]').forEach((el) => { el.hidden = false; });
      document.querySelectorAll('nav [data-auth-logged-in]').forEach((el) => { el.dataset.authLoggedIn = 'true'; });
    });
    if (signedIn && !await page.evaluate(() => [...document.querySelectorAll('nav .nav-items a[href*="palais"]')].some((el) => el.checkVisibility()))) { failed = true; console.log(`${lang}: the admin link did not show, so signed-in widths are not measured`); }
    const bad = [];
    for (let width = 800; width <= 1920; width += 20) {
      await page.setViewport({ width, height: 700 });
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 30)))); // the menu folds on a media-query event
      const problem = await page.evaluate(() => {
        const limit = document.documentElement.clientWidth;
        const boxes = [...document.querySelectorAll('nav .site-title, nav .site-page, nav .podcast-open, nav .site-search-open, nav .nav-items > li > a, nav .social-toggle-btn, nav .menu-footer button, nav .nav-user-name, nav .nav-auth-trigger')]
          .filter((el) => !el.closest('.nav-auth-popover, .social-popover, [role="dialog"], dialog') && el.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
          .map((el) => ({ name: (el.textContent || '').trim().slice(0, 12) || el.className, r: el.getBoundingClientRect() }))
          .filter(({ r }) => r.width > 1 && r.top < 90).sort((a, b) => a.r.left - b.r.left);
        const cut = boxes.find(({ r }) => r.right > limit + 1 || r.left < -1);
        if (cut) return `「${cut.name}」 cut by ${Math.round(cut.r.right - limit)}px`;
        for (let i = 1; i < boxes.length; i++) if (boxes[i].r.left < boxes[i - 1].r.right - 1) return `「${boxes[i - 1].name}」 overlaps 「${boxes[i].name}」 ${Math.round(boxes[i - 1].r.right - boxes[i].r.left)}px`;
        return '';
      });
      if (problem) bad.push(`${width}px ${problem}`);
    }
    if (bad.length) failed = true;
    console.log(`${lang} ${signedIn ? 'signed in' : 'signed out'}: ${bad.length ? `${bad.length} widths fail\n  ${[bad[0], bad[Math.floor(bad.length / 2)], bad.at(-1)].join('\n  ')}` : 'ok'}`);
  }
  await browser.close();
}));
process.exit(failed ? 1 : 0);
