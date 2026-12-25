// Palais cards for money that no API reads: Schwab (total and cash, until its Trader API is approved) and cash outside the
// brokers (one amount in Taiwan dollars). Entered by hand with the day it was true.
// maya-sawa docs/BROKER_ACCOUNTS.md
import { momentText } from '../format/dates';
export type Snapshot = { accountMask: string; valuedAt: string; totalValue: number; cash: number | null; holdings: number | null; source: string };
export type Deps = { fetch: typeof fetch; token: () => string | null; lang: () => 'zh' | 'en'; base: string; now?: () => Date };

const text = {
  zh: {
    loading: '正在讀取…', saving: '正在同步…', empty: '還沒有同步紀錄。輸入 App「賬戶總結」的數字後按同步。', emptyCash: '還沒有紀錄。輸入券商以外的現金後按同步。',
    error: '讀取失敗，請稍後再試。', saveError: '同步失敗：', saved: '已同步。',
    updated: '更新於', total: '總值', cash: '現金', holdings: '持股', manual: '手動', api: 'API',
  },
  en: {
    loading: 'Loading…', saving: 'Syncing…', empty: 'No sync yet. Enter the numbers from the app’s Account Summary and press Sync.', emptyCash: 'Nothing recorded yet. Enter the cash you hold outside the brokers and press Sync.',
    error: 'Could not load. Try again later.', saveError: 'Sync failed: ', saved: 'Synced.',
    updated: 'Updated', total: 'Total', cash: 'Cash', holdings: 'Holdings', manual: 'manual', api: 'API',
  },
};

const usd = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const money = (broker: string) => (n: number) => broker === 'cash' ? `NT$ ${Math.round(n).toLocaleString('en-US')}` : usd(n);

/** Newest first; an amount for a day that is already there corrects it. */
export const withSnapshot = (history: Snapshot[], one: Snapshot): Snapshot[] =>
  [one, ...history.filter((s) => Date.parse(s.valuedAt) !== Date.parse(one.valuedAt))].sort((a, b) => Date.parse(b.valuedAt) - Date.parse(a.valuedAt));

export function summaryLines(s: Snapshot, lang: 'zh' | 'en', broker = 'schwab') {
  const t = text[lang];
  if (broker === 'cash') return [{ label: t.updated, value: momentText(s.valuedAt, lang) }, { label: t.cash, value: money(broker)(s.totalValue) }];
  const pct = (n: number) => (s.totalValue > 0 ? ` (${((n / s.totalValue) * 100).toFixed(1)}%)` : '');
  const lines = [
    { label: t.updated, value: `${momentText(s.valuedAt, lang)} · ${s.source === 'api' ? t.api : t.manual}` },
    { label: t.total, value: usd(s.totalValue) },
  ];
  if (s.cash !== null) lines.push({ label: t.cash, value: usd(s.cash) + pct(s.cash) });
  if (s.holdings !== null) lines.push({ label: t.holdings, value: usd(s.holdings) + pct(s.holdings) });
  return lines;
}

/** Oldest-first polyline points for total and cash, scaled to a w×h box (shared y axis from 0). */
export function chartPaths(snapshots: Snapshot[], w = 300, h = 80) {
  const rows = [...snapshots].reverse();
  if (rows.length < 2) return null;
  const times = rows.map((s) => Date.parse(s.valuedAt));
  const t0 = times[0], span = Math.max(times[times.length - 1] - t0, 1);
  const max = Math.max(...rows.map((s) => s.totalValue), 1);
  const pt = (t: number, v: number) => `${((t - t0) / span * w).toFixed(1)},${(h - v / max * h).toFixed(1)}`;
  return {
    total: rows.map((s, i) => pt(times[i], s.totalValue)).join(' '),
    cash: rows.every((s) => s.cash !== null) ? rows.map((s, i) => pt(times[i], s.cash!)).join(' ') : null,
    max,
  };
}

