import { describe, expect, it } from 'vitest';
import { nameInGroups, stockDeepLink, stockPreview, stockSharePath } from '../../src/scripts/market/stockDeepLink';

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

  it('gives every stock an address to share that opens the same stock, its market included', () => {
    const path = stockSharePath({ code: 'NVDA', name: 'NVIDIA', market: 'US', productType: 'stock' })!;
    expect(stockDeepLink(path.split('?')[1])).toEqual({ code: 'NVDA', name: 'NVIDIA', tab: 'ai-analysis', market: 'US' });
    expect(stockSharePath({ code: '2330', name: '台積電', productType: 'stock' })).not.toContain('market=');
    expect(stockSharePath({ code: '2330', name: '2330', productType: 'stock' })).toBe('/stocks/?stock=2330&tab=ai-analysis');
    expect(stockSharePath({ code: 'TXF', name: '台指期', productType: 'futures' })).toBeNull();
    expect(stockSharePath({ code: 'BTC', name: 'Bitcoin', market: 'CRYPTO', productType: 'stock' })).toBeNull();
  });

  it('previews a shared stock with its own card and never repeats a name written into the address', () => {
    const groups = { groups: [{ members: [{ recordCode: '2330', name: '台積電' }, { recordCode: 'NVDA-US', name: 'NVIDIA' }] }] };
    expect(stockPreview('?stock=2330&name=保證獲利', groups)).toEqual({ title: '2330 台積電｜AI 分析與研究｜TY 市場研究室', image: '/api/share-image/stock/2330.png' });
    expect(stockPreview('?stock=nvda&market=us', groups)?.image).toBe('/api/share-image/stock/NVDA-US.png');
    expect(stockPreview('?stock=9999&name=保證獲利', groups)?.title).toBe('9999｜AI 分析與研究｜TY 市場研究室');
    expect(stockPreview('?stock=../x', groups)).toBeNull();
  });
});
