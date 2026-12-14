import { beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { drawMarketHistoryChart, buildMacroTrendChart, renderMacroLeverage, renderPortfolioHistory } from '../../src/scripts/index';

beforeAll(() => { vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); });
beforeEach(() => { document.body.innerHTML = ''; });

it('filters the actual history renderer without losing original rows on redraw', () => {
  document.body.innerHTML = '<div id="integration-history"></div>';
  const points = ['2021-10-22', '2025-10-22', '2026-10-21', '2026-10-22'].map((date, i) => ({ date, code: '2330', name: 'TSMC', sources: { test: { value: i + 10 } } }));
  drawMarketHistoryChart('integration-history', points, [{ label: 'Value', color: '#fff', sourceKeys: ['test'], field: 'value' }]);
  const button = (text: string) => [...document.querySelectorAll('button')].find(b => b.textContent === text)!;
  button('1D').click();
  expect(document.querySelector('.market-chart-readout')!.textContent).toContain('2026-10-22');
  button('5Y').click();
  expect(document.querySelector('svg')!.textContent).toContain('2021-10-22');
  const svg = document.querySelector('svg')!;
  const event = new WheelEvent('wheel', { deltaY: -100, cancelable: true }); svg.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(false);   // no wheel zoom: the page scrolls
  expect(document.querySelectorAll('.market-chart-controls')).toHaveLength(1);
  document.querySelector('svg')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', cancelable: true }));
  expect(document.querySelector('.market-chart-readout')!.textContent).toContain('2021-10-22');
});

it('retains macro observations beyond the old 130-session limit and redraws the chart with presets', () => {
  const history = Array.from({ length: 150 }, (_, i) => ({ period: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10), value: String(i + 1) }));
  const chart = buildMacroTrendChart({ code: 'TEST_DAILY', unit: '%', frequency: 'daily', history } as any, 'raw', 'Test');
  document.body.append(chart);
  // Macro charts offer only 3Y and 5Y (2026-11-16).
  expect([...chart.querySelectorAll('.market-chart-controls button')].map(b => b.textContent)).toEqual(['3Y', '5Y']);
  const all = [...chart.querySelectorAll('button')].find(b => b.textContent === '5Y')!; all.click();
  expect(document.querySelector('svg')!.textContent).toContain('2026-01-01');
  const event = new WheelEvent('wheel', { deltaY: -100, cancelable: true }); document.querySelector('svg')!.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(false);
});

it('keeps a single portfolio control bar and wheel listener across repeated redraws', () => {
  document.body.innerHTML = '<div><svg id="portfolio-history-svg"></svg></div><p id="portfolio-history-empty"></p><p id="portfolio-history-status"></p>';
  const points = ['2024-10-22', '2025-10-22', '2026-10-22'].map(date => ({ date, valuedAt: date, totalAssets: 100 }));
  renderPortfolioHistory(points); renderPortfolioHistory(points);
  expect(document.querySelectorAll('.market-chart-controls')).toHaveLength(1);
  document.querySelector('svg')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', cancelable: true }));
  expect(document.querySelector('.market-chart-readout')!.textContent).toContain('2026-10-22');
  const event = new WheelEvent('wheel', { deltaY: -100, cancelable: true }); document.querySelector('svg')!.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(false);
  expect(document.querySelectorAll('.market-chart-controls')).toHaveLength(1);
  expect(document.querySelectorAll('.market-chart-readout')).toHaveLength(1);
});

it('toggles individual macro lines, their points, and readout through chart redraws', () => {
  const indicator = (code: string, value: string) => ({
    code, name: code, unit: 'percent', frequency: 'daily', value, referencePeriod: '2026-11-20',
    history: [{ period: '2026-11-19', value }, { period: '2026-11-20', value }],
  });
  document.body.append(buildMacroTrendChart(indicator('CSP_CAPEX', '4'), 'raw', 'Capex', [
    { indicator: indicator('CSP_OPERATING_CASH_FLOW', '8'), format: 'raw', label: 'Cash flow' },
  ], { hiddenSeries: new Set() }));
  const toggle = (label: string) => [...document.querySelectorAll<HTMLButtonElement>('.macro-trend-legend button')]
    .find(button => button.getAttribute('aria-label') === label)!;
  expect(toggle('Capex').closest('.macro-trend-readout')).not.toBeNull();
  toggle('Capex').click();
  expect(toggle('Capex').getAttribute('aria-pressed')).toBe('false');
  expect(document.querySelector<SVGElement>('.macro-trend-line--base')?.style.display).toBe('none');
  expect(toggle('Capex').querySelector('.macro-trend-readout-item')?.hasAttribute('hidden')).toBe(true);
  expect(document.querySelector('.macro-trend-readout')?.textContent).toContain('Cash flow');
  document.querySelector<HTMLButtonElement>('.market-chart-controls button:last-of-type')!.click();
  expect(toggle('Capex').getAttribute('aria-pressed')).toBe('false');
  expect(toggle('Capex').closest('.macro-trend-readout')).not.toBeNull();
  toggle('Capex').click();
  expect(toggle('Capex').querySelector('.macro-trend-readout-item')?.textContent).toContain('4.00%');
  expect(document.querySelector('.macro-trend-readout')?.textContent?.match(/Capex/g)).toHaveLength(1);
});