export function parseAmount(raw: string): number | null {
  const cleaned = raw.replace(/[$,\s]/g, '');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

/** The datetime-local box gives "2026-12-10T23:59" (no zone); the backend reads that as Taipei time. Blank means "now". */
export function valuedAtFromInput(raw: string): string | undefined {
  const value = raw.trim();
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(value) ? value : undefined;
}

export const initBrokerAccounts = (root: Document, deps: Deps) => root.querySelectorAll<HTMLElement>('[data-broker-account]').forEach((panel) => initBrokerAccount(root, panel, deps));

function initBrokerAccount(root: Document, panel: HTMLElement, deps: Deps) {
  const token = deps.token();
  if (!token || panel.dataset.bound) return;
  panel.dataset.bound = 'true';
  const broker = panel.dataset.brokerAccount!;
  const message = panel.querySelector<HTMLElement>('[data-broker-message]')!;
  const summary = panel.querySelector<HTMLElement>('[data-broker-summary]')!;
  const form = panel.querySelector<HTMLFormElement>('[data-broker-form]')!;
  const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const url = `${deps.base}/api/market/broker-accounts/${broker}`;
  const headers = { Authorization: `Bearer ${token}` };

  const busy = (on: boolean, label = '') => {
    if (on) panel.setAttribute('aria-busy', 'true'); else panel.removeAttribute('aria-busy');
    submit.disabled = on;
    if (on) message.textContent = label;
  };

  const chart = panel.querySelector<SVGSVGElement>('[data-broker-chart]');
  let history: Snapshot[] = [];
  const drawChart = () => {
    if (!chart) return;
    const paths = chartPaths(history);
    chart.toggleAttribute('hidden', !paths);
    if (!paths) return;
    chart.querySelector('[data-line="total"]')!.setAttribute('points', paths.total);
    chart.querySelector('[data-line="cash"]')!.setAttribute('points', paths.cash ?? '');
    chart.querySelector('title')!.textContent = `${text[deps.lang()].total} / ${text[deps.lang()].cash} · max ${money(broker)(paths.max)}`;
  };

  const render = () => {
    const t = text[deps.lang()];
    const latest = history[0];
    drawChart();
    summary.replaceChildren();
    if (!latest) { message.textContent = broker === 'cash' ? t.emptyCash : t.empty; return; }
    for (const { label, value } of summaryLines(latest, deps.lang(), broker)) {
      const dt = root.createElement('dt'); dt.textContent = label;
      const dd = root.createElement('dd'); dd.textContent = value;
      summary.append(dt, dd);
    }
  };

  async function load() {
    const t = text[deps.lang()];
    busy(true, t.loading);
    try {
      const response = await deps.fetch(url, { cache: 'no-store', headers, signal: AbortSignal.timeout(30000) });
      if ([401, 403].includes(response.status)) { panel.hidden = true; return; }
      if (!response.ok) throw new Error();
      panel.hidden = false;
      message.textContent = '';
      const body = await response.json();
      history = body.latest ? withSnapshot(body.snapshots || [], body.latest) : [];
      render();
    } catch {
      panel.hidden = false;
      message.textContent = t.error;
    } finally { busy(false); }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const t = text[deps.lang()];
    const data = new FormData(form);
    const totalValue = parseAmount(String(data.get('totalValue') || ''));
    const cash = broker === 'cash' ? totalValue : parseAmount(String(data.get('cash') || ''));
    if (totalValue === null || Number.isNaN(totalValue) || Number.isNaN(cash as number)) {
      message.textContent = t.saveError + (deps.lang() === 'zh' ? '請輸入正確的金額。' : 'enter valid amounts.');
      return;
    }
    busy(true, t.saving);
    try {
      const response = await deps.fetch(`${url}`, {
        method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ totalValue, cash, accountMask: String(data.get('accountMask') || ''), valuedAt: valuedAtFromInput(String(data.get('valuedAt') || '')) }),
        signal: AbortSignal.timeout(30000),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) { message.textContent = t.saveError + (body.detail || response.status); return; }
      history = withSnapshot(history, body as Snapshot);
      render();
      form.reset();
      message.textContent = t.saved;
    } catch {
      message.textContent = t.saveError + t.error;
    } finally { busy(false); }
  });

  void load();
}
