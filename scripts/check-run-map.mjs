// Is the 3D run map really drawn? A canvas element alone proves nothing: 1.9 shipped one that was 0 px high.
// Usage: node scripts/check-run-map.mjs [site] [path]   (needs puppeteer-core and a local Chrome with a GPU; exit 1 when blank)
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const [site = 'https://tymultiverse.cc', page = ''] = process.argv.slice(2);   // leave the path out for the home page
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find(p => p && existsSync(p));
const browser = await puppeteer.launch({ executablePath: chrome, headless: true,
  args: site.includes('//localhost') ? ['--disable-web-security'] : [] });   // a local page reads the runs from the live backend
const check = async width => {
  const phone = width < 500;
  const tab = await browser.newPage();
  await tab.setViewport({ width, height: phone ? 844 : 900, isMobile: phone, hasTouch: phone });
  await tab.goto(`${site}/${page.replace(/^\//, '')}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await tab.waitForSelector('[data-run-flyover]', { timeout: 20000 });
  await tab.evaluate(() => document.querySelector('[data-run-flyover]').scrollIntoView());   // the home page loads the runs late
  await tab.waitForSelector('.rf-map', { timeout: 20000 });
  let result = 'never drawn';
  for (let i = 0; i < 10; i++) {
    await tab.evaluate(() => document.querySelector('.rf-map').scrollIntoView({ block: 'center' }));
    await new Promise(done => setTimeout(done, 3000));
    const { layer, box, flat, at } = await tab.evaluate(() => ({ layer: document.querySelector('.rf-map .maplibregl-map')?.clientHeight ?? 0,
      box: document.querySelector('.rf-map').clientHeight, flat: Boolean(document.querySelector('.rf-flat')),
      at: document.querySelector('.rf-map').getBoundingClientRect().toJSON() }));
    // Whole-window shots only: an element shot resizes a phone window, which wipes the WebGL canvas and reads as blank.
    const shot = await tab.screenshot({ path: process.env.SHOTS ? `${process.env.SHOTS}/run-map-${width}.png` : undefined });
    const middle = { left: Math.max(0, Math.round(at.x)) + 4, top: Math.round(at.y + at.height * .4), width: Math.round(at.width) - 8, height: Math.round(at.height * .25) };
    if (middle.top < 0 || middle.top + middle.height > (phone ? 844 : 900)) { result = 'never scrolled into view'; continue; }   // the page above was still growing
    const { channels } = await sharp(await sharp(shot).extract(middle).toBuffer()).stats();
    const variety = Math.max(...channels.slice(0, 3).map(c => c.stdev));
    result = `layer ${layer}/${box}px, variety ${variety.toFixed(1)}${flat ? ', flat drawing' : ''}`;
    if (layer === box && box > 0 && !flat && variety > 12) return [true, result];
  }
  return [false, result];
};
let bad = false;
try {
  for (const width of [390, 1440]) {
    const [ok, result] = await check(width).catch(error => [false, String(error).slice(0, 120)]);
    console.log(`${width}px: ${ok ? 'ok' : 'BLANK'} (${result})`);
    bad ||= !ok;
  }
} finally { await browser.close(); }
process.exit(bad ? 1 : 0);
