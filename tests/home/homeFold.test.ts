import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { initFolds, openFold } from '../../src/scripts/home/fold';

const page = () => readFileSync(resolve(process.cwd(), 'src/pages/index.astro'), 'utf8');

describe('home page: conclusion first, long areas folded', () => {
    it('reads top-down: title and search, today, briefing, explore, topics, then the folded areas', () => {
        document.body.innerHTML = page();
        const order = ['.hero-header', '.home-today', '#zone-briefing', 'HomeFeatureWall', '.home-topic-ranking', '#market-overview'].map((s) => document.querySelector(s)!);
        for (let i = 1; i < order.length; i += 1) expect(order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING, String(i)).toBeTruthy();
    });
    it('folds reports, macro, stocks, other info and the product story, and never the account or 創辦人活力指數', () => {
        document.body.innerHTML = page();
        for (const id of ['zone-reports', 'zone-macro', 'zone-stocks', 'zone-other']) expect(document.querySelector(`#${id} > details.home-fold > summary`), id).not.toBeNull();
        for (const s of ['.home-product-intro', '#zone-operations', 'OpenSourceProjects', 'MaintainerExperience']) expect(document.querySelector(s)?.closest('.home-fold--about'), s).not.toBeNull();
        for (const s of ['#zone-account', 'HealthRecord']) expect(document.querySelector(s)?.closest('.home-fold'), s).toBeNull();
        expect(page().match(/<details class="home-fold" open=\{Boolean\(view\)\}>/g)).toHaveLength(3);  // open on their own pages
    });
    describe('jumping into a folded area', () => {
        beforeEach(() => {
            document.body.innerHTML = '<a href="#inner">go</a><button data-report-topic="x"></button><details class="home-fold" id="a"><summary></summary><p id="inner"></p></details><details class="home-fold" id="b"><summary></summary><p id="market-reports"></p></details>';
            initFolds();
        });
        const open = (id: string) => (document.getElementById(id) as HTMLDetailsElement).open;
        it('opens the area behind an in-page link or a research topic', () => {
            document.querySelector('a')!.click();
            expect([open('a'), open('b')]).toEqual([true, false]);
            document.querySelector('button')!.click();
            expect(open('b')).toBe(true);
        });
        it('opens a closed block that the address itself points to, such as #benchmark-outlook', () => {
            document.body.innerHTML = '<details id="benchmark-outlook"><summary></summary></details>';
            window.location.hash = '#benchmark-outlook'; Element.prototype.scrollIntoView ||= () => {};
            initFolds(); window.location.hash = '';
            expect(open('benchmark-outlook')).toBe(true);
        });
        it('does nothing for a missing target', () => expect(() => openFold(null)).not.toThrow());
    });
    it('shows reports a dozen at a time', () => {
        const script = readFileSync(resolve(process.cwd(), 'src/scripts/index.ts'), 'utf8');
        expect(script).toContain('previewLimit += PAGE');
        expect(page()).toContain('id="market-report-more"');
        expect(script).toMatch(/sort\(\(a, b\) => Number\(claimCount\(b\) > 0\)/);  // readable reports first
    });
});
