/** Account-only blocks (portfolio, allocation, daily history) stay hidden until the visitor is signed in. */
export function setAccountSections(root: ParentNode, signedIn: boolean) {
    root.querySelectorAll<HTMLElement>('[data-account-only]').forEach((element) => { element.hidden = !signedIn; });
}

let arrived: Element | null = null;

/**
 * Go to /#zone-account once the zone is there: the browser looks for it while it is still hidden and stays at the top.
 * Called when the zone appears and again when its figures are in (`last`), unless the reader has moved in between.
 */
export function goToAccount(last = false) {
    const zone = document.getElementById('zone-account');
    if (!zone || zone.hidden || arrived === zone || location.hash !== '#zone-account') return;
    zone.scrollIntoView({ block: 'start' });
    if (last) { arrived = zone; return; }
    const stay = () => { arrived = zone; };
    for (const event of ['wheel', 'touchstart', 'keydown', 'mousedown']) window.addEventListener(event, stay, { once: true, passive: true });
}
