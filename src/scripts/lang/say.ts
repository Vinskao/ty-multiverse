/** One sentence in the reader's language, for text the translation layer cannot reach: alerts, and errors built in a script. */
export const say = (zh: string, en: string): string =>
  ((window as { AppLang?: { get?: () => string } }).AppLang?.get?.() === 'zh' ? zh : en);
