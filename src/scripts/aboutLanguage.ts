import { writeWait } from './loading/loading';
let latestSwap = 0;

export interface AboutLanguageController {
  onChange(callback: (event: { code: string }) => void): () => void;
  get(): string;
  set(code: 'zh' | 'en'): void;
}

function normalizeLanguage(code: string | null | undefined): 'zh' | 'en' {
  return code?.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

/** The language of the text on screen. The address and <html lang> already name the new one while a switch is under way. */
export function renderedAboutLanguage(): 'zh' | 'en' {
  return normalizeLanguage(document.querySelector<HTMLElement>('main.about-mono')?.dataset.language ?? document.documentElement.dataset.defaultLanguage);
}

/** Keep the shared language toggle and About's server-rendered profile in sync. */
export function bindAboutLanguage(appLang: AboutLanguageController): () => void {
  return appLang.onChange(({ code }) => {
    const nextLanguage = normalizeLanguage(code);
    if (renderedAboutLanguage() === nextLanguage) {
      cancelAboutSwap(); // the reader changed their mind: text still on its way must not replace the page
      return;
    }

    void replaceAboutContent(nextLanguage).then((updated) => {
      if (!updated) appLang.set(renderedAboutLanguage());
    });
  });
}

function cancelAboutSwap(): void {
  latestSwap += 1;
  document.querySelector('main.about-mono')?.removeAttribute('aria-busy');
  const status = document.querySelector<HTMLElement>('[data-about-language-status]');
  if (status) status.hidden = true;
}

function showLanguageFailure(language: 'zh' | 'en'): false {
  document.querySelector('main.about-mono')?.removeAttribute('aria-busy');
  const status = document.querySelector<HTMLElement>('[data-about-language-status]');
  if (status) {
    status.textContent = language === 'zh'
      ? '語言切換失敗，請稍後再試。'
      : 'Language could not be changed. Please try again.';
    status.hidden = false;
  }
  return false;
}

function showLanguageProgress(language: 'zh' | 'en') {
  const status = document.querySelector<HTMLElement>('[data-about-language-status]');
  if (status) {
    writeWait(status, language === 'zh' ? '語言切換中…' : 'Switching language…');
    status.hidden = false;
  }
  document.querySelector('main.about-mono')?.setAttribute('aria-busy', 'true');
}

const SWITCH_TIMEOUT_MS = 20_000;
const PROGRESS_DELAY_MS = 300;

// The other language's server render takes 1-5 s, so it is fetched in the background once the page is idle; a switch then
// swaps from this copy instantly. Cleared on reload (and a stale copy is replaced by the next prefetch).
const prefetched = new Map<'zh' | 'en', string>();

function languageUrl(language: 'zh' | 'en'): string {
  const url = new URL(window.location.href);
  url.searchParams.set('lang', language);
  return url.toString();
}

export function clearAboutPrefetch(): void {
  prefetched.clear();
}

const prefetching = new Set<'zh' | 'en'>();
export async function prefetchAboutLanguage(language: 'zh' | 'en'): Promise<void> {
  if (prefetching.has(language)) return;
  prefetching.add(language);
  try {
    const response = await fetch(languageUrl(language), { cache: 'no-store', credentials: 'same-origin' });
    if (response.ok) prefetched.set(language, await response.text());
  } catch {
    // best effort: a switch simply fetches on demand
  } finally {
    prefetching.delete(language);
  }
}

let underway: { language: 'zh' | 'en'; request: number; done: Promise<boolean> } | undefined;

/**
 * Fetch the server-rendered language variant and replace only the About profile DOM. The page starts up twice (module load and
 * astro:page-load); the second call joins the first instead of throwing its answer away and waiting for another (2026-12-25).
 */
export function replaceAboutContent(language: 'zh' | 'en'): Promise<boolean> {
  if (underway?.language === language && underway.request === latestSwap) return underway.done;
  const done = swapAboutContent(language);
  const mine = { language, request: latestSwap, done };
  underway = mine;
  void done.finally(() => { if (underway === mine) underway = undefined; });
  return done;
}

async function swapAboutContent(language: 'zh' | 'en'): Promise<boolean> {
  const requestId = ++latestSwap;
  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set('lang', language);

  const cached = prefetched.get(language);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SWITCH_TIMEOUT_MS);
  const progressTimer = cached ? undefined : setTimeout(() => { if (requestId === latestSwap) showLanguageProgress(language); }, PROGRESS_DELAY_MS);
  try {
    let html = cached;
    if (html === undefined) {
      const response = await fetch(nextUrl.toString(), { cache: 'no-store', credentials: 'same-origin', signal: controller.signal });
      if (requestId !== latestSwap) return true;
      if (!response.ok) return showLanguageFailure(language);
      html = await response.text();
    }
    if (requestId !== latestSwap) return true;
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    const currentProfile = document.querySelector('main.about-mono');
    const nextProfile = parsed.querySelector('main.about-mono');
    if (!currentProfile || !nextProfile) return showLanguageFailure(language);

    currentProfile.replaceWith(document.importNode(nextProfile, true));
    window.history.replaceState(null, '', `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
    document.documentElement.lang = language === 'zh' ? 'zh-Hant' : 'en';
    document.documentElement.dataset.defaultLanguage = language;
    document.title = language === 'zh' ? '關於｜TY Multiverse' : 'About | TY Multiverse';
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (description) {
      description.content = language === 'zh' ? 'TY Multiverse 的產品故事、創辦人與團隊。' : 'The story, founder and team behind TY Multiverse.';
    }
    document.dispatchEvent(new CustomEvent('about:content-updated', { detail: { language } }));
    document.dispatchEvent(new Event('tym:mermaid-refresh'));
    return true;
  } catch {
    if (requestId !== latestSwap) return true;
    return showLanguageFailure(language);
  } finally {
    clearTimeout(timer);
    clearTimeout(progressTimer);
  }
}
