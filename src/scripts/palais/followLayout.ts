/**
 * The names under the characters live in one shared layer and are placed by measured coordinates, so they do not move with the cards
 * by themselves. This asks for a new placement whenever the cards are added, reordered, moved to another row or zoomed.
 * Before 2026-12-29 the sorting by power (which arrives after the cards) left every name where its card used to be.
 */
export function followLayout(container: HTMLElement, relayout: () => void): void {
  const isCards = (target: Node) => target === container || Boolean((target as Element).closest?.('.army-groups'));
  new MutationObserver(records => { if (records.some(record => isCards(record.target))) relayout(); })
    .observe(container, { childList: true, subtree: true });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => relayout()).observe(container);
}

/** As wide as the card, but never wider than the step to the nearest neighbour in the same row: cards overlap, their names must not. */
export function labelWidth(card: HTMLElement): number {
  const own = card.getBoundingClientRect(), centre = own.left + own.width / 2;
  const steps = [card.previousElementSibling, card.nextElementSibling].flatMap(other => {
    const rect = other?.getBoundingClientRect();
    return rect && rect.width && Math.abs(rect.bottom - own.bottom) < 1 ? [Math.abs(rect.left + rect.width / 2 - centre)] : [];
  });
  return Math.min(own.width, ...steps.filter(step => step > 0));
}
