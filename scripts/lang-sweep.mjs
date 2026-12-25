// Opens every public page in one language, presses the real language button, and lists what did not change.
//   "stuck":   text on screen after the switch that a fresh load in that language does not have, still in the old language
//   "missing": whole phrases in the old language that a fresh load shows too, so nobody has translated them
// Usage: node scripts/lang-sweep.mjs [base url] [page ...]   (PUPPETEER_CORE = file URL of puppeteer-core when it is not installed here)
const { default: puppeteer } = await import(process.env.PUPPETEER_CORE || 'puppeteer-core');
const base = (process.argv[2] || 'https://tymultiverse.cc').replace(/\/$/, '');
const pages = process.argv.length > 3 ? process.argv.slice(3) : ['/', '/reports/', '/macro/', '/stocks/', '/work/', '/about/', '/api-reference/', '/learn/', '/vitality/', '/my-assets/', '/contact/', '/privacy/', '/ai-usage/', '/account-settings/',
  '/tools/', '/tools/bottom/', '/tools/cards/', '/tools/fear/', '/tools/intro/', '/tools/peers/', '/tools/race/', '/tools/reading/', '/tools/run-video/', '/tools/trend/'];
const executablePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// Runs in the page: visible text, one entry per text node.
const read = () => {
  const out = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement;
    const text = walker.currentNode.textContent.replace(/\s+/g, ' ').trim();
    if (!text || !el || el.closest('script,style,noscript,code,pre,svg,textarea,[translate="no"]') || text === '繁' || text === '中文' || !el.checkVisibility({ visibilityProperty: true })) continue;
    out.add(text);
  }
  return [...out];
};
const han = /[\u3400-\u9fff]/;
const foreign = { zh: (t) => !han.test(t) && (t.match(/[A-Za-z]{2,}/g) || []).length >= 3 && /[a-z]{3}/.test(t), en: (t) => han.test(t) };

// Ready = the visible text has not changed for 1.2 s (22 s at most), instead of a fixed wait.
async function settle(page) {
  let before = '', since = Date.now();
  for (const end = Date.now() + 22000; Date.now() < end; await wait(300)) {
    // a page that says it is still loading has not settled
    const busy = await page.evaluate(() => document.documentElement.classList.contains('page-loading') || !!document.querySelector('main[aria-busy="true"]')).catch(() => true);
    const now = busy ? `busy ${Date.now()}` : JSON.stringify(await page.evaluate(read).catch(() => ''));
    if (now !== before) { before = now; since = Date.now(); } else if (Date.now() - since > 1200) return;
  }
}

async function open(browser, path, lang) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: 1440, height: 1000 });
  await page.setRequestInterception(true);
  page.on('request', (r) => (/\/market\/track|google-analytics|googletagmanager|adsbygoogle|monetag/.test(r.url()) ? r.abort() : r.continue())); // not a visitor
  await page.evaluateOnNewDocument((code) => { if (!sessionStorage.swept) { sessionStorage.swept = 1; localStorage.setItem('site_language', code); } }, lang);
  await page.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 40000 });
  await settle(page);
  return { page, close: () => context.close() };
}

async function check(browser, path, to) {
  const from = to === 'zh' ? 'en' : 'zh';
  const [switched, fresh] = await Promise.all([open(browser, path, from), open(browser, path, to)]);
  try {
    const pressed = await switched.page.evaluate((code) => {
      const group = [...document.querySelectorAll('.lang-switch')].find((el) => el.checkVisibility()) || document.querySelector('.lang-switch');
      if (group) { group.click(); return true; }
      const link = [...document.querySelectorAll('a[href*="lang="], a[hreflang]')].find((el) => (code === 'zh' ? /中文|繁/ : /English|EN/).test(el.textContent));
      if (link) { link.click(); return true; }
      return false;
    }, to);
    if (!pressed) return { path, to, note: 'no language button' };
    await wait(400);
    await settle(switched.page);
    const [after, wanted] = await Promise.all([switched.page.evaluate(read), fresh.page.evaluate(read)]);
    const known = new Set(wanted);
    return { path, to, stuck: after.filter((t) => foreign[to](t) && !known.has(t)), missing: wanted.filter(foreign[to]) };
  } finally { await Promise.allSettled([switched.close(), fresh.close()]); }
}

const jobs = pages.flatMap((path) => ['zh', 'en'].map((to) => ({ path, to })));
let failed = false;
await Promise.all(Array.from({ length: Number(process.env.WORKERS || 7) }, async () => {
  const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
  for (let job; (job = jobs.shift());) {
    const r = await check(browser, job.path, job.to).catch((error) => ({ ...job, note: String(error.message).slice(0, 120) }));
    if (r.note || r.stuck.length) failed = true;
    const show = (list) => list.slice(0, Number(process.env.SHOW || 12)).map((t) => `\n      ${t.slice(0, 110)}`).join('');
    console.log(`${r.path} → ${r.to}: ${r.note ?? `stuck ${r.stuck.length}, missing ${r.missing.length}`}${r.stuck?.length ? `\n    stuck:${show(r.stuck)}` : ''}${r.missing?.length ? `\n    missing:${show(r.missing)}` : ''}`);
  }
  await browser.close();
}));
process.exit(failed ? 1 : 0);
