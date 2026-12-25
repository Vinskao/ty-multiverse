import '../format/today';
import { describe, expect, it } from 'vitest';
import { foreignFlowView } from '../../src/scripts/market/foreignFlow';

const latest = { date: '2026-12-04', foreignYi: -412, trustYi: 74, dealerYi: -49, level: 'big-sell', streak: 3, ratio: 2.6, priorDays: 20, trustRatio: 3.7 };

describe('foreignFlowView', () => {
  it('says 大賣超 with the amount, streak and the trust side in Chinese', () => {
    const view = foreignFlowView({ latest }, 'zh')!;
    expect(view).toMatchObject({ tone: 'sell', big: true, badge: '大賣超' });
    expect(view.text).toBe('外資現貨 12/4 大賣超，為近 20 日平均單日淨額的 2.6 倍，連續 3 日賣超；投信買超，為近 20 日平均的 3.7 倍');
    expect(view.text).not.toContain('億元');
  });
  it('falls back to the amount while there is too little history to compare', () => {
    const view = foreignFlowView({ latest: { ...latest, ratio: null, trustRatio: null, priorDays: 2 } }, 'zh')!;
    expect(view.text).toBe('外資現貨 12/4 大賣超 412 億元，連續 3 日賣超；投信買超 74 億元');
  });
  it('words the same day in English', () => {
    expect(foreignFlowView({ latest }, 'en')!.text).toBe('Foreign cash market Dec 4: heavy net selling, 2.6x the 20-day average daily net, 3 days in a row; trust net buying, 3.7x its 20-day average');
  });
  it('marks plain buying as not big and a flat day as neutral without a streak', () => {
    const buy = foreignFlowView({ latest: { ...latest, foreignYi: 38, level: 'buy', streak: 1 } }, 'zh')!;
    expect(buy).toMatchObject({ tone: 'buy', big: false, badge: '買超' });
    expect(buy.text).not.toContain('連續');
    const flat = foreignFlowView({ latest: { ...latest, foreignYi: 0, level: 'flat', streak: 0 } }, 'zh')!;
    expect(flat).toMatchObject({ tone: 'flat', big: false, badge: '持平' });
  });
  it('shows nothing without data or with an unknown verdict', () => {
    expect(foreignFlowView(null, 'zh')).toBeNull();
    expect(foreignFlowView({ latest: null }, 'zh')).toBeNull();
    expect(foreignFlowView({ latest: { ...latest, level: 'weird' } }, 'zh')).toBeNull();
    expect(foreignFlowView({ latest: { ...latest, foreignYi: NaN } }, 'zh')).toBeNull();
  });
});
