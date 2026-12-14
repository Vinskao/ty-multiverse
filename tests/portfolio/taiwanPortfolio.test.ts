import { describe, it, expect } from 'vitest';
import { taiwanPortfolio } from '../../src/services/core/taiwanPortfolio';
import type { Portfolio } from '../../src/types/portfolio';

describe('Taiwan dashboard projection', () => {
    const merged = {
        cashBalance: 150, totalAssetsEstimated: 900, totalPnl: 90, leverageRatio: 1,
        positions: [{ pnl: 5 }], valuationNote: 'estimated; includes IBKR @ 32 USD/TWD',
        ibkr: { twd: { netLiquidation: 600 } },
        summaryFormulas: { cashBalance: '50 + 0 + IBKR 100', totalAssetsEstimated: '50 + 200 + 50 + IBKR 600' },
        regions: {
            taiwan: { cash: 50, totalAssets: 300, totalPnl: 5, leverage: 2 },
            overseas: { cash: 100, totalAssets: 600, totalPnl: 85, leverage: 0.5 },
            total: { cash: 150, totalAssets: 900, totalPnl: 90, leverage: 1 },
        },
    } as unknown as Portfolio;
    // 2026-10-16: IBKR came back to the portfolio views, so the unified totals must not be projected away.
    it('keeps the unified Taiwan and IBKR totals as the API sent them', () => {
        const result = taiwanPortfolio(merged);
        expect([result.cashBalance, result.totalAssetsEstimated, result.totalPnl, result.leverageRatio]).toEqual([150, 900, 90, 1]);
        expect(result.ibkr).toBeDefined();
        expect(result.regions?.overseas.totalAssets).toBe(600);
        expect(result.summaryFormulas?.totalAssetsEstimated).toBe('50 + 200 + 50 + IBKR 600');
    });
    it('accepts older Taiwan-only responses without regions', () => {
        const legacy = { ...merged, regions: undefined, ibkr: undefined };
        expect(taiwanPortfolio(legacy)).toBe(legacy);
    });
});
