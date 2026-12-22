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
        tile.addEventListener('click', () => row.click());
        return tile;
    }));
}
