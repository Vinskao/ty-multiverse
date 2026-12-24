// "Sign in to IB": starts the ib-login program on the owner's own computer through the ib-login: link type
// (maya-sawa ibkr-gateway/install-button.ps1 registers it once). The website cannot sign in by itself: IBKR wants the
// password and the phone approval from a person, and the gateway, which can place orders, has no public address.
type Options = { zh: boolean; windows: boolean; open: (url: string) => void; check: () => Promise<boolean> };

export const POLL_MS = 20_000;
export const POLL_TIMES = 36; // 12 minutes, as long as the login program waits
const COMMAND = 'ib-login';

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') =>
  Object.assign(document.createElement(tag), { textContent: text, className });

export function ibLoginControl({ zh, windows, open, check }: Options): HTMLElement {
  const box = make('div', '', 'market-automation-login');
  if (!windows) {
    box.append(make('p', zh ? '請在裝好 ib-login 的電腦上打開這一頁，再按「登入 IB」。' : 'Open this page on the computer that has ib-login, then press “Sign in to IB”.'));
    return box;
  }
  const button = Object.assign(make('button', zh ? '登入 IB' : 'Sign in to IB'), { type: 'button' as const });
  const state = make('p');
  const help = make('details', '', 'ui-rule');
  help.append(make('summary', zh ? '沒有跳出視窗？' : 'No window opened?'),
    make('p', zh ? '這台電腦要先安裝一次按鈕（ibkr-gateway/install-button.ps1）。也可以在任何終端機輸入：' : 'Install the button once on this computer (ibkr-gateway/install-button.ps1), or type this in any terminal:'),
    make('code', COMMAND));
  box.append(button, state, help);

  button.addEventListener('click', async () => {
    button.disabled = true;
    state.setAttribute('aria-busy', 'true');
    state.textContent = zh ? '登入視窗會在這台電腦打開。輸入 IB 帳密並用手機核准，完成後這裡會自動更新。'
      : 'The login window opens on this computer. Enter your IB name and password, approve on your phone; this updates by itself.';
    open(`${COMMAND}:`);
    for (let turn = 0; turn < POLL_TIMES; turn++) {
      await new Promise(resolve => setTimeout(resolve, POLL_MS));
      if (await check().catch(() => false)) return;
    }
    button.disabled = false;
    state.removeAttribute('aria-busy');
    state.textContent = zh ? '還沒有看到登入完成，可以再按一次。' : 'The login has not been seen yet. You can press again.';
  });
  return box;
}
