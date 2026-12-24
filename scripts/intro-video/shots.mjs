// Photographs the live pages the film shows, once wide (computers) and once tall (phones), already at the film's own size.
// usage: node shots.mjs <work folder>; a picture that is there is kept, delete it to take a new one
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';
export const SIZES = { wide: { width: 1120, height: 630, deviceScaleFactor: 1920 / 1120 }, tall: { width: 414, height: 736, deviceScaleFactor: 1080 / 414, isMobile: true, hasTouch: true } };
const SITE = 'https://tymultiverse.cc';
// from: what the picture starts at, a selector or the text of a button (the hero of the page when left out); screens: how many screens tall;
// open/then: the chat button and what to press in it; press: buttons to press first, by their text; until: what must be there before the picture is taken
const SHOTS = {
  home: { path: '/', from: '.hero-header', screens: 1.9 },
  reading: { path: '/', from: '#home-daily-maya-title', screens: 1.3 },
  reports: { path: '/reports/', until: '#market-report-list details', press: ['Benchmark 股東年報'], from: '#market-report-list', screens: 1.8 },
  macro: { path: '/macro/', until: '#macro-chains svg, #macro-chains canvas', from: '逆風', screens: 1.8 },
  stocks: { path: '/stocks/', press: ['3443'], from: '籌碼|持股結構', screens: 1.8 },
  maya: { path: '/', open: '.qa-bot-toggle', then: '看市場', screens: 1 },
};
const work = process.argv[2], out = join(work, 'shots');
mkdirSync(out, { recursive: true });
const jobs = Object.entries(SHOTS).flatMap(([name, shot]) => Object.entries(SIZES).map(([shape, size]) => ({ name, shot, shape, size })));
await Promise.all(Array.from({ length: 4 }, async () => {
  // One browser each: a tab behind another one does not load what comes into view.
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  for (let job; (job = jobs.shift());) {
    const { name, shot, shape, size } = job;
    const to = join(out, `${name}-${shape}.jpg`);
    if (existsSync(to)) continue;
    const page = await browser.newPage();
    await page.setViewport(shot.open ? { ...size, deviceScaleFactor: size.deviceScaleFactor * 1.7 } : size); // the chat is shown enlarged
    await page.evaluateOnNewDocument(() => { localStorage.setItem('theme', 'dark'); localStorage.setItem('site_language', 'zh'); });
    await page.goto(`${SITE}${shot.path}?lang=zh`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await new Promise((d) => setTimeout(d, 4000));
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === '僅必要 Cookie')?.click());
    // Parts of the pages load when they come into view, so walk down once.
    await page.evaluate(async () => { for (let y = 0; y < 6000; y += 500) { scrollTo(0, y); await new Promise((d) => setTimeout(d, 250)); } scrollTo(0, 0); });
    if (shot.until) await page.waitForSelector(shot.until, { timeout: 25000 });
    await new Promise((d) => setTimeout(d, 4000));
    for (const text of shot.press ?? []) {
      await page.evaluate((t) => [...document.querySelectorAll('button,a,[role=button],li')].find((e) => e.textContent.trim().startsWith(t))?.click(), text);
      await new Promise((d) => setTimeout(d, 7000));
    }
    if (shot.open) { await page.evaluate((s) => document.querySelector(s)?.click(), shot.open); await new Promise((d) => setTimeout(d, 2500));
      await page.evaluate((t) => [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === t)?.click(), shot.then); await new Promise((d) => setTimeout(d, 5000)); }
    const top = await page.evaluate((from, keep) => {
      // The film's own video card and whatever floats over the page would only be in the way.
      for (const e of document.querySelectorAll('.product-intro,.theme-toggle' + (keep ? '' : ',.qa-bot-toggle'))) e.style.display = 'none';
      if (keep) return 0;
      for (const e of document.querySelectorAll('body *')) { const at = getComputedStyle(e).position; if (at === 'fixed') e.style.setProperty('display', 'none', 'important'); if (at === 'sticky') Object.assign(e.style, { position: 'relative', top: 'auto' }); }
      const at = /^[#.]/.test(from) ? document.querySelector(from)
        : [...document.querySelectorAll('main *')].find((e) => !e.children.length && from.split('|').includes(e.textContent.trim()) && e.getBoundingClientRect().height);
      if (!at) throw new Error(`not on the page: ${from}`);
      return Math.max(0, at.getBoundingClientRect().top + scrollY - 70);
    }, shot.from, Boolean(shot.open));
    await page.screenshot({ path: to, type: 'jpeg', quality: 90, clip: { x: 0, y: top, width: size.width, height: Math.round(size.height * shot.screens) }, captureBeyondViewport: !shot.open });
    await page.close();
  }
  await browser.close();
}));
