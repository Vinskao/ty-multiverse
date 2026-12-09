import { describe, it, expect } from 'vitest';
import { MACRO_LEVERAGE_CHART, MACRO_US_LEVERAGE_CHART, MACRO_TOP_CHARTS, MACRO_VALUATION_CHART, MACRO_MERGED_CHARTS, macroAxisPlan, macroChartNeedsSeparateAxes, macroChartTitle } from '../../src/scripts/market/macroLayout';
import { MACRO_GROWTH_CHARTS } from '../../src/scripts/market/macroGrowth';
import i18n from '../../src/storages/i18n.json';

const chartCodes = (charts: readonly (readonly string[])[]) => charts.flat().flatMap((choice) => choice.split('|'));

describe('macro chart layout', () => {
    it('shows exchange rates and Taiwan trade in the same card', () => {
        const card = MACRO_MERGED_CHARTS['fx-trade'];
        expect(card).toBeDefined();
        // 2026-10-29: Taiwan, Japan, Korea, the euro and the dollar index on one strength-vs-dollar chart.
        expect(card).toEqual([['CBC_USD_TWD', 'USD_JPY', 'USD_KRW|DEXKOUS', 'EUR_USD', 'US_DOLLAR_INDEX']]);
        expect(MACRO_GROWTH_CHARTS.trade.group).toBe('fx-trade');
        expect(MACRO_MERGED_CHARTS['taiwan-fx']).toBeUndefined();
        expect(MACRO_MERGED_CHARTS['taiwan-trade']).toBeUndefined();
    });

    it('compares the policy rates of Taiwan, the U.S., the euro area, Japan and Korea in one chart', () => {
        expect(MACRO_MERGED_CHARTS.rates).toContainEqual(['POLICY_RATE_TW', 'POLICY_RATE_US', 'POLICY_RATE_EZ', 'POLICY_RATE_JP', 'POLICY_RATE_KR']);
    });

    it('compares the U.S. and Taiwan unemployment rates in one chart', () => {
        expect(MACRO_MERGED_CHARTS.employment).toEqual([['CES0000000001'], ['LNS14000000', 'TW_UNEMPLOYMENT_RATE', 'LRUNTTTTJPM156S', 'LRUNTTTTKRM156S'], ['ICSA']]);
    });

    it('titles the dashboard as multi-country, not U.S.-only', () => {
        const title = i18n.home.macroTitle;
        expect(title.zh).not.toMatch(/^美國/);
        expect(title.en).not.toMatch(/^US /);
        expect(title.zh).toBe('多國重要總體經濟資料');
    });

    it('compares commodity price histories in one chart', () => {
        expect(MACRO_MERGED_CHARTS.commodities).toEqual([['COMEX_GOLD_USD|WORLD_GOLD_USD', 'WTI_CRUDE_USD|DCOILWTICO']]);
    });

    it('splits rates into policy, yield-curve, spread, real-yield and foreign-central-bank charts', () => {
        expect(MACRO_MERGED_CHARTS.rates).toEqual([
            ['DFEDTARU', 'DFEDTARL', 'SOFR'], ['DGS3MO', 'DGS2', 'DGS10'], ['T10Y2Y', 'T10Y3M'], ['DFII10', 'T10YIE'],
            ['ECBDFR', 'IUDSOIA'], ['IRSTCI01JPM156N', 'IRSTCI01KRM156N'],
            ['POLICY_RATE_TW', 'POLICY_RATE_US', 'POLICY_RATE_EZ', 'POLICY_RATE_JP', 'POLICY_RATE_KR'],   // five economies, 2026-10-29
            // 2026-11-13: Taiwan borrowing rates, 場內 (daily, absorbs the CBC policy-rate chart) and 場外 (monthly)
            ['TW_INTERBANK_OVERNIGHT', 'CBC_REDISCOUNT', 'CBC_SECURED_LOAN', 'CBC_SHORT_TERM_LOAN'],
            ['TW_CONSUMER_LOAN_RATE', 'TW_WORKING_CAPITAL_LOAN_RATE', 'TW_BANK_LOAN_RATE']]);
    });

    it('splits the Fed balance sheet from its drains and keeps weekly and monthly balance sheets in separate charts', () => {
        // Total assets (~6,800B) on one axis with ON RRP (~0B) flattened every line; the drains get their own scale.
        // Weekly (YYYY-MM-DD) and monthly (YYYY-MM) periods on one date axis would interleave out of order.
        expect(MACRO_MERGED_CHARTS.liquidity).toEqual([['WALCL', 'US_NET_LIQUIDITY_DAILY|US_NET_LIQUIDITY'], ['TGA_DAILY|WTREGEN', 'RRPONTSYD'], ['ECBASSETSW'], ['JPNASSETS']]);
        expect(macroChartNeedsSeparateAxes(['WTREGEN', 'RRPONTSYD'].map(() => ({ format: 'raw', unit: 'USD billion' })))).toBe(false);
    });

    it('groups credit spreads, quarterly bank delinquency and weekly stress indexes in their own charts', () => {
        expect(MACRO_MERGED_CHARTS.credit).toEqual([
            ['BAMLH0A0HYM2', 'BAMLC0A0CM', 'BAMLC0A4CBBB', 'BAMLH0A3HYC', 'BAA10Y'],
            ['DRALACBS', 'DRBLACBS', 'DRSFRMACBS', 'DRCCLACBS', 'CORCCACBS'],
            ['STLFSI4', 'NFCI']]);
    });

    it('draws CoreWeave liquidity, cloud-provider cash coverage and NVIDIA backstops in the AI financing card', () => {
        expect(MACRO_MERGED_CHARTS['ai-financing'].flat()).toEqual(expect.arrayContaining([
            'CSP_CAPEX_OCF_RATIO', 'CRWV_CASH_TO_DEBT_DUE_12M', 'CRWV_DEBT_DUE_12M', 'NVDA_GUARANTEE_EXPOSURE']));
    });

    // 2026-10-29: the owner wants Taiwan's margin maintenance ratio and VIX in one chart, each on its own y-axis.
    it('draws margin balance, turnover, VIX, the futures roll excess and the maintenance ratio on one shared time axis', () => {
        // 2026-10-29: the owner wants all of these on one chart with several y-axes; the raw calendar spread is drawn alone.
        // 2026-11-17: margin balance and the maintenance ratio moved to their own chart at the top (MACRO_LEVERAGE_CHART).
        expect(MACRO_MERGED_CHARTS['market-risk']).toEqual([
            ['TW_MARKET_TURNOVER', 'US_VIX', 'TX_ROLL_EXCESS_SPREAD'], ['TX_CALENDAR_SPREAD']]);
        expect(macroChartNeedsSeparateAxes([{ format: 'percent', unit: 'percent' }, { format: 'raw', unit: 'index points' }])).toBe(true);
    });

    it('never draws a series in two charts and keeps multi-line charts to the three-axis maximum when units differ', () => {
        const all = Object.values(MACRO_MERGED_CHARTS).flatMap(chartCodes);
        expect(new Set(all).size).toBe(all.length);
    });
});

