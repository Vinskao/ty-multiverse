// 人物顯示名稱：中文模式用原名（nameOriginal），英文模式用羅馬字名稱（codeName）。
export type NamedPerson = { name?: string | null; nameOriginal?: string | null; codeName?: string | null };
type NameLang = 'zh' | 'en';
type AppLangApi = { get: () => string; onChange: (callback: () => void) => unknown };

const appLang = () => (window as unknown as { AppLang?: AppLangApi }).AppLang;

export function nameLang(): NameLang {
  const code = appLang()?.get() ?? (document.documentElement.lang || localStorage.getItem('site_language') || 'en');
  return code.startsWith('zh') ? 'zh' : 'en';
}

export function displayName(person: NamedPerson, lang: NameLang = nameLang()): string {
  const order = lang === 'en' ? [person.codeName, person.nameOriginal, person.name] : [person.nameOriginal, person.name];
  return order.map((value) => value?.trim()).find(Boolean) ?? '';
}

function paint(element: HTMLElement, lang: NameLang) {
  const value = (lang === 'en' ? element.dataset.nameEn : element.dataset.nameZh) ?? '';
  if (element instanceof HTMLImageElement) element.alt = value;
  else element.textContent = value;
}

let subscribedTo: AppLangApi | undefined;

/** Writes the name into an element (alt for images) and keeps it right when the language is switched. */
export function setPersonName(element: HTMLElement, person: NamedPerson) {
  element.dataset.nameZh = displayName(person, 'zh');
  element.dataset.nameEn = displayName(person, 'en');
  paint(element, nameLang());
  const api = appLang();
  if (api && api !== subscribedTo) {
    subscribedTo = api;
    api.onChange(() => document.querySelectorAll<HTMLElement>('[data-name-en]').forEach((node) => paint(node, nameLang())));
  }
}
