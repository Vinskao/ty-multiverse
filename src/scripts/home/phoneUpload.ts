// The iPhone shortcut on /vitality: makes and stops the member's upload key, and copies the values the shortcut needs.
type Ask = (path?: string, init?: RequestInit) => Promise<any>;
export type PhoneState = { signedIn: boolean; founder: boolean; hasKey: boolean };

export function initPhoneUpload(page: ParentNode, ask: Ask, t: (zh: string, en: string) => string): (now?: PhoneState) => void {
  const root = page.querySelector<HTMLDetailsElement>('[data-phone]');
  if (!root) return () => {};
  const part = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-phone-${name}]`)!;
  const [note, make, stop, shown, key] = [part('note'), part<HTMLButtonElement>('make'), part<HTMLButtonElement>('stop'), part('shown'), part<HTMLInputElement>('key')];
  let state: PhoneState = { signedIn: false, founder: false, hasKey: false };
  let busy: '' | 'make' | 'stop' = '';
  let failed = false;
  let sure = false;

  const label = () => {
    const member = state.signedIn && !state.founder;
    note.textContent = failed ? t('沒有成功，請再按一次。', 'That did not work. Please press again.')
      : !state.signedIn ? t('先登入，這裡就會出現你的上傳金鑰。', 'Sign in first, and your upload key appears here.')
      : state.founder ? t('你的手機已經有自己的捷徑，和這一頁是同一份紀錄，不用重新設定。', 'Your phone already has its own shortcut into the same records. There is nothing to set up.')
      : key.value ? t('只顯示這一次，請現在複製。它只能新增運動，不能讀取或刪除你的紀錄。', 'Shown only this once, so copy it now. It can only add workouts; it cannot read or delete your records.')
      : state.hasKey ? t('你已經有一把金鑰。重新產生後，舊的會立刻失效。', 'You already have a key. Making a new one stops the old one at once.')
      : t('每個人一把，捷徑靠它認出你。', 'Everybody has their own; it tells the site who you are.');
    make.hidden = !member;
    make.disabled = stop.disabled = Boolean(busy);
    make.setAttribute('aria-busy', String(busy === 'make'));
    make.textContent = busy === 'make' ? t('產生中…', 'Making…') : state.hasKey ? t('重新產生金鑰', 'Make a new key') : t('產生上傳金鑰', 'Make my upload key');
    stop.hidden = !member || !state.hasKey;
    stop.setAttribute('aria-busy', String(busy === 'stop'));
    stop.textContent = busy === 'stop' ? t('停用中…', 'Stopping…') : sure ? t('確定停用？再按一次', 'Stop it? Press again') : t('停用金鑰', 'Stop the key');
    shown.hidden = !key.value;
  };
  const run = async (what: 'make' | 'stop') => {
    busy = what; failed = false; label();
    try {
      const answer = await ask('/phone-key', { method: what === 'make' ? 'POST' : 'DELETE' });
      key.value = what === 'make' ? answer.key : '';
      state = { ...state, hasKey: what === 'make' };
    } catch (error) { console.warn('Upload key not changed', (error as Error)?.message); failed = true; }
    busy = ''; sure = false; label();
  };
  make.addEventListener('click', () => void run('make'));
  stop.addEventListener('click', () => { if (sure) void run('stop'); else { sure = true; label(); } });
  root.querySelectorAll<HTMLButtonElement>('[data-phone-copy]').forEach(button => button.addEventListener('click', async () => {
    const text = button.dataset.phoneCopy || key.value;
    const say = (zh: string, en: string) => { button.textContent = t(zh, en); setTimeout(() => { button.textContent = t('複製', 'Copy'); }, 2000); };
    try { await navigator.clipboard.writeText(text); say('已複製', 'Copied'); } catch { say('請長按選取', 'Press and hold to select'); }
  }));
  return now => {
    if (now) {
      if (!now.signedIn) key.value = '';
      if (now.signedIn !== state.signedIn || !root.dataset.ready) root.open = !(now.founder || now.hasKey);
      root.dataset.ready = 'true';
      state = now;
    }
    label();
  };
}
