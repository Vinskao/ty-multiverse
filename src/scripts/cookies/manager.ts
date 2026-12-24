import { COOKIE_CONSENT_STORAGE_KEY, READER_ID_KEY, readCookieConsent, saveCookieConsent, type CookieConsentChoice } from './consent';

const copy = {
  zh: {
    settings: '設定', menu: '設定選單', account: '帳號設定', change: '變更 Cookie 設定', privacy: '隱私權說明', title: 'Cookie 與隱私選擇',
    intro: '必要 Cookie 用於登入、網站安全與保存你的選擇。廣告 Cookie 預設開啟，讓廣告正常顯示；你可在這裡關閉。匿名使用統計預設開啟，只記錄一組隨機代號與讀了哪些研究，不載入第三方分析工具，也可在這裡關閉。',
    necessary: '必要 Cookie（固定開啟）', analytics: '匿名使用統計（預設開啟）', advertising: '廣告 Cookie（預設開啟）',
    accept: '知道了', reject: '僅必要 Cookie', customize: '設定', save: '儲存偏好', close: '關閉',
    banner: '網站使用必要 Cookie、廣告 Cookie 與匿名使用統計。你可以開啟設定查看、變更或關閉非必要項目。',
  },
  en: {
    settings: 'Settings', menu: 'Settings menu', account: 'Account settings', change: 'Change cookie settings', privacy: 'Privacy notice', title: 'Cookie and privacy choices',
    intro: 'Necessary cookies support sign-in, site security and saving your choices. Advertising cookies are on by default so ads can display; you can turn them off here. Anonymous usage statistics are on by default: a random code and which research was opened, with no third-party analytics tool. You can turn them off here too.',
    necessary: 'Necessary cookies (always on)', analytics: 'Anonymous usage statistics (on by default)', advertising: 'Advertising cookies (on by default)',
    accept: 'Got it', reject: 'Necessary only', customize: 'Settings', save: 'Save preferences', close: 'Close',
    banner: 'This site uses necessary cookies, advertising cookies and anonymous usage statistics. Open settings to review, change or turn off the optional ones.',
  },
};

export function mountCookieConsent(root: ParentNode = document): void {
  const panel = root.querySelector<HTMLElement>('[data-cookie-consent]');
  if (!panel || panel.dataset.bound === 'true') return;
  panel.dataset.bound = 'true';
  // The gear and its menu sit in the nav; the notice and the choices window beside the page (CookieNotice.astro).
  const windows = root.querySelector<HTMLElement>('[data-cookie-windows]') ?? panel;
  const parts = [...new Set([panel, windows])];
  const banner = windows.querySelector<HTMLElement>('[data-cookie-banner]');
  const menu = panel.querySelector<HTMLElement>('[data-cookie-menu]');
  const dialog = windows.querySelector<HTMLDialogElement>('[data-cookie-dialog]');
  const analytics = windows.querySelector<HTMLInputElement>('[data-cookie-analytics]');
  const advertising = windows.querySelector<HTMLInputElement>('[data-cookie-advertising]');
  const gear = panel.querySelector<HTMLButtonElement>('[data-cookie-gear]');
  if (!banner || !menu || !dialog || !analytics || !advertising || !gear) return;

  const language = () => (window as Window & { AppLang?: { get?: () => string } }).AppLang?.get?.().toLowerCase().startsWith('en') ? 'en' : 'zh';
  const translate = () => {
    const strings = copy[language()];
    parts.flatMap(part => [...part.querySelectorAll<HTMLElement>('[data-cookie-copy]')]).forEach(el => {
      const key = el.dataset.cookieCopy as keyof typeof strings | undefined;
      if (key) el.textContent = strings[key];
    });
    gear.setAttribute('aria-label', strings.settings);
    menu.setAttribute('aria-label', strings.menu);
  };
  const saved = () => readCookieConsent(localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY));
  const openPreferences = () => {
    const state = saved();
    analytics.checked = state?.analytics ?? true;
    advertising.checked = state?.advertising ?? true;
    menu.hidden = true;
    gear.setAttribute('aria-expanded', 'false');
    if (!dialog.open) dialog.showModal();
  };
  const persist = (choice: CookieConsentChoice) => {
    localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, saveCookieConsent(choice));
    if (!choice.analytics) localStorage.removeItem(READER_ID_KEY); // turning statistics off forgets the reader id at once
    banner.hidden = true;
    menu.hidden = true;
    gear.setAttribute('aria-expanded', 'false');
    dialog.close();
    window.dispatchEvent(new CustomEvent('cookie-consent:changed', { detail: readCookieConsent(localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY)) }));
  };

  gear.addEventListener('click', () => {
    menu.hidden = !menu.hidden;
    gear.setAttribute('aria-expanded', String(!menu.hidden));
  });
  parts.flatMap(part => [...part.querySelectorAll('[data-cookie-open-preferences]')]).forEach(button => button.addEventListener('click', openPreferences));
  windows.addEventListener('click', event => {
    const action = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-cookie-accept], [data-cookie-reject]');
    if (action?.matches('[data-cookie-accept]')) persist({ analytics: true, advertising: true });
    if (action?.matches('[data-cookie-reject]')) persist({ analytics: false, advertising: false });
  });
  windows.querySelector('[data-cookie-save]')?.addEventListener('click', () => persist({ analytics: analytics.checked, advertising: advertising.checked }));
  windows.querySelector('[data-cookie-close]')?.addEventListener('click', () => dialog.close());
  document.addEventListener('click', event => {
    if (!panel.contains(event.target as Node)) {
      menu.hidden = true;
      gear.setAttribute('aria-expanded', 'false');
    }
  });
  const applyState = () => { banner.hidden = !!saved(); };
  translate();
  applyState();
  document.addEventListener('astro:page-load', translate);
  (window as Window & { AppLang?: { onChange?: (callback: () => void) => (() => void) } }).AppLang?.onChange?.(translate);
}
