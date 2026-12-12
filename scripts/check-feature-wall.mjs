// Opens every tile of the home feature wall as an anonymous visitor and checks that it really leads somewhere:
// the page loads without a sign-in redirect, the section exists, has content and is what the visitor lands on.
// Usage: node scripts/check-feature-wall.mjs [base-url]   (Node 22+, Chrome from CHROME_PATH or the usual places)
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const VIEW = { width: 1280, height: 800 };
const WAIT_MS = 30_000; // sections are filled by the browser after the page loads

/** What is wrong with one tile, given what the browser saw; empty when it is fine. */
export function judge(item, seen) {
  const [path, hash] = item.href.split('#');
  if (seen.status >= 400) return [`HTTP ${seen.status}`];
  if (seen.path !== path) return [`被導到 ${seen.path}`];
  const problems = [];
  if (hash && !seen.found) problems.push(`找不到區塊 #${hash}`);
  else if ((hash && seen.height < 20) || (seen.text < 20 && !seen.media)) problems.push('內容空白');
  else if (hash && (seen.top < -200 || seen.top > VIEW.height - 100)) problems.push(`沒有跳到區塊（距畫面頂端 ${seen.top}px）`);
  if (seen.cover >= 400) problems.push(`封面圖 ${seen.cover}`);
  return problems;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function openChrome() {
  const chromePath = [process.env.CHROME_PATH, '/usr/bin/google-chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && existsSync(p));
  if (!chromePath) throw new Error('Chrome not found; set CHROME_PATH');
  const profile = mkdtempSync(join(tmpdir(), 'wall-check-'));
  const chrome = spawn(chromePath, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=9347',
    `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  let page;
  for (let i = 0; i < 60 && !page; i += 1) {
    await sleep(500);
    try { page = (await (await fetch('http://127.0.0.1:9347/json/list')).json()).find((t) => t.type === 'page'); } catch { /* not up yet */ }
  }
  if (!page) throw new Error('Chrome did not start');
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  socket.onmessage = (event) => { const message = JSON.parse(event.data); pending.get(message.id)?.(message.result ?? {}); };
  const send = (method, params = {}) => new Promise((resolve) => {
    const n = (id += 1);
    const timer = setTimeout(() => resolve({}), 20_000);
    pending.set(n, (result) => { clearTimeout(timer); resolve(result); });
    socket.send(JSON.stringify({ id: n, method, params }));
  });
  const close = async () => { socket.close(); chrome.kill(); await sleep(1000); try { rmSync(profile, { recursive: true, force: true }); } catch { /* still locked */ } };
  return { send, close };
}

async function statusOf(url) {
  const first = (await fetch(url)).status;
  if (first < 500) return first;
  await sleep(20_000); // a deploy in progress answers 503 for a moment
  return (await fetch(url)).status;
}

async function look(send, base, item) {
  const hash = item.href.split('#')[1] ?? '';
  const status = await statusOf(base + item.href);
  const cover = item.image ? await statusOf(base + item.image) : 200;
  await send('Page.navigate', { url: 'about:blank' });
  await send('Page.navigate', { url: base + item.href });
  const expression = `(() => {
    const el = ${JSON.stringify(hash)} ? document.getElementById(${JSON.stringify(hash)}) : (document.querySelector('main') || document.body);
    const box = el?.getBoundingClientRect();
    return { path: location.pathname, found: !!el, height: box ? Math.round(box.height) : 0, top: box ? Math.round(box.top) : 0,
      text: el ? el.innerText.replace(/載入中|Loading/g, '').trim().length : 0,
      media: el ? el.querySelectorAll('canvas, svg, img, iframe, video, input').length : 0 };
  })()`;
  const started = Date.now();
  let seen = { path: '', found: false, height: 0, top: 0, text: 0, media: 0 };
  // Keep looking until it passes or the time is up; the first few seconds let late content settle the scroll position.
  for (;;) {
    await sleep(2000);
    const result = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (result.result?.value) seen = result.result.value;
    const waited = Date.now() - started;
    if ((waited >= 8000 && !judge(item, { ...seen, status, cover }).length) || waited >= WAIT_MS) return { ...seen, status, cover };
  }
}

async function main() {
  const base = (process.argv[2] ?? 'https://tymultiverse.cc').replace(/\/$/, '');
  const items = JSON.parse(readFileSync(new URL('../src/storages/featureWall.json', import.meta.url), 'utf8')).flat();
  const { send, close } = await openChrome();
  await send('Emulation.setDeviceMetricsOverride', { ...VIEW, deviceScaleFactor: 1, mobile: false });
  let failed = 0;
  try {
    for (const item of items) {
      const seen = await look(send, base, item);
      const problems = judge(item, seen);
      if (problems.length) failed += 1;
      console.log(`${problems.length ? 'FAIL' : 'ok  '} ${item.title} ${item.href}${problems.length ? `：${problems.join('；')}` : ''}`);
    }
  } finally {
    await close();
  }
  console.log(`${items.length - failed}/${items.length} 正常`);
  process.exit(failed ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
