// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ibLoginControl, POLL_MS, POLL_TIMES } from '../../src/scripts/market/ibLogin';

const setup = (over = {}) => {
  const open = vi.fn(), check = vi.fn(async () => false);
  const node = ibLoginControl({ zh: true, windows: true, open, check, ...over });
  document.body.replaceChildren(node);
  return { open, check, node, button: node.querySelector('button')! };
};
beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('the IB login button (owner, 2026-12-25)', () => {
  it('starts the login program on this computer and nothing else', () => {
    const { open, button } = setup();
    expect(button.textContent).toBe('登入 IB');
    button.click();
    expect(open).toHaveBeenCalledExactlyOnceWith('ib-login:');   // no parameters travel with it
  });
  it('shows that it is waiting, then stops as soon as the login is seen', async () => {
    const seen = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const { button, node } = setup({ check: seen });
    button.click();
    expect(button.disabled).toBe(true);
    expect(node.querySelector('[aria-busy="true"]')!.textContent).toContain('用手機核准');
    await vi.advanceTimersByTimeAsync(POLL_MS * 5);
    expect(seen).toHaveBeenCalledTimes(2);
  });
  it('gives the button back when nobody finished the login', async () => {
    const { button, check, node } = setup();
    button.click();
    await vi.advanceTimersByTimeAsync(POLL_MS * (POLL_TIMES + 1));
    expect(check).toHaveBeenCalledTimes(POLL_TIMES);
    expect(button.disabled).toBe(false);
    expect(node.textContent).toContain('還沒有看到登入');
  });
  it('still says what to type when no window opens', () => {
    const { node } = setup();
    expect(node.querySelector('details code')!.textContent).toBe('ib-login');
  });
  it('has no dead button on a phone', () => {
    const { node } = setup({ windows: false });
    expect(node.querySelector('button')).toBeNull();
    expect(node.textContent).toContain('電腦');
  });
  it('speaks English too', () => {
    const { node, button } = setup({ zh: false });
    button.click();
    expect(node.textContent).not.toMatch(/[一-鿿]/);
    expect(button.textContent).toBe('Sign in to IB');
  });
});
