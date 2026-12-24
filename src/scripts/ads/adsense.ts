// Google AdSense on the standalone entries (/tools/*) and nowhere else (docs/ADVERTISING.md, docs/STANDALONE_TOOLS.md).
export const ADSENSE_CLIENT = 'ca-pub-7199302788563175';
/** The ad unit number from the AdSense console. Empty until Google has approved the site: then there is no space, no label and no request. */
export const ADSENSE_TOOL_UNIT = '';

/** Loads the ad after the visitor has agreed to advertising cookies. Returns whether the ad was asked for. */
export function mountToolAd(doc: Document, allowed: boolean, unit: string = ADSENSE_TOOL_UNIT): boolean {
  const box = doc.querySelector<HTMLElement>('[data-tool-ad]');
  if (!box || !unit) return false;
  box.hidden = !allowed;
  if (!allowed || box.dataset.loaded) return Boolean(box.dataset.loaded) && allowed;
  box.dataset.loaded = 'true';
  const ad = doc.createElement('ins');
  ad.className = 'adsbygoogle';
  Object.assign(ad.dataset, { adClient: ADSENSE_CLIENT, adSlot: unit, adFormat: 'auto', fullWidthResponsive: 'true' });
  box.append(ad);
  const script = doc.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
  doc.head.append(script);
  const view = doc.defaultView as (Window & { adsbygoogle?: unknown[] }) | null;
  if (view) (view.adsbygoogle ??= []).push({});
  return true;
}
