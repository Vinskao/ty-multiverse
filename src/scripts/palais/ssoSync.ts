// Owner-only panel on /palais: preview, then create sign-in accounts for people who have an email.
// ty-multiverse-backend docs/PALAIS_ACCESS.md
type Entry = { email: string; firstName: string; lastName: string };
type Plan = { create: Entry[]; rename: Entry[]; existing: number };
type Result = { created: number; renamed: number; failed: string[] };
export type Deps = { fetch: typeof fetch; token: () => string | null; lang: () => 'zh' | 'en'; base: string };

const text = {
  zh: {
    loading: '正在核對帳號…', saving: '正在建立帳號…', error: '無法完成，請按「重新核對」確認目前狀態。',
    none: (n: number) => `有 email 的人都已經有帳號（${n} 個）。`,
    plan: (c: number, r: number) => `將建立 ${c} 個帳號、補上 ${r} 個姓名。`,
    done: (c: number, r: number) => `已建立 ${c} 個帳號、補上姓名 ${r} 個。`,
    rename: '補姓名',
  },
  en: {
    loading: 'Checking accounts…', saving: 'Creating accounts…', error: 'Could not finish. Press “Check again” to see the current state.',
    none: (n: number) => `Everyone with an email already has an account (${n}).`,
    plan: (c: number, r: number) => `Will create ${c} accounts and fill in ${r} names.`,
    done: (c: number, r: number) => `Created ${c} accounts, filled in ${r} names.`,
    rename: 'name only',
  },
};

export function initSsoSync(root: Document, deps: Deps) {
  const panel = root.querySelector<HTMLElement>('[data-sso-sync]');
  const token = deps.token();
  if (!panel || !token || panel.dataset.bound) return;
  panel.dataset.bound = 'true';
  const message = panel.querySelector<HTMLElement>('[data-sso-message]')!;
  const list = panel.querySelector<HTMLElement>('[data-sso-list]')!;
  const check = panel.querySelector<HTMLButtonElement>('[data-sso-check]')!;
  const apply = panel.querySelector<HTMLButtonElement>('[data-sso-apply]')!;

  async function run(method: 'GET' | 'POST') {
    const t = text[deps.lang()];
    check.disabled = apply.disabled = true;
    panel!.setAttribute('aria-busy', 'true');
    message.textContent = method === 'GET' ? t.loading : t.saving;
    let pending = 0;
    try {
      const response = await deps.fetch(`${deps.base}/palais-access/sso-sync`, {
        method, cache: 'no-store', headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(60000),
      });
      if (response.status === 401 || response.status === 403 || response.status === 404) {
        panel!.hidden = true;
        return;
      }
      if (!response.ok) throw new Error();
      panel!.hidden = false;
      const { data } = await response.json();
      list.replaceChildren();
      if (method === 'POST') {
        const result = data as Result;
        message.textContent = t.done(result.created, result.renamed);
        for (const failure of result.failed) list.append(item(failure));
        return;
      }
      const plan = data as Plan;
      pending = plan.create.length + plan.rename.length;
      message.textContent = pending ? t.plan(plan.create.length, plan.rename.length) : t.none(plan.existing);
      for (const e of plan.create) list.append(item(`${e.email} · ${[e.firstName, e.lastName].join(' ').trim()}`));
      for (const e of plan.rename) list.append(item(`${e.email} · ${t.rename}`));
    } catch {
      panel!.hidden = false;
      message.textContent = t.error;
    } finally {
      check.disabled = false;
      apply.disabled = pending === 0;
      panel!.removeAttribute('aria-busy');
    }
  }
  const item = (value: string) => Object.assign(root.createElement('li'), { textContent: value });

  check.addEventListener('click', () => void run('GET'));
  apply.addEventListener('click', () => void run('POST'));
  void run('GET');
}
