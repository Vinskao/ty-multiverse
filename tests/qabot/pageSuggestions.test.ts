import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { fillSuggestions, suggestionsForPage } from '../../src/scripts/qabot/pageSuggestions';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const texts = (path: string, zh = true) => suggestionsForPage(path, zh).map((item) => item.question);
afterEach(() => { document.body.innerHTML = ''; });

describe('chat suggestions follow the page', () => {
    it('names the open instrument on the stocks page, and changes with the open tab', () => {
        document.body.innerHTML = `<div id="market-instrument-detail"><strong id="market-detail-title">3081 · 聯亞 · 台灣<span id="market-detail-insider">內部人增持</span></strong>
          <button data-market-tab="price" aria-selected="true"></button><button data-market-tab="research" aria-selected="false"></button></div>`;
        const price = texts('/stocks/');
        expect(price[0]).toContain('3081 聯亞');
        expect(price.join()).not.toContain('內部人');
        document.querySelector('[data-market-tab="price"]')!.setAttribute('aria-selected', 'false');
        document.querySelector('[data-market-tab="research"]')!.setAttribute('aria-selected', 'true');
        expect(texts('/stocks/')[0]).not.toBe(price[0]);
        expect(texts('/stocks/')[0]).toContain('3081 聯亞');
    });
    it('asks about the list when no instrument is open', () => {
        document.body.innerHTML = '<div id="market-instrument-detail" hidden><strong id="market-detail-title">TXF · TAIEX Futures</strong></div>';
        expect(texts('/stocks').join()).not.toContain('TXF');
    });
    it('uses today\'s reading on the home page only once it has loaded', () => {
        expect(texts('/').join()).not.toContain('「');
        document.body.innerHTML = '<div id="home-daily-maya"><h4>高利率下看聯亞毛利</h4></div>';
        expect(texts('/').join()).toContain('「高利率下看聯亞毛利」');
    });
    it('uses the article title, cut when long, and the newest title on the list', () => {
        document.body.innerHTML = `<h1>${'長'.repeat(80)}</h1><h2 id="latest-title">最新一篇</h2>`;
        expect(texts('/work/some-article/')[0]).toContain(`「${'長'.repeat(40)}…」`);
        expect(texts('/work/')[0]).toContain('「最新一篇」');
    });
    it('gives every page its own page questions plus one about the character, in both languages', () => {
        const paths = ['/', '/reports/', '/macro/', '/stocks/', '/work/', '/work/x/', '/learn/', '/about/', '/contact/'];
        for (const zh of [true, false]) {
            const first = paths.map((path) => {
                const items = suggestionsForPage(path, zh);
                expect(items.length).toBeGreaterThanOrEqual(3);
                expect(items.length).toBeLessThanOrEqual(5);
                expect(items.filter((item) => !item.aboutPage)).toHaveLength(1);
                expect(items.at(-1)!.aboutPage).toBe(false);
                if (!zh) expect(items.map((item) => item.label + item.question).join()).not.toMatch(/[\u4e00-\u9fff]/);
                return items[0].question;
            });
            expect(new Set(first).size).toBe(paths.length);
        }
    });
    it('writes titles as text, never as markup', () => {
        document.body.innerHTML = '<h1>&lt;img src=x&gt;</h1><div id="box"></div>';
        const box = document.getElementById('box')!;
        fillSuggestions(box, '/work/x/', true);
        expect(box.querySelector('img')).toBeNull();
        expect(box.querySelectorAll('button.suggestion-btn[data-question]').length).toBeGreaterThanOrEqual(3);
        fillSuggestions(box, '/macro/', true);
        expect(box.querySelectorAll('.suggestion-buttons')).toHaveLength(1);
    });
    it('replaces the old fixed topics and refreshes each time the chat opens', () => {
        const widget = read('src/components/QABot.astro');
        expect(widget + read('src/components/QAPlatform.astro')).not.toMatch(/OOP|Java 開發|redis 及 mq|topics\.json/);
        expect(existsSync(resolve(process.cwd(), 'src/storages/topics.json'))).toBe(false);
        expect(widget).toMatch(/private toggleChat\(\)[\s\S]{0,300}this\.refreshSuggestions\(\)/);
    });
});
