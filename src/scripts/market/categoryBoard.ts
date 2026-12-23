// The right column of the stocks area shows the items of the category picked on the left (tests/market/categoryBoard.test.ts).
// It mirrors the visible holdings rows, so there is one source for prices; a tile opens its chart through its row.
export function renderCategoryBoard(root: Document = document) {
    const board = root.getElementById('market-category-board');
    if (!board) return;
    const rows = Array.from(root.querySelectorAll<HTMLButtonElement>('#market-auto-list .market-holding-industry:not([hidden]) [data-market-code]'));
    board.replaceChildren(...rows.map((row) => {
        const tile = root.createElement('button');
        tile.type = 'button';
        tile.className = 'market-board-tile';
        tile.dataset.code = row.dataset.marketCode;
        for (const selector of ['.market-watch-instrument strong', '.market-watch-instrument small', '.market-watch-price strong', '.market-watch-price small']) {
            const source = row.querySelector(selector);
            if (source) tile.append(source.cloneNode(true));
        }
        tile.setAttribute('aria-pressed', String(row.getAttribute('aria-expanded') === 'true'));
        // A second tap keeps the details open; the row itself toggles.
        tile.addEventListener('click', () => { if (row.getAttribute('aria-expanded') !== 'true') row.click(); });
        return tile;
    }));
}

/** Marks the tile whose details are open; the row keeps its scroll position. */
export function markOpenTile(root: Document = document) {
    const open = root.querySelector<HTMLElement>('#market-auto-list [data-market-code][aria-expanded="true"]')?.dataset.marketCode;
    root.querySelectorAll<HTMLElement>('#market-category-board .market-board-tile').forEach((tile) => tile.setAttribute('aria-pressed', String(tile.dataset.code === open)));
}

/** Opens the first item when nothing is open, so the space under the row always shows something. */
export function openFirstTile(root: Document = document) {
    if (root.querySelector('[data-market-symbol="TXF"][aria-expanded="true"], #market-auto-list [data-market-code][aria-expanded="true"]')) return;
    root.querySelector<HTMLButtonElement>('#market-category-board .market-board-tile')?.click();
}
