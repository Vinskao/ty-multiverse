// Films every public run that has no 3D share video yet and stores it on the site, so no phone has to make it.
// Run by .github/workflows/run-films.yml: node --experimental-strip-types scripts/film-runs.mjs <site> [check|film|<run id>.mp4 output folder]
import { appendFileSync, writeFileSync } from 'node:fs';
import { filmJobs, workOff } from '../src/scripts/home/filmQueue.ts';
import { filmUrl } from '../src/scripts/home/runFilmStore.ts';

const [site = 'https://tymultiverse.cc', mode = 'check'] = process.argv.slice(2);
/** Drawing without a graphics card takes about 45 minutes a film; nobody is waiting for it. */
const FILM_MS = 90 * 60000;
/** The job may run for 300 minutes: no film is begun that could go past that. */
const LAST_START_MS = 190 * 60000;
const begun = Date.now();
/** Films to replace although the site has them, e.g. AGAIN="2026-12-14-zh": a film that turned out wrong. */
const again = new Set((process.env.AGAIN || '').split(/[\s,]+/).filter(Boolean));

async function runs() {
  const answer = await fetch(`${site}/tymb/health-data/routes`, { signal: AbortSignal.timeout(20000) });
  if (!answer.ok) throw new Error(`Run list: HTTP ${answer.status}`);
  return (await answer.json()).data;
}
/** The workflow films both languages at the same time, on two machines: FILM_LANG is zh or en. */
const only = process.env.FILM_LANG;
async function has({ run, zh }) {
  if (only && only !== (zh ? 'zh' : 'en')) return true;   // the other machine's work
  if (again.has(`${run.day}-${zh ? 'zh' : 'en'}`)) return false;
  const found = await fetch(site + filmUrl(run, zh), { method: 'HEAD', signal: AbortSignal.timeout(30000) });
  if (found.ok || found.status === 404) return found.ok;
  throw new Error(`Film ${run.day}: HTTP ${found.status}`);
}
/** A site that is just being updated answers again within minutes. */
async function patiently(ask) {
  for (let turn = 1; ; turn++) {
    try { return await ask(); } catch (error) {
      if (turn === 10) throw error;
      console.log(`${error.message}; trying again in a minute`);
      await new Promise(done => setTimeout(done, 60000));
    }
  }
}

const list = await patiently(runs);
const missing = [];
for (const job of filmJobs(list)) if (!await patiently(() => has(job))) missing.push(job);
console.log(`${list.length} runs, ${missing.length} films missing`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `missing=${missing.length}\n`);
if (mode === 'check' || !missing.length) process.exit(0);

/** GitHub's signed statement of which workflow this is; it is valid for a few minutes, so it is asked for just before use. */
async function statement() {
  const { ACTIONS_ID_TOKEN_REQUEST_URL: url, ACTIONS_ID_TOKEN_REQUEST_TOKEN: token } = process.env;
  const signed = await fetch(`${url}&audience=tymultiverse-run-film`, { headers: { Authorization: `Bearer ${token}` } });
  if (!signed.ok) throw new Error(`GitHub statement: HTTP ${signed.status}`);
  return (await signed.json()).value;
}

/** The film took half an hour to make: a site that is just being updated is asked again for ten minutes. */
async function store(url, film) {
  for (let turn = 1; ; turn++) {
    const stored = await fetch(site + url, { method: 'PUT', headers: { 'X-GitHub-Statement': await statement(), 'Content-Type': 'video/mp4' }, body: film })
      .catch(error => new Response(error.message, { status: 503 }));
    if (stored.ok) return;
    const reason = `Store: HTTP ${stored.status} ${(await stored.text()).slice(0, 200)}`;
    if (stored.status < 500 || turn === 10) throw new Error(reason);
    console.log(`${reason}; trying again in a minute`);
    await new Promise(done => setTimeout(done, 60000));
  }
}

const { default: puppeteer } = await import('puppeteer-core');
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true, protocolTimeout: FILM_MS,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function make({ run, zh }) {
  const url = filmUrl(run, zh);
  const context = await browser.createBrowserContext();
  try {
    const page = await context.newPage();
    page.on('console', message => { if (/film/i.test(message.text())) console.log(message.text().slice(0, 200)); });
    await page.setViewport({ width: 390, height: 900, isMobile: true, hasTouch: true });
    await page.evaluateOnNewDocument((lang, patience) => {
      localStorage.setItem('app-lang', lang);
      localStorage.setItem('run-film-patience', patience);
      // This page always makes the film itself: a stored one that has to be replaced must not be handed back.
      window.filmsAsked = [];
      const real = window.fetch;
      window.fetch = (what, init) => {
        const url = new URL(typeof what === 'string' ? what : what.url ?? what, location.href);
        if (!url.pathname.includes('/run-film/')) return real(what, init);
        window.filmsAsked.push(url.pathname + url.search);
        return Promise.resolve(new Response(null, { status: 404 }));
      };
    }, zh ? 'zh' : 'en', String(FILM_MS));
    await page.goto(`${site}/run/${encodeURIComponent(run.id)}/?lang=${zh ? 'zh' : 'en'}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForSelector('.rf-share', { timeout: 60000 });
    await new Promise(done => setTimeout(done, 5000));
    // Without a Chinese font every character is the same empty box (first cloud film, 2026-12-23).
    const readable = await page.evaluate(async () => {
      await document.fonts.ready;
      const drawn = text => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 64;
        const ctx = canvas.getContext('2d');
        ctx.font = '700 48px "Noto Sans TC", sans-serif';
        ctx.fillText(text, 4, 52);
        return canvas.toDataURL();
      };
      return drawn('公') !== drawn('里');
    });
    if (!readable) throw new Error('This machine has no Chinese font');
    const started = Date.now();
    await page.click('.rf-share');
    // Right after a release the site may still draw the old version: that film would be stored under the wrong name.
    await page.waitForFunction(wanted => window.filmsAsked.includes(wanted), { timeout: 60000 }, url).catch(() => { throw new Error('The site is on another version'); });
    console.log(`${run.day} ${zh ? 'zh' : 'en'}: filming`);
    await page.waitForSelector('.rf-story video', { timeout: FILM_MS });
    const made = await page.evaluate(async () => {
      const video = document.querySelector('.rf-story video');
      const bytes = new Uint8Array(await (await fetch(video.src)).arrayBuffer());
      let text = '';
      for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return { kind: video.dataset.film, data: btoa(text) };
    });
    if (made.kind !== 'map') throw new Error('Only the flat version could be made');
    const film = Buffer.from(made.data, 'base64');
    console.log(`${run.day} ${zh ? 'zh' : 'en'}: ${(film.length / 1e6).toFixed(1)} MB in ${Math.round((Date.now() - started) / 1000)} s`);
    if (mode !== 'film') { writeFileSync(`${mode}/${run.day}-${zh ? 'zh' : 'en'}.mp4`, film); return; }
    await store(url, film);
  } finally { await context.close(); }
}
const { made, failed } = await workOff({ runs: () => patiently(runs), has: job => patiently(() => has(job)), make, mayStart: () => Date.now() - begun < LAST_START_MS });
console.log(`Made ${made.length}, failed ${failed.length}`);
await browser.close();
process.exit(failed.length ? 1 : 0);
