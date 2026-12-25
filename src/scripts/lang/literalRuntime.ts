import dict from '../../storages/literalEn.json';
import { createLiteralTranslator } from './literal';
import { companyNames } from './companyNames';

type AppLangApi = { get: () => string; onChange: (callback: (event: { code: string }) => void) => () => void };

const translator = createLiteralTranslator(dict as Record<string, string>);
let observer: MutationObserver | null = null;
let stopListening: (() => void) | null = null;
let busy = false;

const currentLanguage = (): 'zh' | 'en' => ((window as unknown as { AppLang?: AppLangApi }).AppLang?.get() === 'zh' ? 'zh' : 'en');

function run(root: Node = document.body) {
  if (busy) return;
  busy = true;
  try {
    translator.apply(root, currentLanguage());
    const title = document.head.querySelector('title');
    if (title) translator.apply(title, currentLanguage()); // the name on the browser tab
  } finally { busy = false; }
}

let named = false;
/** Company names in English, asked for the first time somebody reads the site in English. */
async function nameCompanies() {
  if (named || currentLanguage() !== 'en') return;
  named = true;
  const names = await companyNames();
  if (!names) { named = false; return; }
  translator.learn(names);
  if (currentLanguage() === 'en') run();
}

/** English layer for Chinese-written pages (Learn, API, QA bot): runs now, on language change, and on content the page adds later. */
export function startLiteralTranslation() {
  const appLang = (window as unknown as { AppLang?: AppLangApi }).AppLang;
  if (!appLang) return;
  run();
  void nameCompanies();
  stopListening?.();
  stopListening = appLang.onChange(() => { run(); void nameCompanies(); });
  observer?.disconnect();
  observer = new MutationObserver((records) => {
    if (busy || currentLanguage() === 'zh') return;
    for (const record of records) {
      if (record.type === 'characterData') run(record.target.parentElement ?? document.body);
      else record.addedNodes.forEach((node) => run(node));
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
}
