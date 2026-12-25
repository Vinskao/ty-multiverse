// Pictures of the service notice (docs/SERVICE_NOTICE.md): blocks the data in this browser only, nothing on the server is touched and no mail is sent.
// Usage: node scripts/notice-shots.mjs [site] [folder]
import { existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import puppeteer from 'puppeteer-core';

const [site = 'http://localhost:4391', folder = `${tmpdir()}/notice-shots`] = process.argv.slice(2);
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find(path => path && existsSync(path));
mkdirSync(folder, { recursive: true });
const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
const json = (status, body) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });
const SHOTS = [
  { name: 'phone-updating-dark', width: 390, height: 844, theme: 'dark', lang: 'zh', path: '/', up: false },
  { name: 'phone-broken-light-en', width: 390, height: 844, theme: 'light', lang: 'en', path: '/macro/', up: true },
  { name: 'wide-sent-light', width: 1440, height: 900, theme: 'light', lang: 'zh', path: '/stocks/', up: false, press: true },
  { name: 'phone-tool-updating', width: 390, height: 844, theme: 'light', lang: 'zh', path: '/tools/cards', up: false, force: true },
  { name: 'phone-chat-dark', width: 390, height: 844, theme: 'dark', lang: 'zh', path: '/contact/', up: false, chat: true },
];
let wrong = 0;
await Promise.all(SHOTS.map(async shot => {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: shot.width, height: shot.height, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(({ theme, lang }) => { localStorage.setItem('theme', theme); localStorage.setItem('site_language', lang); }, shot);
  await page.setRequestInterception(true);
  page.on('request', request => {
    const { pathname, origin } = new URL(request.url());
    if (origin !== new URL(site).origin && !pathname.includes('/maya-sawa/')) return request.continue();
    if (pathname === '/api/status') return request.respond(json(200, { ok: shot.up }));
    if (pathname === '/api/problem') return request.respond(json(200, { outcome: 'sent' }));
    if (/^\/(api|maya-sawa)\//.test(pathname)) return request.respond(json(500, { detail: '伺服器內部錯誤，請將 errorId=ab8ebf4d 提供給管理員' }));
    return request.continue();
  });
  await page.goto(site + shot.path, { waitUntil: 'load', timeout: 45_000 });
  if (shot.force) await page.evaluate(() => fetch('/api/market/share-cards'));
  if (shot.chat) await page.evaluate(() => document.querySelector('.qa-bot-toggle')?.click());
  const target = shot.chat ? '.error-message' : '.service-notice p';
  const found = await page.waitForSelector(target, { timeout: 20_000 }).then(() => true, () => false);
  if (shot.press) { await page.click('[data-notice="report"]'); await new Promise(done => setTimeout(done, 600)); }
  await new Promise(done => setTimeout(done, 500));
  const said = await page.evaluate(selector => {
    const box = document.querySelector(selector)?.parentElement?.getBoundingClientRect();
    return { text: document.querySelector(selector)?.textContent, inside: box ? box.left >= 0 && box.right <= innerWidth : false, number: /errorId/.test(document.body.innerText) };
  }, target);
  await page.screenshot({ path: `${folder}/${shot.name}.png` });
  if (!found || !said.inside || said.number) wrong += 1;
  console.log(shot.name, found, JSON.stringify(said));
  await context.close();
}));
await browser.close();
process.exit(wrong ? 1 : 0);