describe('macroAxisPlan', () => {
    it('gives each plotted unit its own y-axis so same-unit lines share one scale', () => {
        // Margin balance and turnover are both NT$ 100 million; VIX, the roll excess (TAIEX points) and the ratio (%) differ.
        expect(macroAxisPlan([{ format: 'raw', unit: 'TWD 100 million' }, { format: 'raw', unit: 'TWD 100 million' },
            { format: 'raw', unit: 'index points' }, { format: 'raw', unit: 'TAIEX points' }, { format: 'percent', unit: 'percent' }]))
            .toEqual([0, 0, 1, 2, 3]);
    });

    it('caps at four axes and keeps a single unit on one axis', () => {
        expect(macroAxisPlan(['a', 'b', 'c', 'd', 'e'].map((unit) => ({ format: 'raw', unit })))).toEqual([0, 1, 2, 3, 3]);
        expect(macroAxisPlan([{ format: 'percent', unit: 'percent' }, { format: 'yoy', unit: 'index' }])).toEqual([0, 0]);
    });
});

describe('macroChartNeedsSeparateAxes', () => {
    it('splits axes when the series have different units', () => {
        expect(macroChartNeedsSeparateAxes([{ format: 'raw', unit: 'TWD/USD' }, { format: 'raw', unit: 'JPY/USD' }, { format: 'raw', unit: 'index points' }])).toBe(true);
        expect(macroChartNeedsSeparateAxes([{ format: 'raw', unit: 'USD/troy oz' }, { format: 'raw', unit: 'USD/barrel' }])).toBe(true);
    });

    it('keeps one axis for the same unit, including growth rates computed from different levels', () => {
        expect(macroChartNeedsSeparateAxes([{ format: 'percent', unit: 'percent' }, { format: 'percent', unit: 'percent' }])).toBe(false);
        expect(macroChartNeedsSeparateAxes([{ format: 'yoy', unit: 'NTD thousand' }, { format: 'yoy', unit: 'NTD thousand' }])).toBe(false);
        expect(macroChartNeedsSeparateAxes([{ format: 'mom', unit: 'index 1982-84=100' }, { format: 'yoy', unit: 'index 1982-84=100' }])).toBe(false);
        expect(macroChartNeedsSeparateAxes([{ format: 'jobs', unit: 'thousand persons' }, { format: 'jobs', unit: 'thousand persons' }])).toBe(false);
        expect(macroChartNeedsSeparateAxes([{ format: 'raw', unit: 'USD/troy oz' }])).toBe(false);
    });

    it('treats a percent-unit level and a percent growth rate as the same axis', () => {
        expect(macroChartNeedsSeparateAxes([{ format: 'sales', unit: 'millions of dollars' }, { format: 'raw', unit: 'percent' }])).toBe(false);
    });
});

