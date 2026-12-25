// The page system on a real site (docs/PAGE_SYSTEM.md): every page has one title of the same size at the same left edge, a next step,
// no sideways scrolling, and no link to a page that is gone.
// Usage: node scripts/page-check.mjs [site] [paths...]   (needs puppeteer-core and Chrome; exit 1 on findings; about a minute)
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const [site = 'https://tymultiverse.cc', ...asked] = process.argv.slice(2);
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find((path) => path && existsSync(path));
const WIDTHS = [1440, 390];
const locale = (path) => path.replace(/\/$/, '') || '/';

/** Pages from the sitemap; articles share one layout, so one of them is enough. Pages that search engines do not get are added. */
async function pagesOf() {
  if (asked.length) return asked;
  const xml = await (await fetch(`${site}/sitemap.xml`)).text();
  const all = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => locale(new URL(url).pathname));
  const article = all.find((path) => /^\/work\/./.test(path));
  // /tools/<service> pages stand alone on purpose: no menu, no route
  return [...new Set([...all.filter((path) => !/^\/(work|tools)\/./.test(path)), article, '/ai-usage', '/account-settings', '/palais?username=check', '/no-such-page'].filter(Boolean))];
}

function inspect() {
  const seen = (element) => { const box = element.getBoundingClientRect(); return box.width > 0 && box.height > 0; };
  const main = document.querySelector('main.page-content') ?? document.body;
  const titles = [...main.querySelectorAll('h1')].filter(seen).map((h1) => ({ text: h1.textContent.trim().slice(0, 30), left: Math.round(h1.getBoundingClientRect().left), size: Math.round(parseFloat(getComputedStyle(h1).fontSize)) }));
  const links = [...document.querySelectorAll('a[href]')].map((link) => link.href).filter((href) => href.startsWith(location.origin)).map((href) => href.split('#')[0]);
  return { titles, links, next: Boolean(main.querySelector('.page-next-main')), wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
}

async function each(list, size, work) {
  const rest = [...list];
  await Promise.all(Array.from({ length: size }, async () => { while (rest.length) await work(rest.shift()); }));
}

const pages = await pagesOf();
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: process.platform === 'linux' ? ['--no-sandbox'] : [] });
const problems = [];
const links = new Map();
const usual = {};
await each(pages.flatMap((path) => WIDTHS.map((width) => ({ path, width }))), 4, async ({ path, width }) => {
  const tab = await browser.newPage();
  try {
    await tab.setViewport({ width, height: 900 });
    await tab.goto(site + path, { waitUntil: 'load', timeout: 45000 });
    const { titles, next, wide, links: found } = await tab.evaluate(inspect);
    const say = (text) => problems.push(`${path} at ${width}px: ${text}`);
    found.forEach((href) => links.has(href) || links.set(href, path));
    // the printed résumé needs the name on /about as a second title
    if (titles.length !== 1 && !(path.startsWith('/about') && titles.length === 2)) say(`${titles.length} titles: ${titles.map(({ text }) => text).join(' | ') || 'none'}`);
    if (titles[0]) (usual[width] ??= []).push({ path, ...titles[0] });
    if (!next && !path.startsWith('/palais')) say('no next step');
    if (wide > 1) say(`scrolls sideways by ${wide}px`);
  } catch (error) { problems.push(`${path} at ${width}px: ${error.message}`); } finally { await tab.close(); }
});
await browser.close();

for (const [width, list] of Object.entries(usual)) for (const key of ['size', 'left']) {
  const count = new Map();
  list.forEach((one) => count.set(one[key], (count.get(one[key]) ?? 0) + 1));
  const [common] = [...count].sort((a, b) => b[1] - a[1])[0];
  list.filter((one) => Math.abs(one[key] - common) > 1).forEach((one) => problems.push(`${one.path} at ${width}px: title ${key} is ${one[key]}px, every other page has ${common}px`));
}

// articles are listed by the same database that serves them; a sample of that long list is enough
const listed = [...links].filter(([, from]) => from === '/work').slice(0, 20);
const targets = [...new Map([...[...links].filter(([, from]) => from !== '/work'), ...listed])].filter(([href]) => !/\/(api|login|maya-sawa)\b/.test(href));
await each(targets, 4, async ([href, from]) => {
  const answer = await fetch(href, { redirect: 'manual', signal: AbortSignal.timeout(30000) }).then((response) => { void response.body?.cancel(); return response.status; }).catch((error) => error.message);
  if (typeof answer !== 'number' || answer >= 400) problems.push(`${from} links to ${new URL(href).pathname}, which answers ${answer}`);
});

console.log(`${pages.length} pages, ${targets.length} links`);
if (problems.length) { console.log(problems.sort().join('\n')); process.exit(1); }
console.log('ok');
