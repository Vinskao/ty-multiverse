import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../../src/pages/api/market/dashboard/peers/[...group]';
import { comparableGroups, peerComparisonHtml, type PeerComparison } from '../../src/scripts/market/peerComparison';

const both = (text: string) => ({ zh: text, en: `${text} en` });
const base: PeerComparison = {
  id: 'pqc-security', name: both('後量子資安'), analysis: null,
  figureRows: [{ key: 'change1m', label: both('近 1 個月股價') }, { key: 'grossMargin', label: both('毛利率') }, { key: 'revenueYoY', label: both('營收年增率') }],
  textRows: [{ key: 'technology', label: both('技術做法') }],
  companies: [
    { recordCode: '3529', name: '力旺', role: 'PUF 矽智財', figures: { change1m: -4.26, grossMargin: 100, marginPeriod: '2026Q3', revenueYoY: 9.7, revenuePeriod: '2026-11' } },
    { recordCode: 'LSCC-US', name: 'Lattice <b>', role: '', figures: { change1m: 12.3, revenueYoY: 20, revenuePeriod: '2026-09-26' } },
  ],
};
const written: PeerComparison = { ...base, analysis: {
  asOf: '2026-12-23', summary: both('差在硬體能不能更新'),
  rows: { technology: { '3529': { ...both('授權矽智財'), basis: 'fact' }, 'LSCC-US': { ...both('可重寫的 FPGA'), basis: 'inference' } } },
  differences: [{ title: both('架構'), body: both('一家賣授權') }],
  sources: [{ title: '10-K', url: 'https://www.sec.gov/a', date: '2026-02-01' }, { title: 'bad', url: 'javascript:alert(1)' }],
} };

describe('同業比較', () => {
  it('is a useful table before the AI has written: figures, roles, and no empty text rows', () => {
    const html = peerComparisonHtml(base, true, '3529');
    expect(html).toContain('PUF 矽智財');
    expect(html).toContain('<span class="peer-number market-delta--down">-4.3%</span>');
    expect(html).toContain('+12.3%');
    expect(html).toContain('尚無資料');           // a missing figure is said, never 0
    expect(html).toContain('<small>2026-11 單月</small>');      // a month and a quarter are not the same measure
    expect(html).toContain('<small>2026-09 止單季</small>');
    expect(html).not.toContain('技術做法');
    expect(html).toContain('還在排隊');
    expect(html).toContain('<th scope="col" class="is-current">力旺');
    expect(html).toContain('Lattice &lt;b&gt;');
  });

  it('shows the written rows, marks what is inferred, and links only https sources', () => {
    const html = peerComparisonHtml(written, true);
    expect(html.indexOf('差在硬體能不能更新')).toBeLessThan(html.indexOf('<table'));
    expect(html).toMatch(/可重寫的 FPGA<small class="peer-inference">推論/);
    expect(html).toContain('href="https://www.sec.gov/a"');
    expect(html).not.toContain('javascript:');
  });

  it('is fully English in English mode', () => {
    expect(peerComparisonHtml({ ...written, companies: written.companies.map((c) => ({ ...c, name: 'Co', role: '' })) }, false)
      .replace(/ en\b/g, '')).toMatch(/Inferred[\s\S]*Sources \(2\)/);
  });

  it('leaves out groups of one until a comparison names its peers', () => {
    const groups = [{ id: 'one', name: both('一'), members: [{ recordCode: '3008' }] }, { id: 'two', name: both('二'), members: [{ recordCode: '1' }, { recordCode: '2' }] }];
    expect(comparableGroups(groups).map((g) => g.id)).toEqual(['two']);
    expect(comparableGroups(groups, (id) => id === 'one').map((g) => g.id)).toEqual(['one', 'two']);   // written ones lead
  });
});

describe('/api/market/dashboard/peers', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('passes only a group id on and reports an unreachable server', async () => {
    const fetcher = vi.fn(async () => new Response('{"id":"memory"}'));
    vi.stubGlobal('fetch', fetcher);
    expect(await (await GET({ params: { group: 'memory' } } as never)).json()).toEqual({ id: 'memory' });
    expect(String((fetcher.mock.calls[0] as unknown[])[0])).toMatch(/\/market\/dashboard\/peers\/memory$/);
    expect((await GET({ params: { group: '../x' } } as never)).status).toBe(422);
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('down'); }));
    expect((await GET({ params: {} } as never)).status).toBe(503);
  });
});