it('uses the Taiwan positioning legend to hide several lines and their unused axes independently', () => {
  const indicator = (code: string, unit: string, value: string) => ({
    code, name: code, unit, frequency: 'daily', value, referencePeriod: '2026-11-27',
    history: [{ period: '2025-03-28', value }, { period: '2026-11-27', value }],
  });
  const chart = buildMacroTrendChart(indicator('TW_MARGIN_BALANCE', 'TWD 100 million', '3160.23'), 'raw', 'Margin balance', [
    { indicator: indicator('TW_MARKET_TURNOVER', 'TWD 100 million', '3271.13'), format: 'raw', label: 'Turnover' },
    { indicator: indicator('TX_ROLL_EXCESS_SPREAD', 'points', '101'), format: 'raw', label: 'Roll premium' },
    { indicator: indicator('TW_MARGIN_MAINTENANCE', 'percent', '154.31'), format: 'raw', label: 'Maintenance ratio' },
  ], { separateAxes: true });
  document.body.append(chart);
  const toggles = [...chart.querySelectorAll<HTMLButtonElement>('.macro-trend-legend button')];
  const lines = [...chart.querySelectorAll<SVGElement>('.macro-trend-line')];
  const axis = (index: number) => [...chart.querySelectorAll<SVGElement>(`[data-macro-axis="${index}"]`)];
  expect(toggles).toHaveLength(4);
  toggles[0].click();
  toggles[3].click();
  expect(lines.map(line => line.style.display)).toEqual(['none', '', '', 'none']);
  expect(chart.querySelector('.macro-trend-readout')?.textContent).toContain('Turnover');
  expect(toggles[3].querySelector('.macro-trend-readout-item')?.hasAttribute('hidden')).toBe(true);
  expect(axis(0)).toHaveLength(5);
  expect(axis(0).every(node => node.style.display === '')).toBe(true);
  expect(axis(2)).toHaveLength(4);
  expect(axis(2).every(node => node.style.display === 'none')).toBe(true);
  toggles[3].click();
  expect(axis(2).every(node => node.style.display === '')).toBe(true);
  expect(lines[0].style.display).toBe('none');
});

it('switches the three bias series and identifies the missing indices', () => {
  document.body.innerHTML = '<section id="macro-leverage"></section>';
  const indicators = ['TW_TAIEX_BIAS_20', 'US_SP500_BIAS_20', 'US_SOX_BIAS_20', 'TW_TAIEX_BIAS_60', 'US_SOX_BIAS_60'].map((code, i) => ({
    code, name: code, frequency: 'daily', unit: 'percent', value: String(i + 1), referencePeriod: '2026-11-20',
    history: [{ period: '2026-11-20', value: String(i + 1) }],
  }));
  renderMacroLeverage(new Map(indicators.map(item => [item.code, item])));
  const select = document.querySelector<HTMLSelectElement>('.macro-bias-window select')!;
  const card = select.closest('article')!;
  const lines = () => card.querySelectorAll('.macro-trend-line');
  expect(lines()).toHaveLength(3);
  expect(card.querySelector('.macro-trend-readout')?.textContent).toContain('S&P 500');
  expect(card.querySelector('.macro-trend-readout')?.textContent).toContain('SOX');
  select.value = '60';
  select.dispatchEvent(new Event('change'));
  expect(lines()).toHaveLength(2);
  expect(card.textContent).toContain('Data unavailable for this window: U.S. S&P 500');
  expect(card.querySelector('.macro-trend-readout')?.textContent).toContain('5.00%');
  select.value = '20';
  select.dispatchEvent(new Event('change'));
  expect(lines()).toHaveLength(3);
});

