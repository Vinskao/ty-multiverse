// Draws the deck frame by frame. usage: node render.mjs <work folder with timeline.json, host.jpg and shots/> <wide|tall> ; writes slides-<shape>.mp4
import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
const work = process.argv[2], shape = process.argv[3], [width, height] = shape === 'wide' ? [1920, 1080] : [1080, 1920], here = dirname(fileURLToPath(import.meta.url)), FPS = 24, WORKERS = 3;
const open = () => puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--allow-file-access-from-files'] });
copyFileSync(join(here, 'deck.html'), join(work, 'deck.html'));
const timeline = JSON.parse(readFileSync(join(work, 'timeline.json'), 'utf8'));
const frames = Math.round(timeline.at(-1).end * FPS), dir = join(work, `frames-${shape}`);
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir);
const name = (f) => join(dir, `${String(f).padStart(5, '0')}.jpg`);
const part = Math.ceil(frames / WORKERS);
await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
  const browser = await open(), page = await browser.newPage();
  await page.setViewport({ width, height });
  await page.goto(pathToFileURL(join(work, 'deck.html')).href + `?shape=${shape}`, { waitUntil: 'load' });
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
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
const made = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', join(dir, '%05d.jpg'), '-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', join(work, `slides-${shape}.mp4`)], { stdio: 'inherit' });
process.exit(made.status ?? 1);
