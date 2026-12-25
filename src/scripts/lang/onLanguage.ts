/** Runs `redraw` whenever the reader switches language, until the page is left. For text a script writes from data it holds. */
export function onLanguage(redraw: (code: 'zh' | 'en') => void): void {
  const appLang = (window as unknown as { AppLang?: { onChange?: (callback: (event: { code: string }) => void) => () => void } }).AppLang;
  const stop = appLang?.onChange?.(({ code }) => redraw(code === 'zh' ? 'zh' : 'en'));
  if (stop) document.addEventListener('astro:before-swap', stop, { once: true });
}
