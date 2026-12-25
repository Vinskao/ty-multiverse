// Draws the covers of the introduction film: node scripts/intro-video/cover.mjs      needs Chrome and puppeteer-core.
// The film is about the site, so the covers show what the site holds (owner, 2026-12-25). The play mark is added by the page.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { siteTiles, siteTilesCss } from '../tool-pictures/site-tiles.mjs';
const MEDIA = join(dirname(fileURLToPath(import.meta.url)), '../../public/assets/media');
const words = '<header><p>TY 市場研究室</p><h1>一分鐘看懂<br>怎麼用</h1></header>';
const COVERS = [
  // The card on the home page: its own words lie over the lowest quarter.
  { file: 'product-intro.webp', width: 360, height: 600, body: siteTiles, css: '--tile:158px;padding:78px 0 0' },
  { file: 'product-intro-tall.webp', width: 720, height: 1280, body: words + siteTiles, css: '--tile:290px;padding:150px 0 0;text-align:center;font-size:36px;row-gap:64px' },
  { file: 'product-intro-wide.webp', width: 1600, height: 900, body: words + siteTiles, css: '--tile:330px;grid-template-columns:1fr 1fr;align-content:center;align-items:center;padding:0 90px 0 110px;font-size:44px' },
];
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
for (const { file, width, height, body, css } of COVERS) {
  const page = await browser.newPage();
  await page.setViewport({ width, height });
  await page.setContent(`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><style>*{box-sizing:border-box;margin:0;padding:0}body{display:grid;align-content:start;width:${width}px;height:${height}px;overflow:hidden;background:#0b0b0d;color:#f5f5f7;font-family:"Noto Sans TC","Microsoft JhengHei UI",sans-serif;${css}}header p{color:#a9a9b2}h1{font-size:2.6em;line-height:1.25;font-weight:800}${siteTilesCss}</style>${body}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(MEDIA, file), type: 'webp', quality: 86 });
}
await browser.close();
