import { signInHeaders } from '../auth/callWithSignIn';
import { formatNumber } from '../format/numbers';
import { monitorDiagram, weightedLabel, weightShare, type BenchmarkMonitor } from './benchmarkMonitor';
import type { LineupVersion } from './benchmarkChain';

/** A nav bar search hit (/?benchmark=CODE#benchmark) lands on that company's 年報依據與驗證數據, not the diagram. */
export function focusEvidence(root: ParentNode, search: string): HTMLSelectElement | null {
  const code = new URLSearchParams(search).get('benchmark');
  const select = root.querySelector<HTMLSelectElement>('[data-benchmark-evidence]');
  if (!code || !select || ![...select.options].some(option => option.value === code)) return null;
  select.value = code;
  if (select.ownerDocument.defaultView?.location.hash !== '#benchmark-overview') {
    (select.closest('label') ?? select).scrollIntoView?.({ block: 'center' });
  }
  return select;
}

export function initBenchmarkMonitor(doc: Document = document): void {
  const root = doc.querySelector<HTMLElement>('#benchmark[data-lineup]');
  if (!root?.dataset.lineup || root.dataset.monitorBound) return;
  root.dataset.monitorBound = 'true';
  const lineup: LineupVersion = JSON.parse(root.dataset.lineup);
  const select = root.querySelector<HTMLSelectElement>('[data-benchmark-evidence]');
  const readout = root.querySelector<HTMLElement>('[data-benchmark-readout]');
  const status = root.querySelector<HTMLElement>('[data-benchmark-status]');
  let snapshot: BenchmarkMonitor | null = null;
  let pending = false;
  let stopped = false;
  const renderEvidence = () => {
    if (!readout || !select) return;
    const node = snapshot?.nodes.find(item => item.code === select.value);
    readout.replaceChildren();
    if (!select.value) return;
    const paragraph = (value: string) => {
      const element = doc.createElement('p');
      element.textContent = value;
      readout.append(element);
    };
    if (!node?.claims?.length) paragraph('尚無年報主張');
    if (node?.filing?.source_url.startsWith('https://')) {
      const link = doc.createElement('a');
      link.href = node.filing.source_url;
      link.textContent = `${node.filing.fiscal_year} 年報原始來源`;
      readout.append(link);
    }
    if (node?.claims?.length) {
      const year = node.claims.find(claim => Number.isInteger(claim.year))?.year;
      const recency = node.annual.recency;
      paragraph(year
        ? `${year} 年報${recency != null ? `・參考力 ${Math.round(recency * 100)}%` : ''}`
        : '缺財年資料');
    }
    for (const claim of node?.claims ?? []) {
      paragraph(`${claim.year ? `${claim.year} 年報，` : ''}第 ${claim.page} 頁：${claim.claim}`);
      paragraph(claim.evidence);
      if (claim.source?.startsWith('https://')) {
        const link = doc.createElement('a');
        link.href = claim.source;
        link.textContent = '查閱原始年報';
        readout.append(link);
      }
    }
    if (!node?.validation?.checks?.length) paragraph('尚無驗證條件');
    const all = node?.validation?.checks ?? [];
    if (all.length && node?.validation?.supportPercent != null) paragraph(`${weightedLabel(node.validation, all.length)}`);
    else if (all.length) paragraph(`支持 ${node?.validation?.counts?.support ?? 0}・反駁 ${node?.validation?.counts?.headwind ?? 0}・未知 ${node?.validation?.counts?.unknown ?? 0}`);
    for (const check of all) {
      const labels: Record<string, string> = { 'monthly.yoyPercent': '月營收年增率',
        'quarterly.revenueYoYPercent': '季營收年增率', 'quarterly.grossMarginPercent': '毛利率',
        'quarterly.grossMarginYoYPp': '毛利率年變動', 'quarterly.operatingMarginPercent': '營業利益率' };
      const kind = check.metric.endsWith('Pp') ? 'pp' : 'percent';
      const outcomes: Record<string, string> = { support: '符合條件', headwind: '不符條件', unknown: '資料不足或過期' };
      const outcome = outcomes[check.outcome] ?? '未知';
      paragraph(`${check.code}・${labels[check.metric] ?? check.metric}・${check.period ?? '缺期別'}：${formatNumber(check.value, kind)}，門檻 ${formatNumber(check.threshold, kind)}。${check.rationale}。${check.source ?? '缺來源'}。${[weightShare(check.weight, all), outcome].filter(Boolean).join('・')}`);
    }
  };
  select?.addEventListener('change', renderEvidence);
  if (focusEvidence(root, doc.defaultView?.location.search ?? '')) renderEvidence();
  const refresh = async () => {
    if (pending || stopped || doc.hidden) return;
    pending = true;
    try {
      const response = await fetch('/api/market/benchmark/monitor', { cache: 'no-store', headers: signInHeaders(), signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error('Monitor unavailable');
      const next: BenchmarkMonitor = await response.json();
      if (stopped) return;
      if (next.revision !== snapshot?.revision) {
        snapshot = next;
        const panel = root.querySelector<HTMLElement>('#benchmark-overview');
        const old = panel?.querySelector('pre.mermaid');
        if (old && panel) {
          const viewport = panel.querySelector('.market-research-diagram-viewport');
          if (viewport) viewport.replaceWith(old);
          panel.querySelector('.market-research-diagram-controls')?.remove();
          const pre = doc.createElement('pre');
          pre.className = 'mermaid';
          pre.textContent = monitorDiagram(lineup, next);
          old.replaceWith(pre);
          panel.dispatchEvent(new Event('benchmark:diagram-update'));
        }
        renderEvidence();
      }
      if (status) status.textContent = '';
    } catch {
      if (!stopped && status) status.textContent = '更新失敗，顯示前次資料';
    } finally { pending = false; }
  };
  const timer = setInterval(() => { void refresh(); }, 60000);
  doc.addEventListener('astro:before-swap', () => { stopped = true; clearInterval(timer); }, { once: true });
  void refresh();
}