it('allows legend toggles on ordinary multi-series macro charts', () => {
  const indicator = (code: string) => ({ code, unit: 'percent', frequency: 'daily',
    history: [{ period: '2026-11-19', value: '3' }, { period: '2026-11-20', value: '4' }] });
  document.body.append(buildMacroTrendChart(indicator('A') as any, 'raw', 'First',
    [{ indicator: indicator('B') as any, format: 'raw', label: 'Second' }]));
  const button = [...document.querySelectorAll<HTMLButtonElement>('.macro-trend-legend button')].find(item => item.getAttribute('aria-label') === 'Second')!;
  button.click();
  expect(button.getAttribute('aria-pressed')).toBe('false');
  expect(document.querySelector<SVGElement>('.macro-trend-line--series-1')?.style.display).toBe('none');
  expect(button.querySelector('.macro-trend-readout-item')?.hasAttribute('hidden')).toBe(true);
  button.click();
  expect(document.querySelector<SVGElement>('.macro-trend-line--series-1')?.style.display).toBe('');
});

it('toggles individual historical chart lines and values', () => {
  document.body.innerHTML = '<div id="history-toggle"></div>';
  const points = [{ date: '2026-11-20', code: '2330', name: 'TSMC', sources: { test: { a: 10, b: 20 } } }];
  drawMarketHistoryChart('history-toggle', points, [
    { label: 'A', color: 'red', sourceKeys: ['test'], field: 'a' },
    { label: 'B', color: 'blue', sourceKeys: ['test'], field: 'b' },
  ]);
  const button = [...document.querySelectorAll<HTMLButtonElement>('.market-history-legend button')].find(item => item.textContent === 'B')!;
  button.click();
  expect(button.getAttribute('aria-pressed')).toBe('false');
  expect(document.querySelector('.market-chart-readout')?.textContent).not.toContain('B ');
  button.click();
  expect(document.querySelector('.market-chart-readout')?.textContent).toContain('B ');
});

it('toggles every plotted series in the Taiwan valuation and margin cards', () => {
  document.body.innerHTML = '<section id="macro-leverage"></section>';
  const indicators = [
    ['TW_MARKET_PE', 'times', '19.56'],
    ['TW_MARGIN_BALANCE', 'TWD 100 million', '4341.80'],
    ['TW_MARGIN_MAINTENANCE', 'percent', '168.53'],
    ['TW_MARGIN_CALL_ACCOUNTS', 'accounts', '84'],
  ].map(([code, unit, value]) => ({
    code, unit, value, name: code, frequency: 'daily', referencePeriod: '2026-12-02',
    history: [{ period: '2026-12-01', value }, { period: '2026-12-02', value }],
  }));
  renderMacroLeverage(new Map(indicators.map(item => [item.code, item])));
  for (const [code, count] of [['TW_MARKET_PE', 1], ['TW_MARGIN_BALANCE', 3]] as const) {
    const card = document.querySelector(`[data-macro-codes^="${code}"]`)!;
    const buttons = [...card.querySelectorAll<HTMLButtonElement>('.macro-trend-legend button')];
    const lines = [...card.querySelectorAll<SVGElement>('.macro-trend-line')];
    expect(buttons).toHaveLength(count);
    for (const button of buttons) button.click();
    expect(lines.map(line => line.style.display)).toEqual(Array(count).fill('none'));
    expect(card.querySelectorAll('.macro-trend-readout-item:not([hidden])')).toHaveLength(0);
    for (const button of buttons) button.click();
    expect(lines.map(line => line.style.display)).toEqual(Array(count).fill(''));
    expect(card.querySelectorAll('.macro-trend-readout-item:not([hidden])')).toHaveLength(count);
  }
});

it('can hide and restore the only line in a market history chart', () => {
  document.body.innerHTML = '<div id="single-history-toggle"></div>';
  drawMarketHistoryChart('single-history-toggle', [
    { date: '2026-12-01', code: '2330', name: 'TSMC', sources: { test: { value: 10 } } },
    { date: '2026-12-02', code: '2330', name: 'TSMC', sources: { test: { value: 11 } } },
  ], [{ label: 'Value', color: 'blue', sourceKeys: ['test'], field: 'value' }]);
  const button = document.querySelector<HTMLButtonElement>('.market-history-legend button');
  expect(button?.getAttribute('aria-pressed')).toBe('true');
  button!.click();
  expect(document.querySelector('.market-chart-readout span')).toBeNull();
  button!.click();
  expect(document.querySelector('.market-chart-readout span')?.textContent).toBe('11');
});
