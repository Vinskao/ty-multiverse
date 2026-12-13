// 人物顯示名稱：中文模式用 firstName／lastName（中日文姓在前），英文模式用 codeFirstName／codeLastName；稱號另存 title。
export type NamedPerson = {
  name?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  codeFirstName?: string | null;
  codeLastName?: string | null;
  title?: string | null;
};
type NameLang = 'zh' | 'en';
type AppLangApi = { get: () => string; onChange: (callback: () => void) => unknown };

const appLang = () => (window as unknown as { AppLang?: AppLangApi }).AppLang;

export function nameLang(): NameLang {
  const code = appLang()?.get() ?? (document.documentElement.lang || localStorage.getItem('site_language') || 'en');
  return code.startsWith('zh') ? 'zh' : 'en';
}

const CJK = /[぀-ヿ㐀-鿿]/;

function fullName(first?: string | null, last?: string | null): string {
  const parts = [first?.trim(), last?.trim()];
  if (CJK.test(parts.join(''))) return parts.reverse().filter(Boolean).join('');
  return parts.filter(Boolean).join(' ');
}

function includesName(title: string, name?: string | null): boolean {
  const normalized = name?.trim().toLowerCase();
  if (!normalized) return false;
  const words = title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ');
  return ` ${words} `.includes(` ${normalized} `);
}

export function displayName(person: NamedPerson, lang: NameLang = nameLang()): string {
  const own = fullName(person.firstName, person.lastName);
  const base = (lang === 'en' && fullName(person.codeFirstName, person.codeLastName)) || own || person.name?.trim() || '';
  const title = person.title?.trim();
  if (!title) return base;
  if (!base || includesName(title, base)) return title;
  if ([person.name, person.firstName, person.codeFirstName, person.codeLastName].some((name) => includesName(title, name))) {
    return lang === 'zh' && CJK.test(base) ? `${base} · ${title}` : title;
  }
  return /^(the|from) /.test(title) ? `${base} ${title}` : `${title} ${base}`;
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
