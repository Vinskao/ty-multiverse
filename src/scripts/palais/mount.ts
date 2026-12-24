// Starts a Palais module whenever its page is shown. The site changes pages without reloading (ClientRouter), so
// DOMContentLoaded and window.onload never fire for somebody who clicks a card on /palais: Fight, Levels and the
// character wall stayed empty that way until 2026-12-24.
export function mountOnPage(selector: string, mount: (root: HTMLElement, signal: AbortSignal) => unknown, doc: Document = document) {
  let current: { root: HTMLElement; stop: AbortController } | null = null;
  const stop = () => { current?.stop.abort(); current = null; };
  const start = () => {
    const root = doc.querySelector<HTMLElement>(selector);
    if (!root || current?.root === root) return;
    stop();
    current = { root, stop: new AbortController() };
    void mount(root, current.stop.signal);
  };
  doc.addEventListener('astro:page-load', start);
  doc.addEventListener('astro:before-swap', stop);
  if (doc.readyState !== 'loading') start(); else doc.addEventListener('DOMContentLoaded', start, { once: true });
}
