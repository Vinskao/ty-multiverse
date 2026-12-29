// Pictures of the loading system (docs/LOADING.md): holds the data back in this browser only, nothing on the server is touched.
// Usage: node scripts/loading-shots.mjs [site] [folder]
import { existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import puppeteer from 'puppeteer-core';

const [site = 'http://localhost:4391', folder = `${tmpdir()}/loading-shots`] = process.argv.slice(2);
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find(path => path && existsSync(path));
mkdirSync(folder, { recursive: true });
const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
const phone = { width: 390, height: 844 }, wide = { width: 1440, height: 900 };
/** `at`: what to bring into view. `hold`: what never answers besides the data. `fail`: the data answers 500. `after`: how long to look first. */
const SHOTS = [
  { name: 'phone-home-dark', ...phone, theme: 'dark', path: '/', at: '#trend-turn' },
  { name: 'wide-home-light', ...wide, theme: 'light', path: '/', at: '#trend-turn' },
  { name: 'phone-skills-dark', ...phone, theme: 'dark', path: '/', at: '.skills-bubble-chart-container', hold: /SkillsBubbleChart/ },
  { name: 'wide-skills-light', ...wide, theme: 'light', path: '/', at: '.skills-bubble-chart-container', hold: /SkillsBubbleChart/ },
  { name: 'wide-diagram-dark', ...wide, theme: 'dark', path: '/about/', at: '.mermaid-diagram:has(.wait)', hold: /mermaid@/ },
  { name: 'phone-macro-light', ...phone, theme: 'light', path: '/macro/', at: '#macro-chains' },
  { name: 'wide-stocks-dark', ...wide, theme: 'dark', path: '/stocks/', at: '#market-custom-list' },
  { name: 'phone-learn-light', ...phone, theme: 'light', path: '/learn/#reading', at: '#market-audio-list' },
  { name: 'phone-tool-dark-en', ...phone, theme: 'dark', lang: 'en', path: '/tools/fear', at: '.wait' },
  { name: 'phone-tool-slow', ...phone, theme: 'light', path: '/tools/trend', at: '.wait', after: 14_000, note: true },
  { name: 'wide-api-light', ...wide, theme: 'light', path: '/api-reference/', at: '#api-groups' },
  { name: 'phone-api-failed', ...phone, theme: 'dark', path: '/api-reference/', at: '#api-groups [role="alert"]', fail: true },
  { name: 'phone-dance-dark', ...phone, theme: 'dark', path: '/palais/dance?username=check', at: '[data-status]' },
];
let wrong = 0;
await Promise.all(SHOTS.map(async shot => {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: shot.width, height: shot.height, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(({ theme, lang }) => { localStorage.setItem('theme', theme); localStorage.setItem('site_language', lang ?? 'zh'); }, shot);
  await page.setRequestInterception(true);
  page.on('request', request => {
    const { pathname } = new URL(request.url());
    if (shot.hold?.test(request.url())) return;                     // never answered
    if (pathname === '/api/status') return request.respond({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    if (!/^\/(api|maya-sawa|tymb|tymg)\//.test(pathname)) return request.continue();
    if (shot.fail) return request.respond({ status: 500, contentType: 'application/json', body: '{}' });
  });
  await page.goto(site + shot.path, { waitUntil: 'domcontentloaded', timeout: 45_000 });
  await page.waitForSelector(shot.at, { timeout: 20_000 }).catch(() => undefined);
  await page.evaluate(at => {
    const place = document.querySelector(at);
    for (let fold = place?.closest('details:not([open])'); fold; fold = fold.closest('details:not([open])')) fold.open = true;
    place?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, shot.at);
  await new Promise(done => setTimeout(done, shot.after ?? 2_500));
  const seen = await page.evaluate(at => {
    const place = document.querySelector(at);
    const lines = [...document.querySelectorAll('.wait')].filter(line => line.checkVisibility());
    const turns = line => getComputedStyle(line, '::before').animationName === 'load-spin';
    return { place: Boolean(place), here: place ? [place, ...place.querySelectorAll('.wait')].filter(one => one.matches('.wait') && one.checkVisibility()).map(one => one.textContent) : [],
      waits: lines.length, ring: place ? [place, ...place.querySelectorAll('.wait')].filter(one => one.matches('.wait') && one.checkVisibility()).slice(0, 1).map(one => {
        const box = one.getBoundingClientRect(), ring = getComputedStyle(one, '::before');
        return `${Math.round(box.left)},${Math.round(box.top)} ${Math.round(box.width)}x${Math.round(box.height)} ring ${ring.width} ${ring.borderTopColor} on ${innerWidth}x${innerHeight}`;
      })[0] : null,
      still: lines.filter(line => !turns(line)).map(line => line.textContent), line: document.documentElement.hasAttribute('data-reading'),
      note: document.querySelector('[data-wait-note]')?.getAttribute('data-wait-note') ?? null, wider: document.documentElement.scrollWidth - innerWidth };
  }, shot.at);
  await page.screenshot({ path: `${folder}/${shot.name}.png` });
  const ok = seen.place && !seen.still.length && seen.wider <= 0 && (shot.fail || seen.here.length > 0) && (!shot.note || Boolean(seen.note));
  if (!ok) wrong += 1;
  console.log(ok ? 'ok   ' : 'WRONG', shot.name, JSON.stringify(seen));
  await context.close();
}));
await browser.close();
process.exit(wrong ? 1 : 0);
