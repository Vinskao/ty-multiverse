import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Blank right gutters reported twice (2026-12-23): a grid or section was capped narrower than the page.
// Blocks fill their parent; only running text gets a measure. The live check is scripts/ui-audit.mjs.
const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const rules = (css: string, selector: string) => [...css.matchAll(new RegExp(`(^|[}\\n,])\\s*[^{}\\n]*${selector}\\s*\\{([^}]*)\\}`, 'g'))].map((m) => m[2]);

describe('page blocks fill their container', () => {
    it.each([['src/styles/index.css', '\\.home-report-stats'], ['src/styles/about.css', '\\.exp-badges'], ['src/components/HealthRecord.astro', '\\.health-record']])(
        '%s %s has no fixed cap', (path, selector) => {
            const found = rules(read(path), selector);
            expect(found.length).toBeGreaterThan(0);
            for (const body of found) expect(body).not.toMatch(/max-width\s*:\s*[\d.]+(rem|px)|(?<![\w-])width\s*:\s*min\(100%,\s*[\d.]+(rem|px)\)/);
        });
});

// 2026-12-23: /about and the article list left a wide empty band on both sides of a wide screen.
describe('pages are as wide as the header', () => {
    it.each([['src/styles/global.css', '\\.wrapper'], ['src/styles/about.css', 'main\\.about\\.about-mono'], ['src/styles/knowledge.css', '\\.knowledge-page']])(
        '%s %s has no page cap', (path, selector) => {
            const found = rules(read(path), selector);
            expect(found.length).toBeGreaterThan(0);
            expect(found[0]).not.toMatch(/max-width\s*:\s*[\d.]+(rem|px)|(?<![\w-])width\s*:\s*min\(100%,\s*[\d.]+(rem|px)\)/);
        });
});

it('leaves a narrow margin that grows with the window, never none and never a wide band', () => {
    const [wrapper] = rules(read('src/styles/global.css'), '\\.wrapper');
    expect(wrapper).toContain('padding-inline: var(--page-side)');
    expect(read('src/styles/global.css')).toMatch(/--page-side:\s*clamp\(1rem,\s*4vw,\s*5rem\)/); // 2026-12-25: one margin for every page and the footer, 1rem on phones
});
