// Draws the deck frame by frame. usage: node render.mjs <work folder with timeline.json and home.png> ; writes slides.mp4
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
const work = process.argv[2], here = dirname(fileURLToPath(import.meta.url)), FPS = 24, WORKERS = 4;
const open = () => puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--allow-file-access-from-files'] });
/** The phone picture of the live home page; delete home.png to take a new one. */
if (!existsSync(join(work, 'home.png'))) {
  const browser = await open(), phone = await browser.newPage();
  await phone.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await phone.evaluateOnNewDocument(() => { localStorage.setItem('theme', 'dark'); localStorage.setItem('site_language', 'zh'); });
  await phone.goto('https://tymultiverse.cc/?lang=zh', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await new Promise((d) => setTimeout(d, 9000));
  await phone.evaluate(() => { [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === '知道了')?.click(); document.querySelectorAll('.qa-bot-toggle,.theme-toggle').forEach((e) => { e.style.display = 'none'; }); });
  await new Promise((d) => setTimeout(d, 800));
  await phone.screenshot({ path: join(work, 'home.png'), clip: { x: 0, y: 0, width: 390, height: 2600 }, captureBeyondViewport: true });
  await browser.close();
}
copyFileSync(join(here, 'deck.html'), join(work, 'deck.html'));
const timeline = JSON.parse(readFileSync(join(work, 'timeline.json'), 'utf8'));
const frames = Math.round(timeline.at(-1).end * FPS), dir = join(work, 'frames');
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir);
const name = (f) => join(dir, `${String(f).padStart(5, '0')}.jpg`);
const part = Math.ceil(frames / WORKERS);
await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
  const browser = await open(), page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 1920 });
  await page.goto(pathToFileURL(join(work, 'deck.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  let before = '';
  for (let f = w * part; f < Math.min(frames, (w + 1) * part); f++) {
    const shown = await page.evaluate((tl, t) => window.draw(tl, t), timeline, f / FPS);
    if (shown === before) { copyFileSync(name(f - 1), name(f)); continue; }
    before = shown;
    for (let turn = 1; ; turn++) {
      try { await page.screenshot({ path: name(f), type: 'jpeg', quality: 90 }); break; } catch (error) { if (turn === 4) throw error; await new Promise((d) => setTimeout(d, 300 * turn)); }
    }
  }
  await browser.close();
}));
const made = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', join(dir, '%05d.jpg'), '-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', join(work, 'slides.mp4')], { stdio: 'inherit' });
process.exit(made.status ?? 1);
