import { createElement, act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import OperationsTimelineChart from '../../src/components/OperationsTimelineChart';

it('renders the commit bars and estimated cost line on the same daily timeline', async () => {
  const today = new Date().toISOString().slice(0, 10);
  const host = document.createElement('div');
  const root = createRoot(host);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true,
    json: async () => ({ from: today, through: today, counts: { [today]: 4 } }),
  })));
  const usage = [{ period: today, totalEstimatedCostUsd: 2.5 }];

  try {
    await act(async () => root.render(createElement(OperationsTimelineChart, { usage, usageLoading: false })));
    const svg = host.querySelector('svg');
    expect(host.textContent).toContain('Full available history');
    expect(host.textContent).toContain(`${today} – ${today}`);
    expect(Number(svg?.querySelector('rect[fill="#458be0"]')?.getAttribute('height'))).toBeGreaterThan(0);
    expect(svg?.querySelector('path')?.getAttribute('d')).toMatch(/^M/);
    expect(svg?.querySelector('circle[fill="#c86a24"]')).not.toBeNull();
    expect(svg?.textContent).toContain(`${today} · Git commits (left) 4 · Estimated AI token cost (right, USD) $2.50`);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
