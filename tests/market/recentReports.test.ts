import { describe, expect, it } from 'vitest';
import { recentReports } from '../../src/scripts/market/recentReports';
import type { MarketReport } from '../../src/scripts/market/reports';

const report = (over: Partial<MarketReport>): MarketReport => ({
  id: 'r', title: '報告', publisher: '來源甲', published_at: null, received_at: '2026-12-01T00:00:00Z', source_url: 'https://example.com/a',
  page_count: 3, visibility: 'public', status: 'ready', claim_count: 1, claims: [], ...over,
});
const claim = (text: string) => ({ page: 2, segment: 'foundry', direction: 'tailwind' as const, claim: text });

describe('the reports in the HTML of /reports', () => {
  it('shows only public reports that have claims to read, and never more than asked for', () => {
    const shown = recentReports([
      report({ id: 'a', title: '甲', source_url: 'https://example.com/1', claims: [claim('一'), claim('二'), claim('三'), claim('四')] }),
      report({ id: 'private', title: '乙', source_url: 'https://example.com/2', visibility: 'owner', claims: [claim('不能外流')] }),
      report({ id: 'empty', title: '丙', source_url: 'https://example.com/3' }),
      report({ id: 'b', title: '丁', source_url: 'https://example.com/4', claims: [claim('五'), claim('六')] }),
    ], 12, 3);
    expect(shown.map(({ id }) => id).sort()).toEqual(['a', 'b']);
    expect(shown.find(({ id }) => id === 'a')!.claims.map((one) => one.claim)).toEqual(['一', '二', '三']);
    expect(JSON.stringify(shown)).not.toContain('不能外流');
    expect(recentReports([report({ id: 'a', claims: [claim('一'), claim('二')] })], 0)).toEqual([]);
    expect(recentReports([report({ id: 'a', claims: [claim('只有一項')] })])).toEqual([]);
  });

  it('links only to https sources', () => {
    expect(recentReports([report({ source_url: 'javascript:alert(1)', claims: [claim('一'), claim('二')] })])[0].source).toBeNull();
  });
});
