import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderCategoryBoard } from '../../src/scripts/market/categoryBoard';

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
    it('sits in the right column, and CSS swaps it with the open chart and drops it on phones', () => {
        const page = readFileSync(resolve(process.cwd(), 'src/pages/index.astro'), 'utf8');
        expect(page).toMatch(/id="market-chart-section"[\s\S]*id="market-category-board"/);
        const css = readFileSync(resolve(process.cwd(), 'src/styles/index.css'), 'utf8');
        expect(css).toMatch(/:has\(#market-instrument-detail:not\(\[hidden\]\)\) #market-category-board\s*\{\s*display:\s*none/);
        expect(css).toMatch(/:has\(#market-category-board:not\(:empty\)\) #market-chart-placeholder\s*\{\s*display:\s*none/);
        expect(css).toMatch(/@media \(max-width: 768px\)\s*\{[^}]*#market-category-board\s*\{\s*display:\s*none/);
    });
});
