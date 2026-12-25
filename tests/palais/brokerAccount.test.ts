import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { chartPaths, initBrokerAccounts, parseAmount, summaryLines, valuedAtFromInput, withSnapshot } from '../../src/scripts/palais/brokerAccount';

describe('brokerAccount', () => {
  it('parses amounts copied from the app', () => {
    expect(parseAmount('$10,000.50')).toBe(10000.5);
    expect(parseAmount(' ')).toBeNull();
    expect(parseAmount('-5')).toBeNaN();
    expect(parseAmount('abc')).toBeNaN();
  });

  it('shows time, total, cash and holdings with shares', () => {
    const lines = summaryLines({
      accountMask: '1234', valuedAt: '2026-12-09T13:57:00+00:00', totalValue: 10000, cash: 7500, holdings: 2500, source: 'manual',
    }, 'zh');
    expect(lines.map((l) => l.label)).toEqual(['更新於', '總值', '現金', '持股']);
    expect(lines[0].value).toContain('21:57');
    expect(lines[1].value).toBe('$10,000.00');
    expect(lines[2].value).toBe('$7,500.00 (75.0%)');
    expect(lines[3].value).toBe('$2,500.00 (25.0%)');
  });

  it('draws oldest-first lines on a shared axis, none for a single point', () => {
    const snap = (valuedAt: string, totalValue: number, cash: number) =>
      ({ accountMask: '', valuedAt, totalValue, cash, holdings: totalValue - cash, source: 'manual' });
    const newestFirst = [snap('2026-12-10T00:00:00Z', 200, 100), snap('2026-12-09T00:00:00Z', 100, 50)];
    expect(chartPaths(newestFirst, 100, 10)).toEqual({ total: '0.0,5.0 100.0,0.0', cash: '0.0,7.5 100.0,5.0', max: 200 });
    expect(chartPaths(newestFirst.slice(0, 1))).toBeNull();
  });

  it('omits cash and holdings when cash is unknown', () => {
    const lines = summaryLines({
      accountMask: '', valuedAt: '2026-12-09T13:57:00Z', totalValue: 100, cash: null, holdings: null, source: 'api',
    }, 'en');
    expect(lines.map((l) => l.label)).toEqual(['Updated', 'Total']);
    expect(lines[0].value).toContain('API');
  });

  it('sends the screenshot time as typed, and nothing when the box is blank', () => {
    expect(valuedAtFromInput('2026-12-10T23:59')).toBe('2026-12-10T23:59');
    expect(valuedAtFromInput(' 2026-12-10T23:59:30 ')).toBe('2026-12-10T23:59:30');
    expect(valuedAtFromInput('')).toBeUndefined();
    expect(valuedAtFromInput('yesterday')).toBeUndefined();
  });

  it('has the time box in the card with Chinese and English labels', async () => {
    const { readFileSync } = await import('node:fs');
    expect(readFileSync('src/components/BrokerAccountPanel.astro', 'utf8')).toMatch(/name="valuedAt" type="datetime-local"/);
    const strings = (JSON.parse(readFileSync('src/storages/i18n.json', 'utf8')) as any).brokerAccount.valuedAt;
    expect(strings.en && strings.zh).toBeTruthy();
  });

  it('shows cash outside the brokers in Taiwan dollars, as one amount', () => {
    const lines = summaryLines({ accountMask: '', valuedAt: '2026-12-09T13:57:00+00:00', totalValue: 1234, cash: 1234, holdings: 0, source: 'manual' }, 'zh', 'cash');
    expect(lines.map((l) => `${l.label} ${l.value}`).slice(1)).toEqual(['現金 NT$ 1,234']);
  });

  it('puts an amount for an earlier day where it belongs and keeps showing the newest', () => {
    const snap = (valuedAt: string, totalValue: number) => ({ accountMask: '', valuedAt, totalValue, cash: null, holdings: null, source: 'manual' });
    const history = [snap('2026-12-20T00:00:00Z', 3), snap('2026-12-10T00:00:00Z', 2)];
    expect(withSnapshot(history, snap('2026-10-12T00:00:00Z', 1)).map((s) => s.totalValue)).toEqual([3, 2, 1]);
    expect(withSnapshot(history, snap('2026-12-10T00:00:00Z', 9)).map((s) => s.totalValue)).toEqual([3, 9]); // corrected, not doubled
  });

  it('runs each card on its own: the cash card saves one amount and still shows the newest after an earlier day', async () => {
    const card = readFileSync('src/components/BrokerAccountPanel.astro', 'utf8');
    expect(card).toContain('aria-labelledby={`broker-account-${broker}`}'); // two cards on one page: ids must differ
    const one = (broker: string) => `<section data-broker-account="${broker}" hidden><p data-broker-message></p><dl data-broker-summary></dl><form data-broker-form><input name="totalValue"><input name="valuedAt"><button type="submit"></button></form></section>`;
    document.body.innerHTML = one('schwab') + one('cash');
    const newest = { accountMask: '', valuedAt: '2026-12-20T00:00:00Z', totalValue: 500, cash: 500, holdings: 0, source: 'manual' };
    const get = vi.fn(async (_url: string, init: any = {}) => ({ ok: true, status: 200, json: async () => init.method === 'POST' ? { ...newest, valuedAt: '2026-10-12T00:00:00Z', totalValue: 7, cash: 7 } : { latest: newest, snapshots: [newest] } }));
    initBrokerAccounts(document, { fetch: get as any, token: () => 't', lang: () => 'zh', base: '' });
    const cash = document.querySelector<HTMLElement>('[data-broker-account="cash"]')!;
    await vi.waitFor(() => expect(cash.textContent).toContain('NT$ 500'));
    expect(document.querySelector('[data-broker-account="schwab"]')!.textContent).toContain('$500.00');
    cash.querySelector<HTMLInputElement>('[name="totalValue"]')!.value = '7';
    cash.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await vi.waitFor(() => expect(cash.textContent).toContain('已同步'));
    const sent = get.mock.calls.find(([, init]) => init?.method === 'POST')!;
    expect(sent[0]).toBe('/api/market/broker-accounts/cash');
    expect(JSON.parse(sent[1].body)).toMatchObject({ totalValue: 7, cash: 7 });
    expect(cash.textContent).toContain('NT$ 500');
  });
});
