import { foreignFlowView } from '../market/foreignFlow';

// Home strip: did foreign investors buy or sell big in the Taiwan cash market? It stays hidden until data arrives (a one-line
// extra: an empty strip would only look broken). Backend: maya-sawa docs/INSTITUTIONAL_TOTAL.md
export async function initForeignFlowStrip(url: string, lang: 'zh' | 'en'): Promise<void> {
  const strip = document.getElementById('foreign-flow-strip');
  if (!strip) return;
  try {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) return;
    const view = foreignFlowView(await response.json(), lang);
    if (!view) return;
    strip.dataset.tone = view.tone;
    strip.dataset.big = String(view.big);
    strip.querySelector('.foreign-flow-badge')!.textContent = view.badge;
    strip.querySelector('.foreign-flow-text')!.textContent = view.text;
    strip.hidden = false;
  } catch {
    // leave the strip hidden
  }
}
