// The home feature wall drifts by itself and can also be swiped or dragged. Each row is a horizontal scroller holding
// four copies of its tiles; the position is wrapped by one copy's width, so it never reaches an end.

/** `position` moved back into the middle band [period / 2, period * 1.5), where the same tiles are on screen. */
export function wrapPosition(position: number, period: number): number {
  if (period <= 0) return position;
  const start = period / 2;
  return start + ((((position - start) % period) + period) % period);
}

const RESUME_MS = 2500;

export function initFeatureWall(): void {
  document.querySelectorAll<HTMLElement>('.feature-wall-row:not([data-ready])').forEach((row) => {
    row.dataset.ready = 'true';
    const tiles = row.querySelectorAll<HTMLElement>('li');
    const copy = tiles.length / 4;
    const period = () => (tiles[copy] && tiles[0] ? tiles[copy].offsetLeft - tiles[0].offsetLeft : 0);
    const speed = Number(row.dataset.speed) || 14; // px per second; negative drifts the other way
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let position = period() / 2;
    let resumeAt = 0;
    let hovered = false;
    let focused = false;
    let drag: { x: number; from: number; moved: boolean } | null = null;
    let dragged = false;
    let last = 0;
    row.scrollLeft = position;

    const hold = () => { resumeAt = performance.now() + RESUME_MS; };
    row.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovered = true; });
    row.addEventListener('pointerleave', () => { hovered = false; drag = null; });
    row.addEventListener('focusin', () => { focused = true; });
    row.addEventListener('focusout', () => { focused = false; });
    row.addEventListener('touchstart', hold, { passive: true });
    row.addEventListener('touchmove', hold, { passive: true });
    row.addEventListener('wheel', hold, { passive: true });
    // Touch scrolls natively; a mouse needs click-and-drag.
    row.addEventListener('pointerdown', (e) => {
      dragged = false;
      if (e.pointerType === 'mouse' && e.button === 0) drag = { x: e.clientX, from: row.scrollLeft, moved: false };
    });
    row.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const by = e.clientX - drag.x;
      if (Math.abs(by) > 5) drag.moved = dragged = true;
      if (drag.moved) row.scrollLeft = wrapPosition(drag.from - by, period());
    });
    row.addEventListener('pointerup', () => { drag = null; hold(); });
    // A drag must not open the tile it ended on.
    row.addEventListener('click', (e) => { if (dragged) { e.preventDefault(); dragged = false; } }, true);
    row.addEventListener('dragstart', (e) => e.preventDefault());

    const step = (now: number) => {
      if (!row.isConnected) return;
      const elapsed = last ? Math.min(now - last, 100) / 1000 : 0;
      last = now;
      if (drag || hovered || focused || now < resumeAt || still) {
        position = row.scrollLeft;
        // Wrap only once a swipe has settled, so momentum scrolling is not cut off.
        if (!drag && now >= resumeAt - RESUME_MS + 400) {
          const wrapped = wrapPosition(position, period());
          if (Math.abs(wrapped - position) > 1) row.scrollLeft = position = wrapped;
        }
      } else {
        position = wrapPosition(position + speed * elapsed, period());
        row.scrollLeft = position;
      }
      requestAnimationFrame(step);
    };
    // Momentum after a swipe keeps firing scroll events; stay out of the way until it stops.
    row.addEventListener('scroll', () => { if (Math.abs(row.scrollLeft - position) > 2) hold(); }, { passive: true });
    requestAnimationFrame(step);
  });
}
