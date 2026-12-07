import { describe, expect, it, vi } from 'vitest';
import { initSsoSync } from '../../src/scripts/palais/ssoSync';

const markup = `<section data-sso-sync hidden><p data-sso-message></p><ul data-sso-list></ul>
  <button data-sso-check></button><button data-sso-apply disabled></button></section>`;
const flush = () => new Promise((r) => setTimeout(r, 0));
const ok = (data: unknown) => new Response(JSON.stringify({ data }));
const plan = { create: [{ email: 'xica@example.com', firstName: 'Xica', lastName: 'Yuropha' }], rename: [], existing: 17 };

function mount(fetcher: any, token: string | null = 't') {
  document.body.innerHTML = markup;
  initSsoSync(document, { fetch: fetcher, token: () => token, lang: () => 'zh', base: '/tymg' });
  const get = <T extends Element>(s: string) => document.querySelector<T>(s)!;
  return { panel: get<HTMLElement>('[data-sso-sync]'), message: get('[data-sso-message]'), list: get('[data-sso-list]'),
    check: get<HTMLButtonElement>('[data-sso-check]'), apply: get<HTMLButtonElement>('[data-sso-apply]') };
}

describe('palais account sync', () => {
  it('previews first and only then allows creating', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(ok(plan)).mockResolvedValueOnce(ok(plan))
      .mockResolvedValueOnce(ok({ created: 1, renamed: 0, failed: [] }));
    const ui = mount(fetcher);
    await flush();
    expect(ui.panel.hidden).toBe(false);
    expect(ui.list.textContent).toContain('xica@example.com');
    expect(ui.apply.disabled).toBe(false);
    expect(fetcher.mock.calls[0][0]).toBe('/tymg/palais-access/sso-sync');
    expect(fetcher.mock.calls[0][1].method).toBe('GET');
    ui.check.click();
    await flush();
    ui.apply.click();
    await flush();
    expect(fetcher.mock.calls[2][1].method).toBe('POST');
    expect(ui.message.textContent).toBe('已建立 1 個帳號、補上姓名 0 個。');
    expect(ui.apply.disabled).toBe(true);
  });

  it('stays hidden for anyone who is not the owner, and without a sign-in', async () => {
    const ui = mount(vi.fn().mockResolvedValue(new Response('', { status: 403 })));
    await flush();
    expect(ui.panel.hidden).toBe(true);
    const fetcher = vi.fn();
    expect(mount(fetcher, null).panel.hidden).toBe(true);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('says so when everyone already has an account', async () => {
    const ui = mount(vi.fn().mockResolvedValue(ok({ create: [], rename: [], existing: 17 })));
    await flush();
    expect(ui.message.textContent).toBe('有 email 的人都已經有帳號（17 個）。');
    expect(ui.apply.disabled).toBe(true);
  });
});
