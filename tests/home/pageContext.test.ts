import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { asksAboutPageByDefault, visiblePageText } from '../../src/scripts/pageContext';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
afterEach(() => { vi.restoreAllMocks(); document.body.innerHTML = ''; });

describe('what the chat sends about the page', () => {
    it('keeps each table row on one line and leaves out menus, scripts and the chat itself', () => {
        document.title = 'Stocks';
        document.body.innerHTML = `<nav>menu</nav><main><h2>持股</h2><table><tr><td><p>台指期</p></td><td>38,245</td></tr></table>
            <p hidden>secret</p><script>var x</script><div class="qa-bot-container">chat</div></main>`;
        expect(visiblePageText()).toBe('Stocks\n持股\n台指期 38,245');
    });
    it('puts what is on screen first, so a long page is cut at the far end', () => {
        document.title = 'T';
        document.body.innerHTML = '<main><p id="far">far</p><p id="near">near</p></main>';
        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
            return { top: this.id === 'far' ? -500 : 10, bottom: this.id === 'far' ? -400 : 40 } as DOMRect;
        });
        expect(visiblePageText()).toBe('T\nnear\nfar');
        expect(visiblePageText(undefined, 6)).toBe('T\nnear');
    });
    it('starts on for home, reports, macro and stocks only', () => {
        expect(['/', '/reports/', '/macro', '/stocks/'].every(asksAboutPageByDefault)).toBe(true);
        expect(['/about/', '/palais/', '/work/x', '/stocksx'].some(asksAboutPageByDefault)).toBe(false);
    });
    it('is one switch above the input, replacing the four-way analysis panel', () => {
        const markup = read('src/components/QAPlatform.astro');
        const widget = read('src/components/QABot.astro');
        expect(markup).toMatch(/id="askPageToggle"[^>]*aria-pressed/);
        expect(markup + widget).not.toMatch(/analysisPanel|pageAnalysisButton|analyst\.json/);
        expect(widget).toContain('analysis_type: "page_ask"');
        expect(widget).toContain('page_content: visiblePageText()');
    });
});
