// Opens every page of the live site, presses the real language button both ways, and fails when a reader would see text in
// the other language. Pages come from the sitemap and src/pages, so a new page is checked without being registered here.
//   "stuck":   still in the old language after the switch, although a fresh load has it in the new one
//   "missing": nobody has translated it (a fresh load shows it too)
// Text that belongs in its own language (report claims, reading titles, company names) is listed in lang-content.json.
// Usage: node scripts/lang-sweep.mjs [base url] [page ...]
//   PUPPETEER_CORE = file URL of puppeteer-core when it is not installed here; WORKERS (default 4); SHOW (default 12); PART=1/3 checks one third
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HAN = /[\u3400-\u9fff]/;
/** Would a reader of `lang` see this as the other language? One or two Latin words are usually a name, so they pass. */
export function isForeign(text, lang) {
  if (lang === 'en') return HAN.test(text);
  if (HAN.test(text) || /^\S+@\S+$|^https?:|^[\w./?=&-]+$/.test(text) || text === text.toUpperCase()) return false;
  return (text.match(/[A-Za-z][A-Za-z'’-]*[a-z]/g) || []).length >= 3;
}

/** A company still written in Chinese although it has an official English short name (`names`, from /market/dashboard/company-names). */
export function chineseName(text, names) {
  return text.split(/ · |・|｜/).some((part) => {
    const name = part.trim().replace(/^[A-Z0-9.-]{2,10} | [A-Z0-9.-]{2,10}$/g, '');
    return names.has(name) || names.has(name.replace(/^小型/, '').replace(/期貨\d*$/, ''));
  });
}

/** Fixed pages, plus one page of each kind that has many (/work/x, /tools/peers/x). */
export function pickPages(sitemapPaths, sourceFiles) {
  const fixed = sourceFiles.map((file) => file.replace(/\\/g, '/')).filter((file) => file.endsWith('.astro') && !file.includes('['))
    .map((file) => `/${file.replace(/\.astro$/, '').replace(/(^|\/)index$/, '')}`).filter((path) => !/^\/(404|login|palais|partials)/.test(path));
  const known = new Set(fixed.map((path) => path.replace(/\/$/, '') || '/'));
  const kinds = new Map();
  for (const path of sitemapPaths.map((p) => p.replace(/\/$/, '') || '/')) {
    if (known.has(path)) continue;
    const kind = path.split('/').slice(0, path.startsWith('/tools/') ? 3 : 2).join('/');
    if (!kinds.has(kind)) kinds.set(kind, path);
  }
  return [...known, ...kinds.values(), '/404-check'];
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// Runs in the page: every visible text, without what `content` says stays in its own language.
const read = ({ content, named }) => {
  const out = new Map();
  const skip = ['script,style,noscript,code,pre,svg,textarea,[translate="no"],.lang-switch', ...content].join(',');
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement;
    const text = walker.currentNode.textContent.replace(/\s+/g, ' ').trim();
    // a lang attribute inside the page says "this text is in that language on purpose"
    if (!text || !el || (el.closest(skip) && !(named && el.closest(named))) || el.closest('body [lang]') || !el.checkVisibility({ visibilityProperty: true })) continue;
    if (out.has(text)) continue;
    const place = [];
    for (let up = el; up && up !== document.body && place.length < 3; up = up.parentElement) place.unshift(up.id ? `#${up.id}` : up.tagName.toLowerCase() + (up.classList.length ? `.${up.classList[0]}` : ''));
    out.set(text, (named && el.closest(named) ? 'company name: ' : '') + place.join(' > '));
  }
  const title = document.title.trim();
  const ownTitle = [...document.querySelectorAll('h1')].some((heading) => content.length && heading.closest(content.join(','))); // an article's own title
  if (title && !ownTitle) out.set(title, '<title>');
  return [...out];
};

async function main() {
  const { default: puppeteer } = await import(process.env.PUPPETEER_CORE || 'puppeteer-core');
  const root = new URL('..', import.meta.url);
  const base = (process.argv[2] || 'https://tymultiverse.cc').replace(/\/$/, '');
  const rules = JSON.parse(readFileSync(new URL('scripts/lang-content.json', root), 'utf8'));
  const content = rules.map((rule) => rule.selector);
  const places = { content, named: rules.filter((rule) => rule.names).map((rule) => rule.selector).join(',') };
  const names = new Set(Object.keys((await fetch(`${base}/api/market/dashboard/company-names`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}))).names ?? {}));
  const foreign = ([text, place], lang) => (place.startsWith('company name: ') ? lang === 'en' && chineseName(text, names) : isForeign(text, lang));
  const executablePath = [process.env.CHROME_PATH, '/usr/bin/google-chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((path) => path && existsSync(path));
  let pages = process.argv.slice(3);
  if (!pages.length) {
    const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
    pages = pickPages([...sitemap.matchAll(/<loc>([^<]+)/g)].map((match) => new URL(match[1]).pathname), readdirSync(fileURLToPath(new URL('src/pages', root)), { recursive: true }));
  }

  // Ready = no answer outstanding, nothing requested for 1.2 s and the page does not say it is loading (`limit` at most). Waiting for the text itself
  // to stand still never ends: quotes and clocks keep changing.
  async function settle(page, traffic, limit) {
    for (const end = Date.now() + limit; Date.now() < end; await wait(250)) {
      if (traffic.open.size || Date.now() - traffic.at < 1200) continue;
      const busy = await page.evaluate(() => document.documentElement.classList.contains('page-loading') || !!document.querySelector('main[aria-busy="true"]')).catch(() => true);
      if (!busy) return;
    }
  }
  // Open what is folded and scroll to the end like a reader does: many parts load or start only when they come into view.
  const unfold = (page) => page.evaluate(async () => {
    const kinds = new Map(); // a few of each kind: opening a hundred reports only loads the same words a hundred times
    document.querySelectorAll('details:not([open])').forEach((fold) => {
      const kind = `${fold.className}|${fold.parentElement?.className}`;
      kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
      if (kinds.get(kind) <= 4) fold.open = true;
    });
    for (let y = 0; y < document.documentElement.scrollHeight && y < 25000; y += 900) { scrollTo(0, y); await new Promise((done) => setTimeout(done, 30)); }
    scrollTo(0, 0);
  });

  // One visit per starting language: read the page as loaded, press the button, read it again.
  async function visit(browser, path, from, limit) {
    const context = await browser.createBrowserContext();
    try {
      const page = await context.newPage();
      await page.setViewport({ width: 1440, height: 1000 });
      await page.setRequestInterception(true);
      const traffic = { at: Date.now(), open: new Set() };
      for (const event of ['request', 'requestfinished', 'requestfailed']) page.on(event, (r) => {
        traffic.at = Date.now();
        if (event === 'request' && !['eventsource', 'websocket', 'ping'].includes(r.resourceType())) traffic.open.add(r); else traffic.open.delete(r);
      });
      page.on('request', (r) => (['image', 'media', 'font'].includes(r.resourceType()) || /\/market\/(track|feedback)|google-analytics|googletagmanager|adsbygoogle|monetag/.test(r.url()) ? r.abort() : r.continue())); // text only, and not a visitor
      await page.evaluateOnNewDocument((code) => { if (!sessionStorage.swept) { sessionStorage.swept = 1; localStorage.setItem('site_language', code); } }, from);
      await page.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await settle(page, traffic, limit);
      await unfold(page);
      await settle(page, traffic, limit);
      const fresh = await page.evaluate(read, places);
      const pressed = await page.evaluate((to) => {
        const group = [...document.querySelectorAll('.lang-switch')].find((el) => el.checkVisibility()) || document.querySelector('.lang-switch');
        if (group) { group.click(); return true; }
        const link = [...document.querySelectorAll('a[href*="lang="]')].find((el) => (to === 'zh' ? /中文|繁/ : /English|EN/).test(el.textContent));
        if (link) { link.click(); return true; }
        return false;
      }, from === 'zh' ? 'en' : 'zh');
      if (!pressed) throw new Error('no language button');
      traffic.at = Date.now();
      await settle(page, traffic, limit);
      await unfold(page);
      return { fresh, switched: await page.evaluate(read, places) };
    } finally { await context.close().catch(() => {}); }
  }

  async function check(browser, path, limit) {
    const [zh, en] = await Promise.all([visit(browser, path, 'zh', limit), visit(browser, path, 'en', limit)]);
    const seen = { zh, en };
    return ['zh', 'en'].map((to) => {
      const known = new Set(seen[to].fresh.map(([text]) => text));
      return { to, stuck: seen[to === 'zh' ? 'en' : 'zh'].switched.filter((one) => foreign(one, to) && !known.has(one[0])), missing: seen[to].fresh.filter((one) => foreign(one, to)) };
    });
  }

  const [part, parts] = (process.env.PART || '1/1').split('/').map(Number);
  pages = pages.filter((_, index) => index % parts === part - 1);
  const jobs = [...pages];
  console.log(`${pages.length} pages, both ways`);
  let failed = 0;
  const show = (name, list) => (list.length ? `\n    ${name}:${list.slice(0, Number(process.env.SHOW || 12)).map(([text, place]) => `\n      ${text.slice(0, 90)}   ‹${place}›`).join('')}` : '');
  await Promise.all(Array.from({ length: Number(process.env.WORKERS || 4) }, async () => {
    const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
    for (let path; (path = jobs.shift());) {
      const once = (limit) => check(browser, path, limit).catch((error) => [{ to: '?', note: String(error.message).slice(0, 120), stuck: [], missing: [] }]);
      const started = Date.now();
      let results = await once(7000);
      if (results.some((result) => result.note || result.stuck.length)) results = await once(20000); // a slow answer is not a missing translation
      for (const { to, note, stuck, missing } of results) {
        if (!note && !stuck.length && !missing.length) { console.log(`✓ ${path} → ${to} (${Math.round((Date.now() - started) / 1000)} s)`); continue; }
        failed += 1;
        console.log(`✗ ${path} → ${to}: ${note ?? `stuck ${stuck.length}, missing ${missing.length}${show('stuck', stuck)}${show('missing', missing)}`}`);
      }
    }
    await browser.close();
  }));
  console.log(failed ? `${failed} checks failed` : 'every page is complete in both languages');
  process.exit(failed ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
