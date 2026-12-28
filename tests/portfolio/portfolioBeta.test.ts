// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { betaTexts, showPortfolioBeta, type PortfolioBeta } from '../../src/scripts/market/portfolioBeta';

const part = (before: number, after: number) => ({ before, after, hedgedPercent: 0, longExposure: 0, shortExposure: 0, netExposure: 0 });
const beta: PortfolioBeta = {
  before: 0.73, after: 0.4, hedgedPercent: 45.5, longExposure: 1_100_000, shortExposure: -500_000, netExposure: 600_000,
  accounts: { taiwan: part(0.5, 0), ibkr: part(1.2, 1.2) }, missing: [], indexDate: '2026-12-28', sessions: 240, ibkrFetchedAt: '2026-12-25T18:26:01+00:00',
};

describe('beta after the hedge (2026-12-28)', () => {
  afterEach(() => { delete (window as any).AppLang; document.body.innerHTML = ''; });

  it('says how much the short took away, in both languages', () => {
    const zh = betaTexts(beta, true), en = betaTexts(beta, false);
    expect([zh.label, zh.value, zh.note]).toEqual(['避險後 Beta', '0.40', '避險前 0.73，避掉 46%']);
    expect([en.label, en.note]).toEqual(['Beta after hedge', '0.73 before, 46% hedged']);
    expect(zh.details).toContain('大盤跌 1%，約虧 NT$ 6,000');
    expect(zh.details).toContain('永豐 0.50 → 0.00');
    expect(en.details).not.toMatch(/[\u4e00-\u9fff]/);
  });

  it('does not claim a hedge without a short, and names what it could not count', () => {
    const plain = betaTexts({ ...beta, after: 0.73, shortExposure: 0, hedgedPercent: 0 }, true);
    expect([plain.label, plain.note]).toEqual(['Beta（沒有避險）', '']);
    // An option that could not be measured may be a hedge, so nothing is said about hedging.
    const unsure = betaTexts({ ...beta, shortExposure: 0, missing: ['賣權'] }, true);
    expect(unsure.label).toBe('Beta');
    expect(unsure.details).toContain('沒算進去：賣權');
    expect(betaTexts({ ...beta, netExposure: -200_000 }, true).details).toContain('約賺 NT$ 2,000');
  });

  it('shows the card only with a figure, and follows the language', () => {
    document.body.innerHTML = '<div id="portfolio-beta-card" hidden><span id="portfolio-beta-label"></span><strong id="portfolio-beta"></strong><small id="portfolio-beta-note"></small><div id="portfolio-beta-tooltip"></div></div>';
    let language = 'zh', changed = () => {};
    (window as any).AppLang = { get: () => language, onChange: (run: () => void) => { changed = run; } };
    const card = document.getElementById('portfolio-beta-card')!;
    showPortfolioBeta(beta);
    expect(card.hidden).toBe(false);
    language = 'en'; changed();
    expect(document.getElementById('portfolio-beta-label')!.textContent).toBe('Beta after hedge');
    showPortfolioBeta(null);
    expect(card.hidden).toBe(true);
  });
});
