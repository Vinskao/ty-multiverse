import type { PortfolioBeta } from '../scripts/market/portfolioBeta';

export interface PortfolioPosition {
    code: string;
    name?: string;
    productType: string;
    direction: string;
    quantity: number;
    signedQuantity: number;
    ydQuantity: number;
    averagePrice: number;
    lastPrice: number;
    pnl: number;
    marketValue: number;
    allocationValue?: number;
    contractSizeShares?: number;
    pointValue?: number;  // index futures: NT$ per point
    underlyingCode?: string;
    valuationFormula?: string;
    assetPercentage: number;
}

export interface FuturesSummary {
    equity: number;
    equityAmount: number;
    availableMargin: number;
    openPositionPnl: number;
    maintenanceMargin: number;
    initialMargin: number;
    positionCount: number;
}

export interface Portfolio {
    beta?: PortfolioBeta | null;
    cashBalance: number | null;
    stockCashBalance?: number | null;
    futuresAvailableCash?: number;
    balanceAvailable: boolean;
    balanceError?: string;
    accountErrors?: Record<string, string>;
    balanceDate: string;
    totalAssetsEstimated: number | null;
    totalPositionExposure: number;
    stockMarketValue?: number;
    futuresContractExposure?: number;
    futuresEquity?: number;
    leverageRatio?: number | null;
    totalPnl: number;
    positionCount: number;
    cashPercentage: number;
    positions: PortfolioPosition[];
    stockPositions?: PortfolioPosition[];
    futuresPositions?: PortfolioPosition[];
    futuresSummary?: FuturesSummary;
    summaryFormulas?: {
        cashBalance?: string | null;
        totalAssetsEstimated?: string | null;
        totalPnl?: string | null;
        leverageRatio?: string | null;
    };
    ibkr?: {
        accountId: string;
        baseCurrency: string;
        usdTwdRate: number;
        rateSource: string;
        usd: {
            cashBalance: number;
            netLiquidation: number;
            grossPositionValue: number;
            unrealizedPnl: number;
            realizedPnl: number;
        };
        twd: {
            cashBalance: number;
            netLiquidation: number;
            grossPositionValue: number;
            netPositionValue?: number;  // longs minus shorts, only with a short
            unrealizedPnl: number;
        };
        positions: Array<{
            code: string;
            name: string;
            assetClass: string;
            currency: string;
            quantity: number;
            averagePrice: number;
            lastPrice: number;
            marketValue: number;
            marketValueTwd: number;
            pnl: number;
            pnlTwd: number;
        }>;
        fetchedAt: string;
        source: string;
    };
    regions?: {
        taiwan: RegionFigures;
        overseas: RegionFigures;
        total: RegionFigures;
        crypto?: RegionFigures;  // Binance in NT$; cash and P/L are null (unknown)
    };
    // Read-only Binance balances, valued in USDT and converted to NT$.
    binance?: {
        source: string;
        quoteAsset: string;
        fetchedAt: string;
        usdTwdRate: number;
        fxSource: string;
        usdt: { total: number; positions: number; otherWallets: number; wallets: Record<string, number>; unrealizedPnl?: number | null; realizedPnl?: number | null };
        twd: { total: number; positions: number; otherWallets: number; unrealizedPnl?: number | null };
        // Moving-average cost from stablecoin trades and converts; uncovered coins (deposits, rewards) have no cost.
        costBasis?: Record<string, { heldQuantity: number; coveredQuantity: number; uncoveredQuantity: number;
            averageCostUsdt: number | null; priceUsdt: number; unrealizedPnlUsdt: number | null; unrealizedPnlTwd: number | null;
            realizedPnlUsdt: number | null; events: number }>;
        positions: Array<{ asset: string; name: string; wallet: string; quantity: number; priceUsdt: number; valueUsdt: number; valueTwd: number }>;
        unpriced: string[];
    };
    fetchedAt: string;
    source: string;
    valuationNote: string;
}

export interface RegionFigures {
    cash: number | null;
    totalAssets: number | null;
    totalPnl: number | null;
    leverage: number | null;
}

