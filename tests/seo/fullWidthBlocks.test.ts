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
