import { describe, expect, it } from 'vitest';
import { nameInGroups, stockDeepLink } from '../../src/scripts/market/stockDeepLink';

describe('stock deep link from nav bar search', () => {
  it('reads the stock and a known tab', () => {
    expect(stockDeepLink('?stock=3167&tab=research')).toEqual({ code: '3167', name: '3167', tab: 'research' });
    expect(stockDeepLink('?stock=3167&tab=bogus')).toEqual({ code: '3167', name: '3167', tab: null });
    expect(stockDeepLink('?q=x')).toBeNull();
  });

  it('finds the name for a short link in the industry groups', () => {
    const groups = { groups: [{ members: [{ recordCode: '3017', name: '奇鋐' }] }, { members: [{ recordCode: '2330', name: '台積電' }] }] };
    expect(nameInGroups(groups, '2330')).toBe('台積電');
    expect(nameInGroups(groups, '9999')).toBeNull();
    expect(nameInGroups(null, '2330')).toBeNull();
  });
});
