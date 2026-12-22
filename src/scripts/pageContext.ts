// What the chat's 「針對本頁回答」 switch sends: the text a reader can see on this page, the part on screen first
// (tests/home/pageContext.test.ts).
export const PAGE_TEXT_LIMIT = 12000;
const SKIP = 'script, style, noscript, template, nav, footer, svg, select, [hidden], [aria-hidden="true"], .qa-bot-container, .qa-bot-toggle, .visually-hidden, .sr-only';
const LINE = 'tr, li, p, h1, h2, h3, h4, h5, h6, dt, dd, summary, button, section, article, div';

/** Pages whose numbers and reports are what people ask about: the switch starts on. */
export const asksAboutPageByDefault = (path: string) => /^\/(?:(?:reports|macro|stocks)(?:\/|$)|$)/.test(path);

export function visiblePageText(root: Element = document.querySelector('main') ?? document.body, limit = PAGE_TEXT_LIMIT): string {
    const onScreen: string[] = [];
    const rest: string[] = [];
    const lines = new Map<Element, { text: string[]; seen: boolean }>();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        const text = node.textContent?.replace(/\s+/g, ' ').trim();
        if (!parent || !text || parent.closest(SKIP)) continue;
        if (typeof parent.checkVisibility === 'function' && !parent.checkVisibility()) continue;
        const holder = parent.closest(LINE) ?? root;
        const line = holder.closest('tr') ?? holder;  // a table row stays on one line, so numbers keep their label
        const entry = lines.get(line) ?? { text: [], seen: false };
        if (!entry.text.length) {
            const box = line.getBoundingClientRect();
            entry.seen = box.bottom > 0 && box.top < window.innerHeight;
        }
        entry.text.push(text);
        lines.set(line, entry);
    }
    for (const { text, seen } of lines.values()) (seen ? onScreen : rest).push(text.join(' '));
    return [document.title, ...onScreen, ...rest].join('\n').slice(0, limit);
}