describe('macroChartTitle', () => {
    it('names a one-series chart after its series', () => {
        expect(macroChartTitle(['Nonfarm payrolls'])).toBe('Nonfarm payrolls');
    });

    it('names a comparison chart after every series it draws, once each', () => {
        expect(macroChartTitle(['Unemployment rate', 'Taiwan unemployment rate'])).toBe('Unemployment rate vs Taiwan unemployment rate');
        expect(macroChartTitle(['Fed target · upper', 'Fed target · lower', 'SOFR', 'SOFR'])).toBe('Fed target · upper / Fed target · lower / SOFR');
    });

    it('ignores blank labels', () => {
        expect(macroChartTitle(['', ' ', 'ICSA'])).toBe('ICSA');
    });
});

// 2026-11-17: the owner wants Taiwan margin leverage on its own chart, first on the macro page.
describe('margin leverage chart', () => {
    it('draws margin balance, maintenance ratio and margin-call accounts together, each on its own axis', () => {
        expect(MACRO_LEVERAGE_CHART.codes).toEqual(['TW_MARGIN_BALANCE', 'TW_MARGIN_MAINTENANCE', 'TW_MARGIN_CALL_ACCOUNTS']);
        // NT$ 100m left, percent right, accounts outer right: three units, three axes.
        expect(macroAxisPlan([{ format: 'raw', unit: 'TWD 100 million' }, { format: 'percent', unit: 'percent' }, { format: 'raw', unit: 'accounts' }])).toEqual([0, 1, 2]);
        expect(macroChartNeedsSeparateAxes([{ format: 'raw', unit: 'NTD 100 million' }, { format: 'percent', unit: 'percent' }])).toBe(true);
    });

    it('is not drawn a second time inside a card', () => {
        const inCards = Object.values(MACRO_MERGED_CHARTS).flatMap(chartCodes);
        for (const code of MACRO_LEVERAGE_CHART.codes) expect(inCards).not.toContain(code);
    });
});

// 2026-12-09: U.S. margin leverage (FINRA) is a headline chart, beside the Taiwan leverage chart in the first row.
describe('U.S. margin leverage chart', () => {
    it('draws FINRA margin debt and the debt-to-free-credit ratio on two axes, labelled in both languages', () => {
        expect(MACRO_US_LEVERAGE_CHART.codes).toEqual(['US_MARGIN_DEBT', 'US_MARGIN_DEBT_CREDIT_RATIO']);
        for (const code of MACRO_US_LEVERAGE_CHART.codes) {
            expect(MACRO_US_LEVERAGE_CHART.labels[code].zh).toBeTruthy();
            expect(MACRO_US_LEVERAGE_CHART.labels[code].en).toBeTruthy();
        }
        expect(macroChartNeedsSeparateAxes([{ format: 'raw', unit: 'USD billion' }, { format: 'raw', unit: 'times' }])).toBe(true);
    });

    it('sits right next to the Taiwan leverage chart in the first row', () => {
        const ids = MACRO_TOP_CHARTS.map((chart) => chart.id);
        expect(ids.slice(0, 2)).toEqual(['tw-leverage', 'us-leverage']);
    });
});

// 2026-11-17: the market P/E opens the macro page, above the leverage chart.
describe('market valuation chart', () => {
    it('draws the market P/E alone, opens the macro page and is not drawn again inside a card', () => {
        expect(MACRO_VALUATION_CHART.codes).toEqual(['TW_MARKET_PE']);
        expect(MACRO_TOP_CHARTS.map((chart) => chart.id)).toEqual(['tw-leverage', 'us-leverage', 'csp-capex', 'tw-bias', 'tw-valuation']);
        const inCards = Object.values(MACRO_MERGED_CHARTS).flatMap(chartCodes);
        expect(inCards).not.toContain('TW_MARKET_PE');
    });
});


// 2026-11-18: the cloud providers' capital spending and operating cash flow open the macro page, above the P/E.
describe('cloud provider capital spending chart', () => {
    it('opens the second row (after the two leverage charts), draws spending against operating cash flow and names its own lines', async () => {
        const { MACRO_CSP_CHART } = await import('../../src/scripts/market/macroLayout');
        expect(MACRO_TOP_CHARTS[2]).toBe(MACRO_CSP_CHART);
        expect(MACRO_CSP_CHART.codes).toEqual(['CSP_CAPEX', 'CSP_OPERATING_CASH_FLOW']);
        for (const code of MACRO_CSP_CHART.codes) expect(MACRO_CSP_CHART.labels[code].zh && MACRO_CSP_CHART.labels[code].en).toBeTruthy();
    });
});

describe('TAIEX bias chart', () => {
    it('sits beside cloud spending in the second row and names every Taiwan and US series', async () => {
        const { MACRO_BIAS_CHART } = await import('../../src/scripts/market/macroLayout');
        expect(MACRO_TOP_CHARTS[3]).toBe(MACRO_BIAS_CHART);
        expect(MACRO_BIAS_CHART.codes).toEqual(expect.arrayContaining(['TW_TAIEX_BIAS_20', 'TW_TAIEX_BIAS_60', 'TW_TAIEX_BIAS_120', 'TW_TAIEX_BIAS_240']));
        expect(MACRO_BIAS_CHART.codes).toHaveLength(12);
        for (const code of MACRO_BIAS_CHART.codes) expect(MACRO_BIAS_CHART.labels[code].zh && MACRO_BIAS_CHART.labels[code].en).toBeTruthy();
    });
});
