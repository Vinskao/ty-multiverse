import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { markOpenTile, openFirstTile, renderCategoryBoard } from '../../src/scripts/market/categoryBoard';

const row = (code: string, up: boolean) => `<button class="market-watch-row ${up ? 'market-holding-up' : 'market-holding-down'}" data-market-code="${code}">
  <span class="market-watch-instrument"><strong>${code}</strong><small>名稱${code}</small></span>
  <span class="market-watch-price"><strong>4,035</strong><small class="${up ? 'up' : 'down'}">+225 (+5.91%)</small></span></button>`;

describe('category board beside the holdings list', () => {
    beforeEach(() => {
        document.body.innerHTML = `<div id="market-auto-list">
          <section class="market-holding-industry" data-group-key="futures">${row('RSFA7', true)}${row('UIFA7', false)}</section>
          <section class="market-holding-industry" data-group-key="ai" hidden>${row('3081', true)}</section></div>
          <div id="market-category-board"></div>`;
    });
    const board = () => document.getElementById('market-category-board')!;

    it('shows the items of the chosen category with their price, and opens one through its row', () => {
        renderCategoryBoard(document);
        const tiles = board().querySelectorAll<HTMLButtonElement>('button');
        expect([...tiles].map((tile) => tile.dataset.code)).toEqual(['RSFA7', 'UIFA7']);
        expect(tiles[0].textContent).toContain('名稱RSFA7');
        expect(tiles[0].textContent).toContain('4,035');
        expect(tiles[0].querySelector('.up')!.textContent).toBe('+225 (+5.91%)');
        const clicked = vi.fn();
        document.querySelector('[data-market-code="UIFA7"]')!.addEventListener('click', clicked);
        tiles[1].click();
        expect(clicked).toHaveBeenCalledOnce();
    });
    it('follows the filter and is empty when there is nothing to show', () => {
        renderCategoryBoard(document);
        document.querySelectorAll<HTMLElement>('.market-holding-industry').forEach((section) => { section.hidden = !section.hidden; });
        renderCategoryBoard(document);
        expect([...board().querySelectorAll('button')].map((tile) => tile.dataset.code)).toEqual(['3081']);
        document.getElementById('market-auto-list')!.replaceChildren();
        renderCategoryBoard(document);
        expect(board().childElementCount).toBe(0);
    });
    it('keeps the cards in one fixed row above the details and marks the open one', () => {
        const page = readFileSync(resolve(process.cwd(), 'src/pages/index.astro'), 'utf8');
        expect(page).toMatch(/id="market-chart-section"[\s\S]*id="market-category-board"/);
        const css = readFileSync(resolve(process.cwd(), 'src/styles/index.css'), 'utf8');
        expect(css).not.toMatch(/:has\(#market-instrument-detail:not\(\[hidden\]\)\) #market-category-board\s*\{\s*display:\s*none/);
        expect(css).toMatch(/\.market-category-board\s*\{[^}]*grid-auto-flow:\s*column[^}]*overflow-x:\s*auto[^}]*position:\s*sticky[^}]*order:\s*-1/);
        expect(css).toMatch(/@media \(max-width: 768px\)\s*\{[^}]*#market-category-board\s*\{\s*display:\s*none/);
    });
    it('moves the mark when another item opens, without redrawing the row', () => {
        renderCategoryBoard(document);
        const tiles = [...board().querySelectorAll('button')];
        document.querySelector('[data-market-code="UIFA7"]')!.setAttribute('aria-expanded', 'true');
        markOpenTile(document);
        expect(tiles.map((tile) => tile.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
        expect(board().querySelector('button')).toBe(tiles[0]);
        expect(readFileSync(resolve(process.cwd(), 'src/scripts/index.ts'), 'utf8').match(/markOpenTile\(\)/g)).toHaveLength(3);
    });
    it('stays below the alert banner while the page scrolls', () => {
        const css = readFileSync(resolve(process.cwd(), 'src/styles/index.css'), 'utf8');
        expect(css).toMatch(/\.market-category-board\s*\{[^}]*top:\s*var\(--sticky-top/);
        expect(readFileSync(resolve(process.cwd(), 'src/components/MarketHeat.astro'), 'utf8')).toContain("'--sticky-top'");
    });
    it('opens the first item so the space below is never empty, and a second tap does not close it', () => {
        const clicked: string[] = [];
        document.querySelectorAll<HTMLButtonElement>('[data-market-code]').forEach((button) => button.addEventListener('click', () => {
            clicked.push(button.dataset.marketCode!);
            button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'));
            renderCategoryBoard(document);
        }));
        renderCategoryBoard(document);
        openFirstTile(document);
        expect(clicked).toEqual(['RSFA7']);
        const first = board().querySelector<HTMLButtonElement>('button')!;
        expect(first.getAttribute('aria-pressed')).toBe('true');
        first.click();
        openFirstTile(document);
        expect(clicked).toEqual(['RSFA7']);
    });
});
