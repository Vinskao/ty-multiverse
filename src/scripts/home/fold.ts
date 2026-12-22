// The home page folds its long areas to one row each; anything that jumps inside one opens it first (tests/home/homeFold.test.ts).
export function openFold(target: Element | null | undefined) {
    for (let fold = target?.closest('details'); fold; fold = fold.parentElement?.closest('details')) fold.open = true;
}

const fromHash = (hash: string) => {
    try { return hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null; } catch { return null; }
};
let bound = false;

export function initFolds() {
    const target = fromHash(location.hash);
    if (target?.closest('.home-fold:not([open])')) { openFold(target); target.scrollIntoView(); }
    if (bound) return;
    bound = true;
    document.addEventListener('click', (event) => {
        const el = event.target instanceof Element ? event.target : null;
        if (el?.closest('[data-report-topic]')) return openFold(document.getElementById('market-reports'));
        const link = el?.closest<HTMLAnchorElement>('a[href*="#"]');
        if (link && link.pathname === location.pathname) openFold(fromHash(link.hash));
    }, { capture: true });
}
