// Layout check for real pages: blank right gutters, sideways scrolling and words cut off at the edge, at desktop and phone widths.
// Usage: node scripts/ui-audit.mjs [site] [paths...]   (needs puppeteer-core and a local Chrome; exit 1 on findings)
// Rules it enforces are in the ui-consistency skill; mark a deliberate narrow block with data-ui-narrow.
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const [site = 'https://tymultiverse.cc', ...paths] = process.argv.slice(2);
// Git Bash rewrites /reports/ to C:/Program Files/Git/reports/ before node sees it.
const pages = paths.length ? paths.map((path) => '/' + path.replace(/^[A-Za-z]:\/.*?\/Git\/?/, '').replace(/^\//, '')) : ['/', '/reports/', '/macro/', '/stocks/', '/about/?lang=zh', '/work/', '/learn/', '/ai-usage/', '/contact/'];
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));
const browser = await puppeteer.launch({ executablePath: chrome, headless: true });

function inspect() {
    const found = [];
    const width = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > width + 1) found.push(`sideways scroll: page is ${document.documentElement.scrollWidth}px in a ${width}px window`);
    const name = (e) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${[...e.classList].slice(0, 2).map((c) => '.' + c).join('')}`;
    const skip = 'nav, header.site-header, footer, dialog, [data-ui-narrow], .qa-bot-container, .feature-wall, svg, table';
    for (const element of document.querySelectorAll('body div, body section, body article, body ul, body ol, body dl, body details')) {
        const parent = element.parentElement;
        const box = element.getBoundingClientRect();
        if (!parent || box.width < width * 0.4 || box.height < 40 || element.closest(skip)) continue;
        const style = getComputedStyle(element), outer = getComputedStyle(parent), frame = parent.getBoundingClientRect();
        if (['absolute', 'fixed'].includes(style.position) || style.display.startsWith('inline')) continue;
        const left = frame.left + parseFloat(outer.paddingLeft) + parseFloat(outer.borderLeftWidth);
        const right = frame.right - parseFloat(outer.paddingRight) - parseFloat(outer.borderRightWidth);
        const gap = right - box.right;
        const beside = [...parent.children].some((other) => {
            if (other === element) return false;
            const o = other.getBoundingClientRect();
            return o.width > 0 && o.height > 0 && o.top < box.bottom && o.bottom > box.top && o.left >= box.right - 2;
        });
        if (Math.abs(box.left - left) < 4 && gap > Math.max(48, (right - left) * 0.08) && !beside) {
            found.push(`blank right gutter ${Math.round(gap)}px: ${name(element)} is ${Math.round(box.width)}px inside ${name(parent)} (${Math.round(right - left)}px)`);
        }
    }
    // Words past the right edge are cut off when the page itself does not scroll sideways, so the scroll check above misses them.
    const reach = element => {                             // null: the element scrolls or is clipped on purpose
        for (let a = element.parentElement; a && a !== document.body; a = a.parentElement) {
            if (/auto|scroll|hidden|clip/.test(getComputedStyle(a).overflowX)) return null;
        }
        return element.getBoundingClientRect();
    };
    const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const cut = new Set();
    for (let node; (node = words.nextNode());) {
        if (!node.data.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const text = range.getBoundingClientRect();
        if (text.width < 2 || text.right <= width + 2 || text.left >= width) continue;   // fully outside: an off-screen drawer
        if (node.parentElement.closest('svg, pre.mermaid, .sr-only, dialog:not([open]), [aria-hidden="true"]') || !reach(node.parentElement)) continue;
        cut.add(`words cut off: "${node.data.trim().slice(0, 30)}" ends at ${Math.round(text.right)}px in a ${width}px window (${name(node.parentElement)})`);
    }
    found.push(...[...cut].slice(0, 3));
    // A centred cap leaves the same band on both sides, which the right-gutter check above does not see.
    for (const page of document.querySelectorAll('main.wrapper, div.wrapper')) {
        const box = page.getBoundingClientRect();
        if (box.height > 200 && box.width < width - 80 && !page.closest('[data-ui-narrow]')) found.push(`side margins: ${name(page)} is ${Math.round(box.width)}px in a ${width}px window`);
    }
    return [...new Set(found)];
}

let total = 0;
const jobs = [['wide', 1920, 1000], ['desktop', 1440, 900], ['phone', 390, 844]].flatMap(([label, w, h]) => pages.map((path) => ({ label, w, h, path })));
async function check({ label, w, h, path }) {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    await page.setViewport({ width: w, height: h });
    // A check is not a visitor: keep it out of the anonymous reader statistics and the feedback.
    const network = await page.createCDPSession();
    await network.send('Network.enable');
    await network.send('Network.setBlockedURLs', { urls: ['*/api/market/track', '*/api/market/feedback'] });
    const response = await page.goto(site + path, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => null);
    if (!response?.ok()) { total += 1; console.log(`${label} ${path}: NOT CHECKED (${response?.status() ?? 'no response'})`); await context.close(); return; }
    await new Promise((r) => setTimeout(r, 4500));
    const found = await page.evaluate(inspect).catch((error) => [`could not inspect: ${error.message.slice(0, 80)}`]);
    total += found.length;
    console.log([`${label} ${path}: ${found.length ? '' : 'ok'}`, ...found.slice(0, 8).map((line) => '   ' + line)].join('\n'));
    await context.close();
}
// Three at a time: finishes in about half a minute without tripping the site's request limit.
await Promise.all([0, 1, 2].map(async () => { for (let job; (job = jobs.shift());) await check(job); }));
await browser.close();
process.exit(total ? 1 : 0);
