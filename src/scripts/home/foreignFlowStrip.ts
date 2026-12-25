import { foreignFlowView } from '../market/foreignFlow';
import { onLanguage } from '../lang/onLanguage';

// Home strip: did foreign investors buy or sell big in the Taiwan cash market? It stays hidden until data arrives (a one-line
// extra: an empty strip would only look broken). Backend: maya-sawa docs/INSTITUTIONAL_TOTAL.md
export async function initForeignFlowStrip(url: string, lang: 'zh' | 'en'): Promise<void> {
  const strip = document.getElementById('foreign-flow-strip');
  if (!strip) return;
  try {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) return;
    const data = await response.json();
    const render = (code: 'zh' | 'en') => {
      const view = foreignFlowView(data, code);
      if (!view) return;
      strip.dataset.tone = view.tone;
      strip.dataset.big = String(view.big);
      strip.querySelector('.foreign-flow-badge')!.textContent = view.badge;
      strip.querySelector('.foreign-flow-text')!.textContent = view.text;
      strip.hidden = false;
    };
    render(lang);
    onLanguage(render);
  } catch {
    // leave the strip hidden
  }
}
