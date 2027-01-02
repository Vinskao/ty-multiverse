import { shareButton } from './share/share';
import { stockSharePath } from './market/stockDeepLink';
import { initPeerSection, showPeerComparison } from './market/peerComparison';
import { byline, type Researcher } from './market/researcherByline';
import { openFold } from './home/fold';
import { sharedFetch } from './net/sharedFetch';
import { waitLine, whileBusy, writeWait } from './loading/loading';
import { removeOpportunity, removeWatched } from './market/removeOpportunity';
import { nameInGroups, takeStockDeepLink } from './market/stockDeepLink';
import { marketSizeView, type MarketSize } from './market/marketSize';
import { prioritizeMacroGroups, type MacroCountry } from './market/macroCountry';
import type { Portfolio, PortfolioPosition } from '../types/portfolio';
import { taiwanPortfolio } from '../services/core/taiwanPortfolio';
import { showPortfolioBeta } from './market/portfolioBeta';
import { hasOverseasRegion, regionSplit } from './market/portfolioRegions';
// 加上tooltip
// 使用 astro:page-load 來支援 View Transitions 的客戶端導航
import { serviceAvailabilityManager } from '../services/core/serviceAvailabilityManager';
import { SERVICE_KEYS } from '../common/constants/serviceKeys';
import { config } from '../services/core/config';
import i18nData from '../storages/i18n.json';
import { shiftMacroPeriod, macroHistoryLimit, macroSeriesPoints, macroCommonStart, resolveMacroCode, dedupeMacroEvents, macroEventInstant, MACRO_FOREIGN_EVENT, macroAxisRange, MACRO_SERIES_TONES, macroValueAtOrBefore, macroPeriodLabel, type MacroSeriesTone, type MacroSeriesFormat } from './market/macroSeries';
import { TDCC_BUCKETS, tdccBuckets, tdccChangeSeries } from './market/tdcc';
import { formatNumber, formatWithUnit, formatAxisTick, numberKindFor, publishedDigits, type NumberKind } from './format/numbers';
import { analysisRating } from './market/analysisRating';
import { buyOpportunities } from './market/opportunities';
import { markOpenTile, openFirstTile, renderCategoryBoard } from './market/categoryBoard';
import { isTaiwanInstrument, analysisRecordCode, instrumentMarket, instrumentMarketLabel } from './market/instrumentIdentity';
import { companyEventSourceUrl, conferenceOtherScheduleCounts, hasStockNotice, marketEventKey, stockNotices, type StockNotice } from './market/companyEventPresentation';
import { parseResearchRecord, researchRecordCode, industryDiagrams, industryPeers, groupsForCode, type IndustryGroup } from './market/researchMap';
import { HOLDING_KIND_HEADINGS, holdingGroupKey } from './market/holdingsGroups';
import { lazyLoader, memoizeAsync, type LazyLoader } from './lazy';
import { wireCardShares } from './cards/shareCards';
import { holdingFilters, filterForReportTag, reportTagForFilter, type HoldingFilter, type HoldingRow } from './market/holdingsFilter';
import { renderResearchContent } from './market/researchContent';
import { addResearchDiagramZoom } from './market/researchDiagramZoom';
import { getMermaidConfig } from './mermaid-theme';
import { FUNDAMENTAL_CHARTS, fundamentalChartLines, fundamentalUnitLabel, type FundamentalUnit, REVENUE_CHART_TITLE } from './market/fundamentalsCharts';
import { overseasDetailTabs, overseasHistoryPoints, overseasFundamentalsPayload, OVERSEAS_PRICE_SOURCE, type OverseasResearch } from './market/overseasResearch';
import { buildResearchContext, brokerAvailabilityLabel } from './market/researchContext';
import { futuresProxyReadout, liveReadout, withLivePoint, type LiveFuturesProxy, type LiveVolatility } from './market/macroLive';
import { biasBreakAlert } from './market/macroBiasAlert';
import { MACRO_BIAS_WINDOWS, MACRO_BORROWING_CHARTS, MACRO_MERGED_CHARTS, MACRO_VOLATILITY_CHARTS, macroAxisPlan, macroChartNeedsSeparateAxes, macroChartTitle, MACRO_TOP_CHARTS } from './market/macroLayout';
import { MACRO_GROUP_SPECS, type MacroText } from './market/macroGroups';
import { MACRO_SPEED_HEADINGS, isMacroPopulationCode, macroSpeedOf, splitMacroBySpeed, type MacroSpeed } from './market/macroSpeed';
import macroLogicGraph from '../storages/macroLogicGraph.json';
import { chartCodes, type MacroChainNode, type MacroGraph } from './market/macroChains';
import { renderMacroChains, type MacroNodeAnalysis } from './market/macroChainView';
import { initForeignFlowStrip } from './home/foreignFlowStrip';
import { initTrendTurn } from './market/trendTurn';
import { initBottomSignal } from './market/bottomSignal';
import { foreignPositionSummary, OPEN_INTEREST_FIELDS, OPEN_INTEREST_SOURCE } from './market/futuresPositions';
import { MACRO_GROWTH_CHARTS, macroGrowthMode, macroGrowthModes, setMacroGrowthMode, macroMoneyStock, type MacroGrowthMode } from './market/macroGrowth';
import { automationNotice, type AutomationStatus } from './market/automationStatus';
import { ibLoginControl } from './market/ibLogin';
import { buildResearchEconomicsFromReturns, tokenCostsFromDaily, type TokenCostPoint } from './market/researchEconomics';
import { here, invitation, moreEvents, moreHoldings, returnNote, type FounderReturn } from './market/founderView';
import { callWithSignIn, signInHeaders, signInToken, SignedOut } from './auth/callWithSignIn';
import { renderResearchReturnChart } from './market/researchEconomicsChart';
import { initHeroSearch } from './home/heroSearch';
import { landSearchHit } from './search/landing';
let _searchLandingCleanup: (() => void) | undefined;
import { trackReaderEvent } from './analytics/readerEvents';
import { createFulltextSearch } from './market/reportFulltext';
import { canUploadReports, claimDateLabel, reportDateLabel, reportClaimTone, reportFileAllowed, reportStatusLabel, reportIsChannelPost, reportIsWebArticle, reportMetaLine, reportDocumentGroupMeta, groupReportDocuments, reportClaimRelevantToResearchTags, reportIndustryForReport, reportTagIdForReport, reportIsBenchmarkAnnual, filterMarketReports, reportHasAnalyzableText, planReportUploads, type MarketReport } from './market/reports';
import { reportRecencyWeights } from './market/reportStats';
import { reportClaimsDetails } from './market/reportClaimsView';
import { feedbackEnd } from './feedback/feedback';
import { researchTagLabel, researchTagIdsForIndustryGroup, researchTagIdsForText, segmentsForResearchTags, type ResearchTagId } from './market/researchTaxonomy';
import { renderPriceChart } from './market/priceChart';
import { priceCandles, statementComparisons, overseasPePoints, type StatementComparisons, type EpsSnapshot } from './market/priceComparison';
import { addedNotice, canEditCustomSelection } from './market/customSelection';
import type { TargetAction, TargetView } from './market/priceTargets';
import { watchBadge } from './market/watchBadge';
import { renderTargetDetails } from './market/targetDetails';
import { goToAccount, setAccountSections } from './market/accountSections';
import { chartView, visibleRows, addChartControls, bindChartZoom } from './market/chartViewport';
import { withLiveBar } from './market/liveBar';
import { clockText, dayText, momentText, monthText, taipeiDay } from './format/dates';

let _leetcodeAvailabilityCleanup: (() => void) | null = null;
let _marketQuoteTimer: number | null = null;
let _portfolioTimer: number | null = null;
let _marketEventsTimer: number | null = null;
let _macroRefreshTimer: number | null = null;
let _marketLangCleanup: (() => void) | null = null;
let _heroSearchCleanup: (() => void) | null = null;
// Below-the-fold sections load when scrolled near (see lazy.ts); the refresh timers only touch sections that are already loaded.
let _lazyLoaders: LazyLoader[] = [];
let macroLoader: LazyLoader | null = null;
let returnLoader: LazyLoader | null = null;
let eventsLoader: LazyLoader | null = null;
let reportsLoader: LazyLoader | null = null;
let peerLoader: LazyLoader | null = null;
// One request for every industry group, shared by all holdings (was one request per holding, repeated on every language switch).
const loadAllIndustryGroups = memoizeAsync(async () => {
    const response = await fetch(astroApiPath('/api/market/dashboard/industries'), { cache: 'no-store', signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const body = await response.json();
    return (Array.isArray(body.groups) ? body.groups : []) as IndustryGroup[];
});
let selectedMarketInstrument: DashboardInstrument | null = null;
const marketHistoryCache = new Map<string, { payload: MarketHistoryPayload; fetchedAt: number }>();
const MARKET_HISTORY_CACHE_TTL_MS = 5 * 60 * 1000;

const marketChartLayouts = new Map<HTMLElement, { width: number; redraw: () => void }>();
let marketChartResizeObserver: ResizeObserver | null = null;
function observeMarketChart(target: HTMLElement, redraw: () => void) {
    if (!marketChartResizeObserver) {
        marketChartResizeObserver = new ResizeObserver((entries) => {
            for (const entry of entries) {
                const chart = marketChartLayouts.get(entry.target as HTMLElement);
                const width = (entry.target as HTMLElement).clientWidth;
                if (chart && width > 0 && Math.abs(width - chart.width) > 1) chart.redraw();
            }
        });
    }
    marketChartLayouts.set(target, { width: target.clientWidth, redraw });
    marketChartResizeObserver.observe(target);
}
document.addEventListener('astro:before-swap', () => {
    marketChartResizeObserver?.disconnect();
    marketChartLayouts.clear();
});

// Phones: the chart panel opens directly under the tapped row (accordion) instead of at the bottom of the
// whole watchlist. Wider screens keep it in the right-hand column.
const MARKET_ACCORDION_QUERY = '(max-width: 768px)';
let marketDetailRow: HTMLElement | null = null;
// The tab the user last picked; kept when switching to another instrument.
let preferredMarketTab: string | null = null;
type MarketCompanyEvent = { code: string; name: string; type: 'monthly_revenue' | 'financial_report' | 'investor_conference' | 'insider_transfer' | 'insider_untransferred' | 'insider_buy' | 'volume_spike'; period?: string; date: string; dateTime?: string; status: 'recent' | 'upcoming' | 'active'; highlight: boolean; source?: string; sourceUrl?: string; market?: string };
let marketEventsByCode = new Map<string, MarketCompanyEvent[]>();
let marketEventInstruments = new Map<string, DashboardInstrument>();
let marketAutoInstruments: DashboardInstrument[] = [];
let marketHoldingIndustries = new Map<string, IndustryGroup[]>();
let marketCustomInstruments: DashboardInstrument[] = [];
let marketDashboardSequence = 0;

function placeMarketDetail(row: HTMLElement | null, scroll = true) {
    const detail = document.getElementById('market-instrument-detail');
    const section = document.getElementById('market-chart-section');
    if (!detail || !section) return;
    marketDetailRow = row;
    const accordion = window.matchMedia(MARKET_ACCORDION_QUERY).matches;
    if (accordion && row) {
        if (row.nextElementSibling !== detail) row.after(detail);
        detail.classList.add('market-instrument-detail--inline');
        const top = row.getBoundingClientRect().top;
        if (scroll && (top < 0 || top > window.innerHeight * 0.35)) row.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (detail.parentElement !== section) {
        section.prepend(detail);
        detail.classList.remove('market-instrument-detail--inline');
    }
}

function initMarketWatchlist() {
    const row = document.getElementById('txf-quote-section') as HTMLButtonElement | null;
    const detail = document.getElementById('market-instrument-detail');
    if (!row || !detail || row.dataset.bound === 'true') return;
    row.dataset.bound = 'true';
    row.addEventListener('click', () => {
        const expanded = row.getAttribute('aria-expanded') === 'true';
        row.setAttribute('aria-expanded', String(!expanded));
        document.querySelectorAll<HTMLButtonElement>('.market-watch-row--selected').forEach((item) => item.setAttribute('aria-expanded', 'false'));
        markOpenTile();
        detail.hidden = expanded;
        const placeholder = document.getElementById('market-chart-placeholder');
        if (placeholder) placeholder.hidden = !expanded;
        if (!expanded) {
            setMarketDetailInstrument({ code: 'TXF', name: 'TAIEX Futures', productType: 'futures' });
            placeMarketDetail(row);
        }
    });
    document.querySelectorAll<HTMLButtonElement>('[data-market-tab]').forEach((tab) => {
        tab.addEventListener('click', () => {
            if (tab.disabled) return;
            preferredMarketTab = tab.dataset.marketTab || 'price';
            selectMarketDetailTab(preferredMarketTab);
        });
    });
    // Rotating the phone or resizing across the breakpoint moves the open panel to the right place.
    window.matchMedia(MARKET_ACCORDION_QUERY).addEventListener('change', () => {
        const panel = document.getElementById('market-instrument-detail');
        if (panel && !panel.hidden) placeMarketDetail(marketDetailRow, false);
    });
}

interface DashboardInstrument {
    code: string; name: string; productType: 'stock' | 'futures' | 'crypto';
    market?: string;  // TW, US, JP, KR, CRYPTO…; overseas codes can share digits with Taiwan codes (6857)
    underlyingCode?: string;
    quote?: TxfQuote | null;
    // Set on stocks the analyst added to the custom area from research reports.
    source?: string; reason?: string; reports?: number; expiresAt?: string;
}
interface MarketDashboardPayload {
    fixed: DashboardInstrument;
    automatic: { snapshotAt: string | null; positions: DashboardInstrument[]; more?: number };
    custom: DashboardInstrument[];
}

type MarketHistoryValues = Record<string, number | boolean>;
interface MarketHistoryPoint { date: string; code: string; name: string; sources: Record<string, MarketHistoryValues> }
interface MarketHistoryPayload { code: string; points: MarketHistoryPoint[] }

function marketI18n(key: string, fallback: string) {
    const language = String((window as any).AppLang?.get?.() || 'en').toLowerCase().startsWith('zh') ? 'zh' : 'en';
    return (i18nData as any).home?.[key]?.[language] || fallback;
}

// Inline bilingual text for composed phrases that do not warrant an i18n.json key.
function marketText(en: string, zh: string) {
    return marketLocale() === 'zh-TW' ? zh : en;
}
const vsQuarter = () => marketText('QoQ', '較上季');
const vsYear = () => marketText('YoY', '較去年同期');

function historyValue(point: MarketHistoryPoint, sourceKeys: string[], field: string): number | null {
    for (const source of sourceKeys) {
        const value = point.sources[source]?.[field];
        if (typeof value === 'number') return value;
    }
    return null;
}

// negative: an outflow (sells, borrowed-stock sales) is drawn below the zero axis as a negative value.
interface HistoryChartField { label: string; color: string; sourceKeys: string[]; field: string; negative?: boolean; tooltip?: (point: MarketHistoryPoint, value: number) => string }
interface HistoryChartOptions { hiddenSeries?: Set<number>; bars?: boolean; height?: number; format?: (value: number) => string; area?: boolean }

function marketLocale() {
    return String((window as any).AppLang?.get?.() || 'en').toLowerCase().startsWith('zh') ? 'zh-TW' : 'en-US';
}

function compactNumber(value: number, digits = 1): string {
    if (!Number.isFinite(value)) return '—';
    return Math.abs(value) >= 10_000
        ? new Intl.NumberFormat(marketLocale(), { notation: 'compact', maximumFractionDigits: digits }).format(value)
        : value.toLocaleString(marketLocale(), { maximumFractionDigits: 2 });
}

// Rounds the value range outward to 1/2/2.5/5×10ⁿ steps so axis labels read 0, 25, 50…
function niceScale(low: number, high: number, count = 4) {
    if (low === high) { const pad = Math.abs(low) * .05 || 1; low -= pad; high += pad; }
    const raw = (high - low) / count; const magnitude = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((candidate) => candidate >= raw) ?? raw;
    const niceLow = Math.floor(low / step) * step; const niceHigh = Math.ceil(high / step) * step;
    const ticks: number[] = [];
    for (let value = niceLow; value <= niceHigh + step / 2; value += step) ticks.push(Number(value.toPrecision(12)));
    return { low: niceLow, high: niceHigh, ticks };
}

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, className?: string): SVGElementTagNameMap[K] {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
    if (className) element.setAttribute('class', className);
    return element;
}

export function drawMarketHistoryChart(targetId: string, points: MarketHistoryPoint[], fields: HistoryChartField[], options: HistoryChartOptions = {}) {
    const target = document.getElementById(targetId);
    if (!target) return;
    options.hiddenSeries ??= new Set<number>();
    const hiddenSeries = options.hiddenSeries;
    const allPoints = points;
    const dates = allPoints.map(point => point.date);
    const redraw = () => drawMarketHistoryChart(targetId, allPoints, fields, options);
    observeMarketChart(target, redraw);
    points = visibleRows(allPoints, point => point.date, chartView(targetId, dates).window);
    target.replaceChildren();
    addChartControls(target, targetId, dates, redraw, marketLocale() === 'zh-TW');
    const bars = Boolean(options.bars);
    const format = options.format ?? ((value: number) => compactNumber(value));
    const series = fields.map((field) => ({ ...field, values: points.map((point) => {
        const value = historyValue(point, field.sourceKeys, field.field);
        return value !== null && field.negative ? -Math.abs(value) : value;
    }) }));
    const values = series.flatMap((item) => item.values.filter((value): value is number => value !== null));
    if (!points.length || !values.length) { target.append(document.createTextNode(marketText('No observations in this range. Choose a wider range.', '此範圍沒有觀察值，請選更長的時間範圍。'))); return; }

    const width = Math.max(220, Math.min(900, target.clientWidth || 900)); const height = options.height ?? 260;
    const left = 58; const right = width - 14; const top = 12; const bottom = height - 30;
    let low = Math.min(...values); let high = Math.max(...values);
    if (bars) { low = Math.min(0, low); high = Math.max(0, high); }
    else { const pad = (high - low) * .1; low -= pad; high += pad; }
    const scale = niceScale(low, high, height < 200 ? 3 : 4);
    const slot = (right - left) / Math.max(points.length, 1);
    const x = (i: number) => bars ? left + slot * (i + .5) : left + (points.length < 2 ? (right - left) / 2 : i / (points.length - 1) * (right - left));
    const y = (v: number) => top + ((scale.high - v) / (scale.high - scale.low)) * (bottom - top);

    const svg = svgEl('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img' }, 'market-history-chart');
    svg.setAttribute('aria-label', fields.map((field) => field.label).join(' / '));
    const band = svgEl('rect', { y: top, height: bottom - top, width: slot }, 'market-history-band'); band.style.display = 'none'; svg.append(band);
    for (const tick of scale.ticks) {
        svg.append(svgEl('line', { x1: left, x2: right, y1: y(tick), y2: y(tick) }, tick === 0 && scale.low < 0 ? 'market-history-zero' : 'market-history-grid'));
        const label = svgEl('text', { x: left - 10, y: y(tick) + 4, 'text-anchor': 'end' }, 'market-history-axis-label');
        label.textContent = format(tick); svg.append(label);
    }
    const sameYear = points[0].date.length > 7 && points[0].date.slice(0, 4) === points[points.length - 1].date.slice(0, 4);
    const tickCount = Math.min(points.length, width < 480 ? 3 : height < 200 ? 4 : 6);
    for (let tick = 0; tick < tickCount; tick++) {
        const index = Math.round(tick * (points.length - 1) / Math.max(tickCount - 1, 1));
        const anchor = bars ? 'middle' : tick === 0 ? 'start' : tick === tickCount - 1 ? 'end' : 'middle';
        const label = svgEl('text', { x: x(index), y: height - 8, 'text-anchor': anchor }, 'market-history-axis-label');
        label.textContent = sameYear ? dayText(points[index].date, undefined, points[index].date) : points[index].date; svg.append(label);
    }

    const hoverDots: (SVGCircleElement | null)[] = [];
    series.forEach((item, si) => {
        const before = new Set(svg.children);
        if (bars) {
            const w = Math.max(1.5, Math.min(18, slot * .78 / series.length));
            item.values.forEach((v, i) => {
                if (v === null) return;
                svg.append(svgEl('rect', { x: x(i) - w * series.length / 2 + si * w + w * .06, y: Math.min(y(0), y(v)), width: w * .88,
                    height: Math.max(1, Math.abs(y(0) - y(v))), rx: Math.min(2, w / 4), fill: item.color }, 'market-history-bar'));
            });
            [...svg.children].filter(node => !before.has(node)).forEach(node => node.setAttribute("data-history-series", String(si)));
            hoverDots.push(null);
            return;
        }
        const coords = item.values.map((v, i) => v === null ? null : [x(i), y(v)] as const).filter((c): c is readonly [number, number] => c !== null);
        if (!coords.length) { hoverDots.push(null); return; }
        const line = coords.map((c, n) => `${n ? 'L' : 'M'} ${c[0]} ${c[1]}`).join(' ');
        if (options.area ?? series.length === 1) {
            const gradientId = `${targetId}-fill-${si}`;
            const gradient = svgEl('linearGradient', { id: gradientId, x1: 0, x2: 0, y1: 0, y2: 1 });
            gradient.append(svgEl('stop', { offset: '0%', 'stop-color': item.color, 'stop-opacity': .28 }), svgEl('stop', { offset: '100%', 'stop-color': item.color, 'stop-opacity': 0 }));
            const defs = svgEl('defs'); defs.append(gradient); svg.append(defs);
            svg.append(svgEl('path', { d: `${line} L ${coords[coords.length - 1][0]} ${bottom} L ${coords[0][0]} ${bottom} Z`, fill: `url(#${gradientId})` }));
        }
        svg.append(svgEl('path', { d: line, stroke: item.color }, 'market-history-line'));
        const last = coords[coords.length - 1];
        svg.append(svgEl('circle', { cx: last[0], cy: last[1], r: 3.5, fill: item.color }, 'market-history-last'));
        const hover = svgEl('circle', { r: 4.5, fill: item.color }, 'market-history-hover-dot');
        hover.style.display = 'none'; svg.append(hover); hoverDots.push(hover);
        [...svg.children].filter(node => !before.has(node)).forEach(node => node.setAttribute('data-history-series', String(si)));
    });
    const guide = svgEl('line', { y1: top, y2: bottom }, 'market-history-guide'); guide.style.display = 'none'; svg.append(guide);
    target.append(svg);
    bindChartZoom(svg, targetId, dates, redraw, { left: left / width, right: right / width });

    const legend = document.createElement('div'); legend.className = 'market-history-legend';
    series.forEach((item, index) => {
        if (item.values.every(value => value === null)) return;
        const label = document.createElement('button'); label.type = 'button';
        const dot = document.createElement('i'); dot.style.background = item.color;
        label.append(dot, document.createTextNode(item.label));
        const update = () => {
            const hidden = hiddenSeries.has(index);
            label.setAttribute('aria-pressed', String(!hidden));
            svg.querySelectorAll<SVGElement>(`[data-history-series="${index}"]`).forEach(node => { node.style.display = hidden || node === hoverDots[index] ? 'none' : ''; });
        };
        update();
        label.addEventListener('click', () => {
            if (hiddenSeries.has(index)) hiddenSeries.delete(index); else hiddenSeries.add(index);
            update(); describe(activeIndex, false);
        });
        legend.append(label);
    });
    target.append(legend);
    // Readout replaces native <title> tooltips: shows the latest point at rest, the hovered point on move.
    const readout = document.createElement('div'); readout.className = 'market-chart-readout market-chart-readout--compact'; readout.setAttribute('aria-live', 'polite');
    let latestIndex = points.length - 1;
    while (latestIndex > 0 && series.every((item) => item.values[latestIndex] === null)) latestIndex--;
    const describe = (i: number, isLatest: boolean) => {
        readout.replaceChildren();
        const date = document.createElement('strong');
        date.textContent = isLatest ? `${points[i].date} · ${marketI18n('marketHistoryLatestShort', 'latest')}` : points[i].date; readout.append(date);
        series.forEach((item, index) => {
            if (hiddenSeries.has(index)) return;
            const value = item.values[i]; const chip = document.createElement('span'); const dot = document.createElement('i'); dot.style.background = item.color;
            chip.append(dot, document.createTextNode(`${series.length > 1 ? `${item.label} ` : ''}${value === null ? '—' : (item.tooltip?.(points[i], value) || value.toLocaleString(marketLocale()))}`));
            readout.append(chip);
        });
    };
    describe(latestIndex, true);
    target.append(readout);
    let activeIndex = latestIndex;
    svg.setAttribute('tabindex', '0');
    svg.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        activeIndex = event.key === 'Home' ? 0 : event.key === 'End' ? points.length - 1 : Math.max(0, Math.min(points.length - 1, activeIndex + (event.key === 'ArrowLeft' ? -1 : 1)));
        describe(activeIndex, false);
    });

    const showHistoryPoint = (event: PointerEvent) => {
        const rect = svg.getBoundingClientRect(); const viewX = (event.clientX - rect.left) / rect.width * width;
        const raw = bars ? Math.floor((viewX - left) / slot) : Math.round((viewX - left) / Math.max(right - left, 1) * (points.length - 1));
        const i = Math.max(0, Math.min(points.length - 1, raw));
        guide.setAttribute('x1', String(x(i))); guide.setAttribute('x2', String(x(i))); guide.style.display = bars ? 'none' : '';
        band.setAttribute('x', String(left + slot * i)); band.style.display = bars ? '' : 'none';
        series.forEach((item, si) => {
            const dot = hoverDots[si]; if (!dot) return; if (hiddenSeries.has(si)) { dot.style.display = 'none'; return; } const value = item.values[i];
            if (value === null) { dot.style.display = 'none'; return; }
            dot.setAttribute('cx', String(x(i))); dot.setAttribute('cy', String(y(value))); dot.style.display = '';
        });
        describe(i, false);
        activeIndex = i;
    };
    svg.addEventListener('pointermove', showHistoryPoint);
    svg.addEventListener('pointerdown', showHistoryPoint);
    svg.addEventListener('pointerleave', () => {
        guide.style.display = 'none'; band.style.display = 'none';
        hoverDots.forEach((dot) => { if (dot) dot.style.display = 'none'; });
        describe(latestIndex, true);
    });
}

// Each broker's target prices, drawn on the price chart as one line per broker (same axis as the price).
type BrokerTargets = { actions: TargetAction[]; views: TargetView[]; epsEstimates?: EpsSnapshot[] };
const brokerTargetCache = new Map<string, BrokerTargets>();
function brokerTargetIdentity(instrument: DashboardInstrument | null | undefined) {
    if (!instrument) return null;
    const taiwan = isTaiwanInstrument(instrument);
    const code = taiwan ? (marketUnderlyingCode(instrument) || (instrument.productType === 'stock' ? instrument.code : '')) : instrument.code;
    return code ? { code, market: taiwan ? 'TW' : (instrument.market || 'US') } : null;
}
async function ensureBrokerTargets(instrument: DashboardInstrument, redraw: () => void) {
    const identity = brokerTargetIdentity(instrument);
    if (!identity) return;
    const key = `${identity.market}:${identity.code}`;
    if (brokerTargetCache.has(key)) return;
    const none: BrokerTargets = { actions: [], views: [] };
    try {
        const response = await fetch(astroApiPath(`/api/market/dashboard/targets/${encodeURIComponent(identity.code)}?market=${identity.market}`));
        if (!response.ok) { brokerTargetCache.set(key, none); return; }
        const data = await response.json();
        brokerTargetCache.set(key, { actions: data.actions ?? [], views: data.views ?? [], epsEstimates: data.epsEstimates ?? [] });
        if (selectedMarketInstrument === instrument) redraw();
    } catch { brokerTargetCache.set(key, none); /* The chart simply stays without target lines. */ }
}

function drawMarketOHLCVolumeChart(targetId: string, points: MarketHistoryPoint[], sourceKeys: string[], volumeField: string, comparisons?: StatementComparisons, financialsLoading = false) {
    const target = document.getElementById(targetId); if (!target) return;
    const redraw = () => drawMarketOHLCVolumeChart(targetId, points, sourceKeys, volumeField, comparisons, financialsLoading);
    observeMarketChart(target, redraw);
    const market = selectedMarketInstrument?.market || 'TW';
    const identity = brokerTargetIdentity(selectedMarketInstrument);
    const futures = volumeField === 'volume_contracts';
    const crypto = market === 'CRYPTO';
    const coin = selectedMarketInstrument?.code || '';
    renderPriceChart(targetId, points, sourceKeys, volumeField, {
        zh: marketLocale() === 'zh-TW', currency: futures ? marketText('points', '點') : ({ TW: 'TWD', US: 'USD', JP: 'JPY', KR: 'KRW', CRYPTO: 'USDT' }[market] || market),
        comparisons, financialsLoading, futures,
        overlays: !crypto, volumeUnit: crypto ? { en: coin, zh: coin } : undefined,
        targets: futures || crypto || !identity ? undefined : brokerTargetCache.get(`${identity.market}:${identity.code}`)?.actions,
        forwardEps: futures || crypto || !identity ? undefined : brokerTargetCache.get(`${identity.market}:${identity.code}`)?.epsEstimates,
    });
    // The broker table and report views under the chart; drawn once per instrument and language, so a resize does not close an opened broker.
    // The key stays on the element: after a visit to another page the element is new and has to be drawn again.
    const details = document.getElementById('market-targets-detail');
    const known = futures || !identity ? undefined : brokerTargetCache.get(`${identity.market}:${identity.code}`);
    const detailsKey = known && identity ? `${identity.market}:${identity.code}:${marketLocale()}` : '';
    if (details && detailsKey !== (details.dataset.drawn ?? '')) {
        details.dataset.drawn = detailsKey;
        details.replaceChildren();
        if (known) {
            const closes = priceCandles(points, sourceKeys, volumeField).map(candle => ({ date: candle.date, close: candle.close }));
            renderTargetDetails('market-targets-detail', { actions: known.actions, closes, views: known.views,
                currency: ({ TW: 'TWD', US: 'USD', JP: 'JPY', KR: 'KRW' }[market] || market), zh: marketLocale() === 'zh-TW' });
        }
    }
    if (!futures && !crypto && selectedMarketInstrument) void ensureBrokerTargets(selectedMarketInstrument, redraw);
}

let marketHistoryRetryTimer: number | null = null;
async function loadMarketHistory(instrument: DashboardInstrument, selectedTab = 'price', retries = 5) {
    if (marketHistoryRetryTimer !== null) { window.clearTimeout(marketHistoryRetryTimer); marketHistoryRetryTimer = null; }
    if (!['stock', 'futures', 'crypto'].includes(instrument.productType)) return;
    const status = document.getElementById('market-history-status');
    // Overseas holdings never touch Taiwan sources (same digits can be a different company); they read the
    // IBKR/SEC data maya-sawa has persisted, so the panels work while the IB gateway is logged out.
    if (!isTaiwanInstrument(instrument)) {
        await loadOverseasPanel(instrument, selectedTab);
        return;
    }
    if (status) writeWait(status, marketI18n('marketHistoryLoading', 'Loading history…'));
    try {
        // Stock futures use their underlying stock. Index futures use the
        // official TAIFEX history stored under their futures code.
        const spotCode = instrument.productType === 'futures'
            ? (instrument.quote?.underlyingCode || instrument.underlyingCode || '') : instrument.code;
        const usesSpotHistory = instrument.productType === 'stock' || Boolean(spotCode);
        const historyCode = usesSpotHistory ? spotCode : instrument.code;
        const historyProductType = usesSpotHistory ? 'stock' : 'futures';
        if (selectedTab === 'fundamentals') {
            await loadMarketFundamentals(historyCode, historyProductType);
            return;
        }
        const view = selectedTab === 'ownership' && historyProductType === 'stock' ? 'ownership' : 'daily';
        const cacheKey = `${historyCode.toUpperCase()}:${view}:5y`;
        const cached = marketHistoryCache.get(cacheKey);
        let payload = cached && Date.now() - cached.fetchedAt < MARKET_HISTORY_CACHE_TTL_MS
            ? cached.payload : undefined;
        if (!payload) {
            const historyEnd = new Date();
            const historyStart = new Date(historyEnd); historyStart.setUTCFullYear(historyStart.getUTCFullYear() - 5);
            const query = `?start=${historyStart.toISOString().slice(0, 10)}&end=${historyEnd.toISOString().slice(0, 10)}&view=${view}`;
            const response = await fetch(astroApiPath(`/api/market/dashboard/history/${encodeURIComponent(historyCode)}${query}`));
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            payload = await response.json() as MarketHistoryPayload;
            // Never cache an empty result: the backend starts a backfill for it and the next request should see the rows.
            if (payload.points?.length) marketHistoryCache.set(cacheKey, { payload, fetchedAt: Date.now() });
        }
        const historyLabel = instrument.productType === 'futures'
            ? `${historyCode} ${usesSpotHistory ? marketI18n('marketHistorySpotData', 'spot data') : marketI18n('marketHistoryFuturesData', 'TAIFEX futures data')} · ` : '';
        // Today's bar from the stock's own live quote until the official daily row is collected after the close (market/liveBar.ts).
        const points = withLiveBar(payload.points ?? [], instrument.quote, instrument.productType); if (status) status.textContent = points.length
            ? `${historyLabel}${marketI18n('marketHistoryLoadedCount', '{count} daily records · {first} — {last}').replace('{count}', String(points.length)).replace('{first}', points[0].date).replace('{last}', points[points.length - 1].date)}`
            : `${historyLabel}${marketI18n('marketHistoryCollecting', 'Collecting history for this stock; the charts fill in automatically.')}`;
        if (!points.length && retries > 0) {
            marketHistoryRetryTimer = window.setTimeout(() => {
                const tab = document.querySelector<HTMLButtonElement>(`[data-market-tab="${selectedTab}"]`);
                if (selectedMarketInstrument === instrument && tab?.getAttribute('aria-selected') === 'true') void loadMarketHistory(instrument, selectedTab, retries - 1);
            }, 45_000);
        }
        const stockQuotes = ['twse:daily-price', 'tpex:daily-price']; const institutions = ['twse:institutional', 'tpex:institutional'];
        const priceSources = historyProductType === 'futures' ? ['taifex:daily-futures-price'] : stockQuotes;
        const institutionalSources = historyProductType === 'futures' ? ['taifex:futures-institutional'] : institutions;
        const margin = ['twse:margin-balance', 'tpex:margin-balance']; const borrowed = ['twse:borrow-short', 'tpex:borrow-short'];
        if (view === 'ownership') { renderOwnershipHistory(points); return; }
        drawMarketOHLCVolumeChart('market-history-price-chart', points, priceSources,
            historyProductType === 'futures' ? 'volume_contracts' : 'volume_shares');
        if (historyProductType === 'stock' && selectedTab === 'price') {
            const stored = readStoredFundamentals(historyCode);
            const paint = (metrics?: Record<string, any[]>, loading = false) => {
                if (selectedMarketInstrument !== instrument) return;
                drawMarketOHLCVolumeChart('market-history-price-chart', points, priceSources, 'volume_shares', statementComparisons(metrics), loading);
            };
            paint(stored?.payload.metrics, !stored);
            void fetch(astroApiPath(`/api/market/dashboard/fundamentals/${encodeURIComponent(historyCode)}`))
                .then(response => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.json(); })
                .then(fundamentals => { storeFundamentals(historyCode, fundamentals); paint(fundamentals.metrics); })
                .catch(() => paint(stored?.payload.metrics));
        }
        // Standing participant positions (e.g. 外資淨空單) exist for index futures only.
        const openInterest = document.getElementById('market-history-open-interest');
        if (openInterest) openInterest.hidden = historyProductType !== 'futures';
        if (historyProductType === 'futures') {
            const [foreignField, trustField, dealerField] = OPEN_INTEREST_FIELDS;
            drawMarketHistoryChart('market-history-open-interest-chart', points, [
                { label: marketI18n('marketHistoryForeignOpenInterest', 'Foreign net open interest'), color: '#55b8a8', sourceKeys: [OPEN_INTEREST_SOURCE], field: foreignField },
                { label: marketI18n('marketHistoryTrustOpenInterest', 'Trust net open interest'), color: '#7198df', sourceKeys: [OPEN_INTEREST_SOURCE], field: trustField },
                { label: marketI18n('marketHistoryDealerOpenInterest', 'Dealer net open interest'), color: '#dc806f', sourceKeys: [OPEN_INTEREST_SOURCE], field: dealerField },
            ]);
            const summary = document.getElementById('market-history-open-interest-summary');
            if (summary) summary.textContent = foreignPositionSummary(points, marketLocale() === 'zh-TW' ? 'zh' : 'en') ?? '';
            drawMarketHistoryChart('market-history-institutional-chart', points, [
                { label: marketI18n('marketHistoryForeignContractsNet', 'Foreign net (contracts)'), color: '#55b8a8', sourceKeys: institutionalSources, field: 'foreign_net_trade_contracts' },
                { label: marketI18n('marketHistoryTrustContractsNet', 'Trust net (contracts)'), color: '#7198df', sourceKeys: institutionalSources, field: 'trust_net_trade_contracts' },
                { label: marketI18n('marketHistoryDealerContractsNet', 'Dealer net (contracts)'), color: '#dc806f', sourceKeys: institutionalSources, field: 'dealer_net_trade_contracts' },
            ], { bars: true });
            const institutionalDescription = document.getElementById('market-history-institutional-description');
            if (institutionalDescription) institutionalDescription.textContent = marketI18n('marketHistoryTaifexAggregateDescription', 'TAIFEX participant totals for the futures product category; not contract-specific positions.');
            const notAvailable = marketI18n('marketHistorySpotDataUnavailable', 'This panel requires an underlying stock ticker and is unavailable for index futures.');
            for (const id of [
                'market-history-margin-chart', 'market-history-margin-flow-chart',
                'market-history-borrow-chart', 'market-history-borrow-flow-chart',
                'market-history-foreign-holding-chart',
                'market-history-foreign-limit-chart', 'market-history-ownership',
            ]) {
                const target = document.getElementById(id); if (target) target.textContent = notAvailable;
            }
            return;
        }
        drawMarketHistoryChart('market-history-institutional-chart', points, [
            { label: marketI18n('marketHistoryForeign', 'Foreign net'), color: '#55b8a8', sourceKeys: institutionalSources, field: 'foreign_net_shares' },
            { label: marketI18n('marketHistoryTrust', 'Trust net'), color: '#7198df', sourceKeys: institutionalSources, field: 'investment_trust_net_shares' },
        ], { bars: true });
        drawMarketHistoryChart('market-history-margin-chart', points, [
            { label: marketI18n('marketHistoryMarginBalance', 'Margin balance (lots)'), color: '#7198df', sourceKeys: margin, field: 'margin_balance_lots' },
            { label: marketI18n('marketHistoryShortBalance', 'Short balance (lots)'), color: '#dc806f', sourceKeys: margin, field: 'short_balance_lots' },
        ]);
        drawMarketHistoryChart('market-history-margin-flow-chart', points, [
            { label: marketI18n('marketHistoryMarginBuy', 'Margin buy (lots)'), color: '#55b8a8', sourceKeys: margin, field: 'margin_buy_lots' },
            { label: marketI18n('marketHistoryMarginSell', 'Margin sell (lots)'), color: '#dc806f', sourceKeys: margin, field: 'margin_sell_lots', negative: true },
            { label: marketI18n('marketHistoryShortSell', 'Short sell (lots)'), color: '#7198df', sourceKeys: margin, field: 'short_sell_lots', negative: true },
        ], { bars: true });
        drawMarketHistoryChart('market-history-borrow-chart', points, [
            { label: marketI18n('marketHistoryBorrowBalance', 'Borrowed stock sold balance (shares)'), color: '#55b8a8', sourceKeys: borrowed, field: 'borrow_short_balance_shares' },
        ]);
        drawMarketHistoryChart('market-history-borrow-flow-chart', points, [
            { label: marketI18n('marketHistoryBorrowSell', 'Borrowed stock sold (shares)'), color: '#7198df', sourceKeys: borrowed, field: 'borrow_short_sell_shares', negative: true },
            { label: marketI18n('marketHistoryReturned', 'Returned (shares)'), color: '#dc806f', sourceKeys: borrowed, field: 'borrow_short_return_shares' },
        ], { bars: true });
    } catch (error) { console.error('Market instrument history unavailable:', error); if (status) status.textContent = marketI18n('marketHistoryUnavailable', 'Historical data is temporarily unavailable.'); }
}

// Stale-while-revalidate: paint the last payload from localStorage immediately, then always fetch fresh.
const FUNDAMENTALS_STORAGE_PREFIX = 'market-fundamentals:v2:';
const FUNDAMENTALS_HISTORY_RETRY_MS = 45_000;
let fundamentalsRequestSeq = 0;
let fundamentalsRetryTimer: number | null = null;

function readStoredFundamentals(code: string): { payload: any; fetchedAt: number } | null {
    try { const raw = localStorage.getItem(FUNDAMENTALS_STORAGE_PREFIX + code); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
function storeFundamentals(code: string, payload: any) {
    const { metrics, historyPending, source, staleSources, errors } = payload;
    try { localStorage.setItem(FUNDAMENTALS_STORAGE_PREFIX + code, JSON.stringify({ payload: { code, metrics, historyPending, source, staleSources, errors }, fetchedAt: Date.now() })); } catch { /* storage full or blocked */ }
}

const overseasResearchCache = new Map<string, { payload: OverseasResearch & Record<string, any>; fetchedAt: number }>();
async function fetchOverseasResearch(instrument: DashboardInstrument) {
    const key = `${instrument.code}:${instrument.market}`;
    const cached = overseasResearchCache.get(key);
    if (cached && Date.now() - cached.fetchedAt < 60_000) return cached.payload;
    const response = await fetch(astroApiPath(`/api/market/dashboard/overseas/${encodeURIComponent(instrument.code)}?market=${encodeURIComponent(instrument.market || '')}`));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    overseasResearchCache.set(key, { payload, fetchedAt: Date.now() });
    return payload;
}

async function loadOverseasPanel(instrument: DashboardInstrument, selectedTab: string) {
    const fundamentals = selectedTab === 'fundamentals';
    const status = document.getElementById(fundamentals ? 'market-fundamentals-status' : 'market-history-status');
    if (fundamentalsRetryTimer !== null) { window.clearTimeout(fundamentalsRetryTimer); fundamentalsRetryTimer = null; }
    const seq = ++fundamentalsRequestSeq;
    // USDT is a holding but also the quote asset: there is no USDT/USDT market to chart.
    if (instrument.market === 'CRYPTO' && instrument.code === 'USDT') {
        document.getElementById('market-history-price-chart')?.replaceChildren();
        if (status) status.textContent = marketText('USDT is the quote currency (about 1 US dollar), so it has no price chart.', 'USDT 是計價幣（約 1 美元），沒有行情圖。');
        return;
    }
    if (status) writeWait(status, marketI18n('marketHistoryLoading', 'Loading history…'));
    let payload: OverseasResearch & Record<string, any>;
    try { payload = await fetchOverseasResearch(instrument); }
    catch (error) {
        console.error('Overseas research unavailable:', error);
        if (seq === fundamentalsRequestSeq && status) status.textContent = marketText('Stored overseas data is temporarily unavailable.', '本站保存的海外資料暫時無法讀取。');
        return;
    }
    if (seq !== fundamentalsRequestSeq || selectedMarketInstrument !== instrument) return;
    if (fundamentals) {
        const fetched = Date.parse(payload.datasets?.financials?.fetchedAt || '') || Date.now();
        renderMarketFundamentals(overseasFundamentalsPayload(payload), { fetchedAt: fetched, refreshing: false });
        return;
    }
    const points: MarketHistoryPoint[] = overseasHistoryPoints(payload.daily);
    const currency = { US: 'USD', JP: 'JPY', KR: 'KRW' }[instrument.market || ''] || '';
    const peByDate = new Map(overseasPePoints(payload.daily ?? [], payload.datasets?.financials?.payload, currency).map(point => [point.date, point]));
    for (const point of points) {
        const pe = peByDate.get(point.date);
        if (pe !== undefined) point.sources['financials:trailing-pe'] = { pe_ratio: pe.value, estimated: pe.estimated, adjusted: pe.adjusted === true };
    }
    const profile = payload.datasets?.profile?.payload || {};
    // The collector keeps the last good data when IB is logged out; say when the latest attempt failed.
    const brokerDown = payload.coverage?.history_raw?.status && payload.coverage.history_raw.status !== 'ok';
    const crypto = instrument.market === 'CRYPTO';
    if (status) {
        const loaded = points.length
            ? marketI18n('marketHistoryLoadedCount', '{count} daily records · {first} — {last}').replace('{count}', String(points.length)).replace('{first}', points[0].date).replace('{last}', points[points.length - 1].date) : '';
        const parts = crypto
            ? [loaded || marketText('No Binance daily candles stored yet; they fill in automatically.', '尚未保存 Binance 日線；會自動補上。'),
                `Binance ${instrument.code}/USDT · ` + marketText('daily candles open 00:00 UTC · stored in this site', '日線以 UTC 00:00 起算 · 本站資料庫')]
            : [loaded || marketText('No IBKR daily bars stored yet; they fill in after the gateway is logged in.', '尚未保存 IB 日線；IB gateway 登入後會自動補上。'),
                'Interactive Brokers · ' + marketText('stored in this site', '本站資料庫')];
        if (brokerDown) parts.push(crypto ? marketText('Binance unreachable: showing the last stored data', 'Binance 暫時連不上：顯示最後保存的資料')
            : marketText('IB gateway offline: showing the last stored data', 'IB 未登入：顯示最後保存的資料'));
        if (profile.industry) parts.push(`${profile.industry}${profile.category ? ` / ${profile.category}` : ''}`);
        status.textContent = parts.join(' · ');
    }
    const chartId = 'market-history-price-chart';
    drawMarketOHLCVolumeChart(chartId, points, [OVERSEAS_PRICE_SOURCE], 'volume_shares', statementComparisons(overseasFundamentalsPayload(payload).metrics, instrument.market));
}

async function loadMarketFundamentals(code: string, productType: string, retries = 4) {
    const status = document.getElementById('market-fundamentals-status');
    const boxes = ['market-fundamentals-revenue-chart', 'market-fundamentals-statements', 'market-fundamentals-balance', 'market-fundamentals-cash-flow']
        .map((id) => document.getElementById(id));
    const source = document.getElementById('market-fundamentals-source');
    if (fundamentalsRetryTimer !== null) { window.clearTimeout(fundamentalsRetryTimer); fundamentalsRetryTimer = null; }
    const seq = ++fundamentalsRequestSeq;
    if (productType !== 'stock' || !/^\d{4}$/.test(code)) {
        if (status) status.textContent = marketI18n('marketFundamentalsNoCompany', 'Company fundamentals are not available for index futures.');
        boxes.forEach((box) => box?.replaceChildren());
        if (source) source.textContent = '';
        return;
    }
    const stored = readStoredFundamentals(code);
    if (stored) renderMarketFundamentals(stored.payload, { fetchedAt: stored.fetchedAt, refreshing: true });
    else if (status) writeWait(status, marketI18n('marketHistoryLoading', 'Loading history…'));
    try {
        const response = await fetch(astroApiPath(`/api/market/dashboard/fundamentals/${encodeURIComponent(code)}`));
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json();
        if (seq !== fundamentalsRequestSeq) return; // another stock was selected meanwhile
        storeFundamentals(code, payload);
        renderMarketFundamentals(payload, { fetchedAt: Date.now(), refreshing: false });
        // History for a stock nobody opened before is collected in the background; check back shortly.
        if (payload.historyPending && retries > 0) {
            fundamentalsRetryTimer = window.setTimeout(() => {
                const panel = document.querySelector<HTMLElement>('[data-market-panel="fundamentals"]');
                if (seq === fundamentalsRequestSeq && panel && !panel.hidden) void loadMarketFundamentals(code, productType, retries - 1);
            }, FUNDAMENTALS_HISTORY_RETRY_MS);
        }
    } catch (error) {
        console.error('Market fundamentals unavailable:', error);
        if (seq !== fundamentalsRequestSeq) return;
        if (stored) renderMarketFundamentals(stored.payload, { fetchedAt: stored.fetchedAt, refreshing: false, failed: true });
        else if (status) status.textContent = marketI18n('marketHistoryUnavailable', 'Fundamentals are temporarily unavailable.');
    }
}

function renderMarketFundamentals(payload: any, state: { fetchedAt: number; refreshing: boolean; failed?: boolean }) {
    const metrics = payload.metrics ?? {};
    const pending = Boolean(payload.historyPending);
    const status = document.getElementById('market-fundamentals-status');
    if (status) {
        const time = momentText(state.fetchedAt);
        const parts = [`${payload.code} · ${marketI18n('marketFundamentalsUpdatedAt', 'updated')} ${time}`];
        if (state.refreshing) parts.push(marketI18n('marketFundamentalsRefreshing', 'refreshing…'));
        if (state.failed) parts.push(marketI18n('marketFundamentalsRefreshFailed', 'refresh failed; showing cached data'));
        if (pending) parts.push(marketI18n('marketFundamentalsHistoryPending', 'collecting history; this updates automatically'));
        status.textContent = parts.join(' · ');
    }
    const emptyText = pending ? marketI18n('marketFundamentalsHistoryPending', 'collecting history; this updates automatically') : marketI18n('marketFundamentalsNoRecords', 'No stored records are available for this statement.');
    renderRevenueGrowth(document.getElementById('market-fundamentals-revenue-chart'), metrics.monthly ?? [], emptyText);
    renderFundamentalCharts(metrics, emptyText);
    const source = document.getElementById('market-fundamentals-source');
    if (source) source.textContent = `${marketI18n('marketFundamentalsSource', 'Source')}: ${payload.source || '—'}${payload.errors?.length ? ` · ${payload.errors.join(' · ')}` : ''}`;
}

// Financial-statement tables: one decimal for margins and growth keeps dense tables readable (format/numbers.ts).
type RatioKind = 'percent' | 'growth' | 'pp';
const ratioFormat: Record<RatioKind, (value: number) => string> = {
    percent: (value) => formatNumber(value, 'percent', { digits: 1, locale: marketLocale() }),
    growth: (value) => formatSignedPercent(value, 1),
    pp: (value) => formatNumber(value, 'pp', { signed: true, locale: marketLocale() }),
};

// Statement charts grouped by question (fundamentalsCharts.ts); inventory sits right after margins.
const FUNDAMENTAL_CHART_TARGETS: Record<string, string> = {
    growth: 'market-fundamentals-statements', margins: 'market-fundamentals-statements',
    'inventory-days': 'market-fundamentals-inventory', 'inventory-growth': 'market-fundamentals-inventory',
    structure: 'market-fundamentals-balance', cash: 'market-fundamentals-cash-flow',
};
const fundamentalValue = (unit: FundamentalUnit, value: number) => unit === 'days'
    ? `${formatNumber(value, 'decimal', { digits: 0, locale: marketLocale() })} ${marketText('days', '天')}` : ratioFormat[unit](value);

function renderFundamentalCharts(metrics: Record<string, any[]>, emptyText: string) {
    const targets = [...new Set(Object.values(FUNDAMENTAL_CHART_TARGETS))].map((id) => document.getElementById(id));
    targets.forEach((target) => target?.replaceChildren());
    for (const chart of FUNDAMENTAL_CHARTS) {
        const rows = metrics[chart.source] ?? [];
        const lines = fundamentalChartLines(chart, rows);
        const target = document.getElementById(FUNDAMENTAL_CHART_TARGETS[chart.id]);
        if (!target || !lines.length) continue;
        const title = document.createElement('h6'); title.className = 'market-subheading market-chart-title';
        const unitLabel = fundamentalUnitLabel(chart.lines[0].unit);
        title.textContent = `${marketText(chart.title.en, chart.title.zh)} · ${marketText(unitLabel.en, unitLabel.zh)}`;
        const plot = document.createElement('div'); plot.id = `market-fundamentals-chart-${chart.id}`;
        target.append(title, plot);
        const unit = lines[0].unit;
        drawMarketHistoryChart(plot.id, metricPoints(rows, lines.map((item) => item.key)), lines.map((item) => ({
            label: marketText(item.label.en, item.label.zh), color: item.color, sourceKeys: ['metrics'], field: item.key,
            tooltip: (_: MarketHistoryPoint, value: number) => fundamentalValue(item.unit, value),
        })), { height: 210, area: false, format: (value) => unit === 'days' ? `${value}` : `${value}%` });
        if (chart.note) { const note = document.createElement('p'); note.className = 'market-fin-note'; note.textContent = marketText(chart.note.en, chart.note.zh); target.append(note); }
    }
    targets.forEach((target) => { if (target && !target.childElementCount) target.textContent = emptyText; });
}

function metricPoints(rows: any[], keys: string[]): MarketHistoryPoint[] {
    return rows.map((row) => {
        const values: MarketHistoryValues = {};
        for (const key of keys) if (typeof row[key] === 'number') values[key] = row[key];
        return { date: String(row.period), code: '', name: '', sources: { metrics: values } };
    });
}

function renderRevenueGrowth(target: HTMLElement | null, rows: any[], emptyText: string) {
    if (!target) return;
    target.replaceChildren();
    if (!rows.length) { target.textContent = emptyText; return; }
    const latest = rows[rows.length - 1];
    const title = document.createElement('h6'); title.className = 'market-subheading market-chart-title';
    title.textContent = `${marketText(REVENUE_CHART_TITLE.en, REVENUE_CHART_TITLE.zh)} · %`;
    const chartId = `${target.id}-plot`; const chart = document.createElement('div'); chart.id = chartId;
    target.append(title, chart);
    drawMarketHistoryChart(chartId, metricPoints(rows, ['yoyPercent', 'momPercent']), [
        { label: marketI18n('marketFundamentalsYoY', 'YoY'), color: '#55b8a8', sourceKeys: ['metrics'], field: 'yoyPercent', tooltip: (_, v) => ratioFormat.growth(v) },
        { label: marketI18n('marketFundamentalsMoM', 'MoM'), color: '#7198df', sourceKeys: ['metrics'], field: 'momPercent', tooltip: (_, v) => ratioFormat.growth(v) },
    ], { height: 230, area: false, format: (v) => `${v}%` });
}

function formatPp(value: unknown): string {
    return typeof value === 'number' && Number.isFinite(value) ? ratioFormat.pp(value) : '—';
}

function formatSignedPercent(value: unknown, digits = 2): string {
    return formatNumber(typeof value === 'number' || typeof value === 'string' ? value : null, 'percent', { signed: true, digits, locale: marketLocale() });
}

// Taiwan market convention: red rises, green falls (matches the candle colors).
function deltaClass(value: unknown): string {
    const number = Number(value);
    return value === null || value === undefined || !Number.isFinite(number) || number === 0 ? '' : number > 0 ? 'market-delta--up' : 'market-delta--down';
}

// Colours each signed number by what is actually displayed ("+0.0%" after rounding is neutral), so a text
// holding two changes — e.g. "QoQ +1.47 pp · YoY -0.30 pp" — gets one colour per number, not per element.
function appendSignedText(target: HTMLElement, text: string) {
    const pattern = /(^|\s)([+-]\d[\d,]*(?:\.\d+)?)/g;
    let cursor = 0;
    for (const match of text.matchAll(pattern)) {
        const start = (match.index ?? 0) + match[1].length;
        target.append(text.slice(cursor, start));
        const span = document.createElement('span'); span.textContent = match[2];
        const cls = deltaClass(Number(match[2].replace(/,/g, ''))); if (cls) span.className = cls;
        target.append(span); cursor = start + match[2].length;
    }
    target.append(text.slice(cursor));
}

function renderOwnershipHistory(points: MarketHistoryPoint[]) {
    const holdingSources = ['twse:foreign-holding', 'tpex:foreign-holding'];
    // Holding % gets its own zoomed scale; the legal limit is a near-constant 100%, so it is shown as headroom
    // in the tiles instead of as a second line that would flatten the holding series.
    // Shares = % × shares outstanding, so they trace the same curve: one chart, both values in the readout
    // (AGENTS.md: one chart per shape).
    drawMarketHistoryChart('market-history-foreign-holding-chart', points, [
        { label: marketI18n('marketHistoryForeignHoldingPercent', 'Foreign holding (%)'), color: '#55b8a8', sourceKeys: holdingSources, field: 'foreign_holding_percent', tooltip: (point, value) => {
            const shares = historyValue(point, holdingSources, 'foreign_holding_shares');
            return `${value}%${shares === null ? '' : ` · ${compactNumber(shares, 2)} ${marketI18n('marketHistorySharesUnit', 'shares')}`}`;
        } },
    ], { height: 220, format: (v) => `${v}%` });
    const holding = points.map((point) => historyValue(point, holdingSources, 'foreign_holding_percent')).filter((v): v is number => v !== null);
    const limits = points.map((point) => historyValue(point, holdingSources, 'foreign_limit_percent')).filter((v): v is number => v !== null);
    const chart = document.getElementById('market-history-foreign-holding-chart');
    if (chart && holding.length) {
        const latest = holding[holding.length - 1]; const limit = limits[limits.length - 1];
        const change = latest - holding[0];
    }
    renderTdccOwnership(points);
}

function renderTdccOwnership(points: MarketHistoryPoint[]) {
    const target = document.getElementById('market-history-ownership'); if (!target) return; target.replaceChildren();
    const snapshots = points.map((point) => ({ point, tiers: point.sources['tdcc:distribution-history']?.tiers as unknown as any[] | undefined }))
        .filter((entry): entry is { point: MarketHistoryPoint; tiers: any[] } => Array.isArray(entry.tiers) && entry.tiers.length > 0)
        .map((entry) => ({ ...entry, buckets: tdccBuckets(entry.tiers) }));
    if (!snapshots.length) { target.textContent = marketI18n('marketHistoryCollecting', 'Collecting history for this stock; the charts fill in automatically.'); return; }
    const first = snapshots[0]; const latest = snapshots[snapshots.length - 1];
    const label = (bucket: typeof TDCC_BUCKETS[number]) => marketI18n(bucket.key, bucket.fallback);

    // Latest composition as one 100% bar, so it is visible at a glance that no tier is left out.
    const bar = document.createElement('div'); bar.className = 'market-tier-stack'; bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', TDCC_BUCKETS.map((bucket, i) => `${label(bucket)} ${latest.buckets[i].percent}%`).join(', '));
    TDCC_BUCKETS.forEach((bucket, i) => {
        const segment = document.createElement('span'); segment.style.flexGrow = String(Math.max(latest.buckets[i].percent, 0.0001));
        segment.style.background = bucket.color; segment.title = `${label(bucket)} · ${latest.buckets[i].percent}%`; bar.append(segment);
    });
    const legend = document.createElement('div'); legend.className = 'market-history-legend';
    TDCC_BUCKETS.forEach((bucket, i) => { const item = document.createElement('span'); const dot = document.createElement('i'); dot.style.background = bucket.color; item.append(dot, document.createTextNode(`${label(bucket)} ${latest.buckets[i].percent.toFixed(2)}%`)); legend.append(item); });
    target.append(bar, legend);

    const grid = document.createElement('div'); grid.className = 'market-tier-grid'; target.append(grid);
    TDCC_BUCKETS.forEach((bucket, index) => {
        const now = latest.buckets[index]; const then = first.buckets[index];
        const card = document.createElement('article'); card.className = 'market-tier-card'; card.style.setProperty('--tier-color', bucket.color);
        const header = document.createElement('header');
        const name = document.createElement('span'); name.className = 'market-tier-name'; name.textContent = label(bucket);
        const value = document.createElement('strong'); value.textContent = formatNumber(now.percent, 'percent');
        const change = document.createElement('small');
        if (snapshots.length > 1) appendSignedText(change, `${formatPp(now.percent - then.percent)} · ${marketI18n('marketHistorySinceFirstWeek', 'since')} ${dayText(first.point.date)}`);
        const holders = document.createElement('small'); holders.className = 'market-tier-holders';
        const holderChange = now.holders - then.holders;
        appendSignedText(holders, `${now.holders.toLocaleString(marketLocale())} ${marketI18n('marketHistoryHolders', 'holders')}${snapshots.length > 1 ? ` (${holderChange > 0 ? '+' : ''}${holderChange.toLocaleString(marketLocale())})` : ''}`);
        header.append(name, value, change, holders);
        card.append(header); grid.append(card);
    });
    // One chart for all four buckets (AGENTS.md: one chart per shape). Levels differ by ~80 pp, so the lines plot
    // each bucket's change since the first week on a shared axis; the readout keeps the level, shares and holders.
    const chartNote = document.createElement('p'); chartNote.className = 'market-updated';
    chartNote.textContent = marketText(`Change in each group's share since ${first.point.date} (pp)`, `各組持股比例較 ${first.point.date} 的變化（pp）`);
    const chart = document.createElement('div'); chart.id = 'market-history-tdcc-chart'; target.append(chartNote, chart);
    const changes = tdccChangeSeries(snapshots.map((snapshot) => snapshot.buckets));
    const chartPoints: MarketHistoryPoint[] = snapshots.map(({ point }, row) => ({ ...point, sources: { 'tdcc:bucket':
        Object.fromEntries(changes[row].map((change, index) => [`change${index}`, change])) } }));
    drawMarketHistoryChart(chart.id, chartPoints, TDCC_BUCKETS.map((bucket, index) => ({
        label: label(bucket), color: bucket.color, sourceKeys: ['tdcc:bucket'], field: `change${index}`,
        tooltip: (point: MarketHistoryPoint, change: number) => {
            const row = snapshots.find((snapshot) => snapshot.point.date === point.date)?.buckets[index];
            return row ? `${formatNumber(row.percent, 'percent')} (${formatPp(change)}) · ${compactNumber(row.shares, 2)} ${marketI18n('marketHistorySharesUnit', 'shares')} · ${formatNumber(row.holders, 'count', { locale: marketLocale() })} ${marketI18n('marketHistoryHolders', 'holders')}` : '—';
        },
    })), { height: 240, area: false, format: (v) => `${v} pp` });
    const latestNote = document.createElement('p'); latestNote.className = 'market-updated market-history-tdcc-latest';
    latestNote.textContent = `${marketI18n('marketHistoryLatestSnapshot', 'Latest snapshot')}: ${snapshots[snapshots.length - 1].point.date}`;
    target.append(latestNote);
}

function selectMarketDetailTab(tabName: string) {
    document.querySelectorAll<HTMLButtonElement>('[data-market-tab]').forEach((tab) => tab.setAttribute('aria-selected', String(tab.dataset.marketTab === tabName)));
    document.querySelectorAll<HTMLElement>('[data-market-panel]').forEach((panel) => { panel.hidden = panel.dataset.marketPanel !== tabName; });
    if (selectedMarketInstrument) {
        // North star (docs/NORTH_STAR.md): opening research or an AI analysis counts as reading research.
        if (tabName === 'ai-analysis') { trackReaderEvent('analysis_open', analysisRecordCode(selectedMarketInstrument)); void loadMarketAiAnalysis(selectedMarketInstrument); }
        else if (tabName === 'research') { trackReaderEvent('research_open', analysisRecordCode(selectedMarketInstrument)); void loadMarketResearch(selectedMarketInstrument); }
        else void loadMarketHistory(selectedMarketInstrument, tabName);
    }
}

// Mermaid from the same pinned CDN build as the About page; strict security keeps labels as text and drops links.
let mermaidScript: Promise<any> | null = null;
function loadMermaidLibrary() {
    mermaidScript ??= new Promise((resolve, reject) => {
        if ((window as any).mermaid) return resolve((window as any).mermaid);
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/mermaid@10.6.1/dist/mermaid.min.js';
        script.onload = () => resolve((window as any).mermaid);
        script.onerror = () => { mermaidScript = null; reject(new Error('Mermaid unavailable')); };
        document.head.append(script);
    });
    return mermaidScript;
}

async function renderResearchDiagrams(nodes: HTMLElement[]) {
    const waits = nodes.map((node) => { const line = waitLine(marketText('Drawing the diagram…', '繪製研究圖中…'), true); node.before(line); return line; });
    try {
        const mermaid = await loadMermaidLibrary();
        mermaid.initialize({ ...getMermaidConfig(document.documentElement.classList.contains('theme-dark')), startOnLoad: false, securityLevel: 'strict' });
        await mermaid.run({ nodes });
        nodes.forEach((node) => {
            const section = node.closest<HTMLElement>('.market-research-diagram');
            if (section) addResearchDiagramZoom(section, marketLocale() === 'zh-TW' ? 'zh' : 'en');
        });
    } catch (error) {
        console.error('Research diagram rendering failed:', error);
        nodes.forEach((node) => node.classList.add('market-research-diagram--source'));
    } finally { waits.forEach((line) => line.remove()); }
}

// Same-group stocks (族群) above the research map: each group's members with their role; the selected one marked.
// How big each market the stock sells into is, so a rally driven by that market can be sized against it.
function renderMarketSizes(target: HTMLElement, sizes: MarketSize[]) {
    const locale = marketLocale() === 'zh-TW' ? 'zh' : 'en';
    const views = sizes.map((size) => marketSizeView(size, locale)).filter((view) => view !== null);
    const section = document.createElement('section'); section.className = 'market-research-group market-size-group';
    const title = document.createElement('h5'); title.textContent = marketText('Market size', '所屬市場規模');
    section.append(title);
    if (!views.length) {
        const empty = document.createElement('p'); empty.className = 'market-size-empty';
        empty.textContent = marketText('No sourced market size recorded for this stock yet; the daily analysis fills it in.', '尚未記錄這檔的市場規模；每日 AI 分析會補上並附出處。');
        section.append(empty); target.append(section); return;
    }
    for (const view of views) {
        const card = document.createElement('div'); card.className = 'market-size-card';
        const name = document.createElement('strong'); name.textContent = view.title;
        const size = document.createElement('span'); size.className = 'market-size-value'; size.textContent = view.size;
        card.append(name, size);
        for (const line of [view.forecast, view.growth, view.revision]) {
            if (!line) continue;
            const row = document.createElement('span'); row.className = 'market-size-detail'; row.textContent = line; card.append(row);
        }
        const note = view.note ? document.createElement('span') : null;
        if (note && view.note) { note.className = 'market-size-detail'; note.textContent = view.note; card.append(note); }
        const source = document.createElement(view.source.url ? 'a' : 'span'); source.className = 'market-size-source'; source.textContent = view.source.label;
        if (source instanceof HTMLAnchorElement && view.source.url) { source.href = view.source.url; source.target = '_blank'; source.rel = 'noopener noreferrer'; }
        card.append(source);
        if (view.stale) {
            const stale = document.createElement('span'); stale.className = 'market-size-stale';
            stale.textContent = marketText('Estimate is over a year old', '估計已超過一年，僅供參考'); card.append(stale);
        }
        section.append(card);
    }
    target.append(section);
}

function loadPeerSection() {
    const section = document.getElementById('peer-comparison');
    if (section) void initPeerSection(section, astroApiPath('/api/market/dashboard/peers'), marketLocale() === 'zh-TW');
}

function renderIndustryPeers(target: HTMLElement, groups: IndustryGroup[], code: string) {
    for (const group of industryPeers(groups, code)) {
        const section = document.createElement('section'); section.className = 'market-research-group';
        const title = document.createElement('h5'); title.textContent = `${marketText('Peers', '同業比較')}：${marketText(group.name.en, group.name.zh)}`;
        const table = document.createElement('div');
        void showPeerComparison(table, astroApiPath('/api/market/dashboard/peers'), group.id, marketLocale() === 'zh-TW', code);
        section.append(title, table); target.append(section);
        const tagIds = researchTagIdsForIndustryGroup({ id: group.id, name: group.name });
        if (tagIds.length) {
            const tags = document.createElement('div'); tags.className = 'market-research-tag-list';
            for (const tagId of tagIds) {
                const tag = document.createElement('button'); tag.type = 'button'; tag.className = 'market-research-tag';
                tag.textContent = `${marketText('Related reports', '相關報告')} · ${researchTagLabel(tagId, marketLocale() === 'zh-TW' ? 'zh' : 'en')}`;
                tag.addEventListener('click', () => {
                    openFold(document.getElementById('market-reports'));
                    document.getElementById('market-reports')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    // the reports load lazily: load them first so the filter button exists
                    void (reportsLoader && !reportsLoader.isLoaded() ? (reportsLoader.run(), loadMarketReports()) : Promise.resolve()).then(() => {
                        document.querySelector<HTMLButtonElement>(`#market-report-filters [data-tag-id="${tagId}"]`)?.click();
                    });
                });
                tags.append(tag);
            }
            section.append(tags);
        }
    }
}

let marketResearchSequence = 0;
async function loadMarketResearch(instrument: DashboardInstrument) {
    const status = document.getElementById('market-research-status');
    const target = document.getElementById('market-research-content');
    if (!status || !target) return;
    const code = researchRecordCode({ ...instrument, underlyingCode: marketUnderlyingCode(instrument) || null });
    const sequence = ++marketResearchSequence;
    // Industry diagrams only on members of the group that owns them (e.g. the DC power rack on Lite-On).
    const industry = document.getElementById('market-research-industry');
    if (industry) industry.hidden = true;
    const groupsRequest = fetch(astroApiPath(`/api/market/dashboard/industries?code=${encodeURIComponent(code)}`), { cache: 'no-store' })
        .then((response) => response.ok ? response.json() : { groups: [] }).then((body) => (body.groups ?? []) as IndustryGroup[])
        .catch(() => [] as IndustryGroup[]);
    const sizesRequest = fetch(astroApiPath(`/api/market/dashboard/market-sizes?code=${encodeURIComponent(code)}`), { cache: 'no-store' })
        .then((response) => response.ok ? response.json() : { markets: [] }).then((body) => (body.markets ?? []) as MarketSize[])
        .catch(() => [] as MarketSize[]);
    writeWait(status, marketText('Loading research…', '正在載入研究…'), true);
    target.replaceChildren();
    let payload: { analysis: MarketAiComment | null; history: MarketAiComment[] };
    try {
        const response = await fetch(astroApiPath(`/api/market/dashboard/analysis/${encodeURIComponent(code)}?productType=research`), { cache: 'no-store' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        payload = await response.json();
    } catch (error) {
        console.error('Research unavailable:', error);
        if (sequence === marketResearchSequence) status.textContent = marketText('Research is temporarily unavailable.', '研究資料暫時無法讀取。');
        return;
    }
    if (sequence !== marketResearchSequence) return;
    const groups = await groupsRequest;
    const sizes = await sizesRequest;
    if (sequence !== marketResearchSequence) return;
    const saved = payload.analysis;
    const record = saved ? parseResearchRecord(saved.content) : null;
    if (record?.kind !== 'etf') renderMarketSizes(target, sizes);
    if (!saved || !record) {
        renderIndustryPeers(target, groups, code);
        status.textContent = marketText(`No research map saved for ${code} yet.`, `${code} 尚未保存研究（productType=research）。`);
        return;
    }
    status.textContent = `${code} · ${marketText('revision', '版本')} ${saved.revision} · ${byline(saved.researcher, saved.model, marketLocale() === 'zh-TW')} · ${momentText(saved.updatedAt)} · ${marketText('as of', '資料截點')} ${record.asOf}`;
    if (record.kind !== 'etf') {
        if (industry) industry.hidden = !industryDiagrams(groups).includes('power-rack');
        renderIndustryPeers(target, groups, code);
    }
    const diagrams = renderResearchContent(target, record, marketLocale() === 'zh-TW' ? 'zh' : 'en');
    target.append(feedbackEnd('research', `${code}.${saved.revision}`));
    if (diagrams.length) await renderResearchDiagrams(diagrams);
}

interface MarketAiComment { code: string; productType: string; model: string; content: string; revision: number; updatedAt: string; researcher?: Researcher }
const marketAiDrafts = new Map<string, { model: string; content: string; revision: number }>();
let marketAiLoadSequence = 0;

async function loadLiveResearchContext(instrument: DashboardInstrument, sequence: number) {
    const target = document.getElementById('market-ai-live-context');
    if (!target) return;
    writeWait(target, marketText('Checking current data…', '正在檢查本次資料…'));
    const paths = ['/api/market/dashboard/brief', '/api/market/dashboard/macro', '/api/market/dashboard/events'];
    if (!isTaiwanInstrument(instrument)) paths.push(`/api/market/dashboard/overseas/${encodeURIComponent(instrument.code)}?market=${encodeURIComponent(instrument.market || '')}`);
    const researchCode = researchRecordCode({ ...instrument, underlyingCode: marketUnderlyingCode(instrument) || null });
    const researchIndex = paths.push(`/api/market/dashboard/analysis/${encodeURIComponent(researchCode)}?productType=research`) - 1;
    const groupsIndex = paths.push(`/api/market/dashboard/industries?code=${encodeURIComponent(researchCode)}`) - 1;
    const results = await Promise.allSettled(paths.map(async (path) => {
        const response = await fetch(astroApiPath(path), { cache: 'no-store', headers: signInHeaders() });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
    }));
    if (sequence !== marketAiLoadSequence) return;
    const values = results.map((result) => result.status === 'fulfilled' ? result.value : null);
    const saved = values[researchIndex]?.analysis;
    const researchRecord = saved?.content ? parseResearchRecord(saved.content) : null;
    const tagIds = new Set<ResearchTagId>();
    if (researchRecord) for (const tagId of researchTagIdsForText(`${researchRecord.name} ${researchRecord.summary}`)) tagIds.add(tagId);
    for (const group of values[groupsIndex]?.groups ?? []) {
        for (const tagId of researchTagIdsForIndustryGroup(group)) tagIds.add(tagId);
    }
    const segments = segmentsForResearchTags([...tagIds]);
    const claimPaths = [
        `/api/market/reports/claims?code=${encodeURIComponent(researchCode)}`,
        ...segments.map((segment) => `/api/market/reports/claims?segment=${encodeURIComponent(segment)}`),
    ];
    const claimResults = await Promise.all(claimPaths.map(async (path) => {
        const response = await fetch(astroApiPath(path), { cache: 'no-store' }).catch(() => null);
        return response?.ok ? (await response.json() as { claims?: Array<Record<string, any>> }).claims ?? [] : [];
    }));
    if (sequence !== marketAiLoadSequence) return;
    const relatedClaims = new Map<string, Record<string, any>>();
    for (const claim of claimResults.flat()) {
        if (reportClaimRelevantToResearchTags(claim as any, researchCode, [...tagIds])) {
            relatedClaims.set(`${claim.report_id}:${claim.page}:${claim.claim}`, claim);
        }
    }
    const context = buildResearchContext(instrument, values[0], values[1], values[2], new Date().toISOString(),
        !isTaiwanInstrument(instrument) ? values[3] : null,
        { tagIds: [...tagIds], relatedClaims: [...relatedClaims.values()] as any });
    target.textContent = JSON.stringify({ ...context,
        unavailableEndpoints: paths.filter((_, i) => results[i].status === 'rejected') }, null, 2);
}
async function loadRowAnalysisBadge(target: HTMLElement, instrument: DashboardInstrument) {
    const code = marketUnderlyingCode(instrument) || analysisRecordCode(instrument);
    const kind = marketUnderlyingCode(instrument) ? 'stock' : instrument.productType;
    try {
        const response = await fetch(astroApiPath(`/api/market/dashboard/analysis/${encodeURIComponent(code)}?productType=${kind}`), { cache: 'no-store' });
        if (!response.ok) throw new Error('Analysis unavailable');
        const payload = await response.json();
        const badge = payload.analysis ? buildAnalysisRatingBadge(payload.analysis.content) : null;
        if (badge) target.replaceChildren(badge);
        else target.textContent = payload.analysis ? marketText('No rating', '未標結論') : marketText('Analysis missing', '待分析');
    } catch { target.textContent = marketText('Analysis unavailable', '分析暫不可讀'); }
}

// Colored 買／中立／賣 badge from an analysis' conclusion line (Taiwan convention: red buy, green sell).
function buildAnalysisRatingBadge(content: string): HTMLElement | null {
    const rating = analysisRating(content);
    if (!rating) return null;
    const badge = document.createElement('span');
    badge.className = `market-ai-rating market-ai-rating--${rating}`;
    badge.textContent = rating === 'buy' ? marketText('Buy', '買') : rating === 'sell' ? marketText('Sell', '賣') : marketText('Neutral', '中立');
    return badge;
}

function renderMarketAiTable(targetId: string, rows: MarketAiComment[]) {
    const target = document.getElementById(targetId); if (!target) return;
    target.replaceChildren();
    if (!rows.length) { target.textContent = marketI18n('marketAiEmpty', 'No saved analysis yet.'); return; }
    const wrap = document.createElement('div'); wrap.className = 'market-fin-table-wrap';
    const table = document.createElement('table'); table.className = 'market-fin-table market-ai-table';
    const head = table.createTHead().insertRow();
    for (const label of [marketI18n('marketAiRevision', 'Revision'), marketI18n('marketAiTime', 'Updated'), marketI18n('marketAiModel', 'AI / model'), marketText('Conclusion', '結論'), marketI18n('marketAiComment', 'Commentary')]) {
        const th = document.createElement('th'); th.scope = 'col'; th.textContent = label; head.append(th);
    }
    const body = table.createTBody();
    for (const row of rows) {
        const tr = body.insertRow();
        for (const value of [String(row.revision), momentText(row.updatedAt), byline(row.researcher, row.model, marketLocale() === 'zh-TW')]) {
            const td = tr.insertCell(); td.textContent = value;
        }
        const rating = tr.insertCell(); const badge = buildAnalysisRatingBadge(row.content);
        if (badge) rating.append(badge); else rating.textContent = '—';
        const content = tr.insertCell(); content.textContent = row.content;
    }
    wrap.append(table); target.append(wrap);
}

async function loadMarketAiAnalysis(instrument: DashboardInstrument) {
    const form = document.getElementById('market-ai-form') as HTMLFormElement | null;
    const fields = document.getElementById('market-ai-fields') as HTMLFieldSetElement | null;
    const status = document.getElementById('market-ai-status');
    if (!form || !fields || !status) return;
    const code = marketUnderlyingCode(instrument) || analysisRecordCode(instrument);
    const kind = marketUnderlyingCode(instrument) ? 'stock' : instrument.productType;
    const key = `${kind}:${code}`; const sequence = ++marketAiLoadSequence;
    void loadLiveResearchContext(instrument, sequence);
    const endpoint = astroApiPath(`/api/market/dashboard/analysis/${encodeURIComponent(code)}?productType=${kind}`);
    form.dataset.key = key; form.dataset.endpoint = endpoint; form.dataset.loaded = 'false'; fields.disabled = true;
    const model = document.getElementById('market-ai-model') as HTMLInputElement;
    const content = document.getElementById('market-ai-content') as HTMLTextAreaElement;
    const revision = document.getElementById('market-ai-revision') as HTMLInputElement;
    const save = document.getElementById('market-ai-save') as HTMLButtonElement;
    const draft = marketAiDrafts.get(key);
    model.value = draft?.model ?? ''; content.value = draft?.content ?? ''; revision.value = String(draft?.revision ?? 0);
    document.getElementById('market-ai-target')!.textContent = `${code} · ${kind}`;
    document.getElementById('market-ai-endpoint')!.textContent = new URL(endpoint, location.origin).href;
    document.getElementById('market-ai-current')!.replaceChildren();
    document.getElementById('market-ai-history')!.replaceChildren();
    writeWait(status, marketI18n('marketAiLoading', 'Loading saved analysis…'));
    try {
        const response = await fetch(endpoint, { cache: 'no-store' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json() as { analysis: MarketAiComment | null; history: MarketAiComment[] };
        if (sequence !== marketAiLoadSequence || form.dataset.key !== key) return;
        renderMarketAiTable('market-ai-current', payload.analysis ? [payload.analysis] : []);
        if (payload.analysis) document.getElementById('market-ai-current')?.append(feedbackEnd('stock', `${code}.${payload.analysis.revision}`));
        void loadReportViewpoints(code, payload.analysis?.content || '');
        renderMarketAiTable('market-ai-history', payload.history.filter((row) => row.revision !== payload.analysis?.revision));
        const targetLabel = document.getElementById('market-ai-target')!;
        targetLabel.textContent = `${code} · ${kind}`;
        const headerBadge = payload.analysis ? buildAnalysisRatingBadge(payload.analysis.content) : null;
        if (headerBadge) targetLabel.append(' ', headerBadge);
        model.value = draft?.model ?? payload.analysis?.model ?? '';
        content.value = draft?.content ?? payload.analysis?.content ?? '';
        revision.value = String(draft?.revision ?? payload.analysis?.revision ?? 0);
        form.dataset.loaded = 'true'; save.disabled = false;
        document.getElementById('market-ai-api-example')!.textContent = JSON.stringify({ model: 'Your AI/model name', content: 'Your updated analysis', expectedRevision: payload.analysis?.revision ?? 0 }, null, 2);
        status.textContent = payload.analysis
            ? marketI18n('marketAiSavedStatus', 'Saved · revision {revision}').replace('{revision}', String(payload.analysis.revision))
            : marketI18n('marketAiEmpty', 'No saved analysis yet.');
    } catch {
        if (sequence !== marketAiLoadSequence || form.dataset.key !== key) return;
        save.disabled = true; status.textContent = marketI18n('marketAiLoadError', 'Analysis could not be loaded. Reload before editing.');
    } finally { if (sequence === marketAiLoadSequence) fields.disabled = false; }
}

async function loadReportViewpoints(code: string, analysis: string) {
    const section = document.getElementById('market-ai-report-viewpoints');
    const list = document.getElementById('market-ai-report-viewpoints-list');
    if (!section || !list) return;
    list.replaceChildren(); section.hidden = true;
    type Claim = { report_id: string; title: string; publisher: string; published_at: string | null; received_at?: string; page: number; segment: string; codes: string[]; direction: 'tailwind' | 'neutral' | 'headwind'; claim: string };
    const claimEndpoint = astroApiPath(`/api/market/reports/claims?code=${encodeURIComponent(code)}`);
    const [response, researchResponse] = await Promise.all([
        fetch(claimEndpoint, { cache: 'no-store' }).catch(() => null),
        fetch(astroApiPath(`/api/market/dashboard/analysis/${encodeURIComponent(code)}?productType=research`), { cache: 'no-store' }).catch(() => null),
    ]);
    if (!response?.ok) return;
    const directPayload = await response.json() as { claims: Claim[] };
    let industryClaims: Claim[] = [];
    let researchTagIds: string[] = [];
    if (researchResponse?.ok) {
        const saved = await researchResponse.json() as { analysis?: { content?: string } | null };
        const research = saved.analysis?.content ? parseResearchRecord(saved.analysis.content) : null;
        researchTagIds = research ? researchTagIdsForText(`${research.name} ${research.summary}`) : [];
        const segments = segmentsForResearchTags(researchTagIds);
        const responses = await Promise.all(segments.map((segment) => fetch(
            astroApiPath(`/api/market/reports/claims?segment=${encodeURIComponent(segment)}`), { cache: 'no-store' },
        ).catch(() => null)));
        for (const byIndustry of responses) {
            if (byIndustry?.ok) industryClaims.push(...(((await byIndustry.json()) as { claims: Claim[] }).claims ?? []));
        }
    }
    const claims = new Map<string, Claim>();
    for (const claim of [...(directPayload.claims ?? []), ...industryClaims.filter((item) => reportClaimRelevantToResearchTags(item, code, researchTagIds))]) {
        claims.set(`${claim.report_id}:${claim.page}:${claim.claim}`, claim);
    }
    const lean = analysisRating(analysis);
    for (const claim of claims.values()) {
        const item = document.createElement('p');
        item.className = `market-report-claim${reportClaimTone(claim.direction, lean) === 'opposed' ? ' market-report-claim--opposed' : ''}`;
        const citation = `${claim.publisher} ${claimDateLabel(claim)}〈${claim.title}〉p.${claim.page}`.trim();
        item.textContent = `${reportClaimTone(claim.direction, lean) === 'opposed' ? marketText('Opposite direction | ', '方向相反｜') : ''}${claim.claim}（${citation}）`;
        list.append(item);
    }
    section.hidden = claims.size === 0;
}

// Shared macro commentary: one record that every instrument analysis cites instead of restating macro data.
const MACRO_COMMENTARY_ENDPOINT = () => astroApiPath('/api/market/dashboard/analysis/US?productType=macro');
let macroCommentaryDraft: { model: string; content: string; revision: number } | null = null;

async function loadMacroCommentary() {
    const body = document.getElementById('macro-commentary-body');
    const meta = document.getElementById('macro-commentary-meta');
    const fields = document.getElementById('macro-ai-fields') as HTMLFieldSetElement | null;
    const status = document.getElementById('macro-ai-status');
    const form = document.getElementById('macro-ai-form') as HTMLFormElement | null;
    if (!body || !meta || !fields || !status || !form) return;
    const endpoint = MACRO_COMMENTARY_ENDPOINT();
    document.getElementById('macro-ai-endpoint')!.textContent = new URL(endpoint, location.origin).href;
    form.dataset.loaded = 'false'; fields.disabled = true;
    try {
        const response = await fetch(endpoint, { cache: 'no-store' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json() as { analysis: MarketAiComment | null; history: MarketAiComment[] };
        const current = payload.analysis;
        body.replaceChildren();
        const text = document.createElement('p'); text.className = 'macro-commentary-text';
        text.textContent = current?.content || marketText('No shared macro commentary yet.', '尚未建立總經評論。');
        body.append(text);
        if (current) body.append(feedbackEnd('macro', `US.${current.revision}`));
        meta.textContent = current
            ? `${marketText('Revision', '版本')} ${current.revision} · ${byline(current.researcher, current.model, marketLocale() === 'zh-TW')} · ${momentText(current.updatedAt)}`
            : '';
        renderMarketAiTable('macro-ai-history', payload.history.filter((row) => row.revision !== current?.revision));
        (document.getElementById('macro-ai-model') as HTMLInputElement).value = macroCommentaryDraft?.model ?? current?.model ?? '';
        (document.getElementById('macro-ai-content') as HTMLTextAreaElement).value = macroCommentaryDraft?.content ?? current?.content ?? '';
        (document.getElementById('macro-ai-revision') as HTMLInputElement).value = String(macroCommentaryDraft?.revision ?? current?.revision ?? 0);
        form.dataset.loaded = 'true';
        status.textContent = current
            ? marketI18n('marketAiSavedStatus', 'Saved · revision {revision}').replace('{revision}', String(current.revision))
            : marketI18n('marketAiEmpty', 'No saved analysis yet.');
    } catch {
        body.replaceChildren();
        const error = document.createElement('p'); error.className = 'market-updated';
        error.textContent = marketText('Macro commentary could not be loaded.', '總經評論載入失敗。');
        body.append(error);
        status.textContent = marketI18n('marketAiLoadError', 'Analysis could not be loaded. Reload before editing.');
    } finally { fields.disabled = false; }
}

function initMacroCommentary() {
    const form = document.getElementById('macro-ai-form') as HTMLFormElement | null;
    if (!form || form.dataset.bound) return;
    form.dataset.bound = 'true';
    const status = () => document.getElementById('macro-ai-status')!;
    const draft = () => ({ model: (document.getElementById('macro-ai-model') as HTMLInputElement).value,
        content: (document.getElementById('macro-ai-content') as HTMLTextAreaElement).value,
        revision: Number((document.getElementById('macro-ai-revision') as HTMLInputElement).value) });
    document.getElementById('macro-ai-copy-prompt')?.addEventListener('click', async () => {
        const prompt = document.getElementById('macro-ai-prompt-text')?.textContent?.trim();
        if (!prompt) return;
        try {
            await navigator.clipboard.writeText(prompt);
            status().textContent = marketI18n('marketAiPromptCopied', '研究提示已複製。');
        } catch {
            status().textContent = marketI18n('marketAiPromptCopyFailed', '無法存取剪貼簿，請選取提示文字後複製。');
        }
    });
    form.addEventListener('input', () => { if (form.dataset.loaded === 'true') macroCommentaryDraft = draft(); });
    document.getElementById('macro-ai-reload')?.addEventListener('click', () => { macroCommentaryDraft = null; void loadMacroCommentary(); });
    form.addEventListener('submit', async (event) => {
        event.preventDefault(); if (form.dataset.loaded !== 'true') return;
        const value = draft(); macroCommentaryDraft = value;
        if (!hasMarketAuth()) { status().textContent = marketI18n('marketAiSignIn', 'Sign in before saving.'); return; }
        const fields = document.getElementById('macro-ai-fields') as HTMLFieldSetElement;
        fields.disabled = true; writeWait(status(), marketI18n('marketAiSaving', 'Saving analysis…'));
        try {
            const response = await fetch(MACRO_COMMENTARY_ENDPOINT(), { method: 'PUT', headers: { ...marketAuthHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify({ model: value.model, content: value.content, expectedRevision: value.revision }) });
            if (!response.ok) {
                throw new Error(response.status === 409 ? 'marketAiConflict' : response.status === 401 || response.status === 403 ? 'marketAiSignIn' : 'marketAiSaveError');
            }
            const payload = await response.json() as { analysis: MarketAiComment; saved: boolean };
            if (!payload.saved || !payload.analysis?.revision) throw new Error('marketAiSaveError');
            macroCommentaryDraft = null;
            await loadMacroCommentary();
        } catch (error) {
            status().textContent = marketI18n(error instanceof Error ? error.message : 'marketAiSaveError', marketI18n('marketAiSaveError', 'Save failed; your draft is preserved.'));
        } finally { fields.disabled = false; }
    });
}

function initMarketAiAnalysis() {
    const form = document.getElementById('market-ai-form') as HTMLFormElement | null;
    if (!form || form.dataset.bound) return;
    form.dataset.bound = 'true';
    document.getElementById('market-ai-copy-prompt')?.addEventListener('click', async () => {
        const prompt = [document.getElementById('market-ai-research-prompt-text')?.textContent?.trim(),
            document.getElementById('market-ai-live-context')?.textContent?.trim()].filter(Boolean).join('\n\n');
        const status = document.getElementById('market-ai-status');
        if (!prompt || !status) return;
        try {
            await navigator.clipboard.writeText(prompt);
            status.textContent = marketI18n('marketAiPromptCopied', '研究提示已複製。');
        } catch {
            status.textContent = marketI18n('marketAiPromptCopyFailed', '無法存取剪貼簿，請選取提示文字後複製。');
        }
    });
    const draft = () => ({ model: (document.getElementById('market-ai-model') as HTMLInputElement).value,
        content: (document.getElementById('market-ai-content') as HTMLTextAreaElement).value,
        revision: Number((document.getElementById('market-ai-revision') as HTMLInputElement).value) });
    form.addEventListener('input', () => { if (form.dataset.key && form.dataset.loaded === 'true') marketAiDrafts.set(form.dataset.key, draft()); });
    document.getElementById('market-ai-reload')?.addEventListener('click', () => {
        if (form.dataset.key) marketAiDrafts.delete(form.dataset.key);
        if (selectedMarketInstrument) void loadMarketAiAnalysis(selectedMarketInstrument);
    });
    form.addEventListener('submit', async (event) => {
        event.preventDefault(); if (form.dataset.loaded !== 'true' || !form.dataset.key) return;
        const key = form.dataset.key; const endpoint = form.dataset.endpoint!; const value = draft();
        const status = document.getElementById('market-ai-status')!;
        const fields = document.getElementById('market-ai-fields') as HTMLFieldSetElement;
        marketAiDrafts.set(key, value);
        if (!hasMarketAuth()) { status.textContent = marketI18n('marketAiSignIn', 'Sign in before saving.'); return; }
        fields.disabled = true; writeWait(status, marketI18n('marketAiSaving', 'Saving analysis…'));
        try {
            const response = await fetch(endpoint, { method: 'PUT', headers: { ...marketAuthHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify({ model: value.model, content: value.content, expectedRevision: value.revision }) });
            if (!response.ok) {
                const message = response.status === 409 ? 'marketAiConflict' : response.status === 401 || response.status === 403 ? 'marketAiSignIn' : 'marketAiSaveError';
                throw new Error(message);
            }
            const payload = await response.json() as { analysis: MarketAiComment; saved: boolean };
            if (!payload.saved || !payload.analysis?.revision) throw new Error('marketAiSaveError');
            marketAiDrafts.delete(key);
            void fetchMarketDashboard();
            if (form.dataset.key === key && selectedMarketInstrument) {
                await loadMarketAiAnalysis(selectedMarketInstrument);
                if (form.dataset.key === key) {
                    renderMarketAiTable('market-ai-current', [payload.analysis]);
                    (document.getElementById('market-ai-revision') as HTMLInputElement).value = String(payload.analysis.revision);
                    status.textContent = marketI18n('marketAiSavedStatus', 'Saved · revision {revision}').replace('{revision}', String(payload.analysis.revision));
                }
            }
        } catch (error) {
            if (form.dataset.key === key) status.textContent = marketI18n(error instanceof Error ? error.message : 'marketAiSaveError', marketI18n('marketAiSaveError', 'Save failed; your draft is preserved.'));
        } finally { if (form.dataset.key === key) fields.disabled = false; }
    });
}

function marketUnderlyingCode(instrument: DashboardInstrument) {
    return instrument.productType === 'futures' ? (instrument.quote?.underlyingCode || instrument.underlyingCode || '') : '';
}

function marketEventsForInstrument(instrument: DashboardInstrument) {
    const underlyingCode = marketUnderlyingCode(instrument);
    return marketEventsByCode.get(marketEventKey(instrument.code, instrument.market)) || (underlyingCode ? marketEventsByCode.get(underlyingCode) : undefined) || [];
}

function renderMarketDetailHeader(instrument: DashboardInstrument) {
    const setText = (id: string, value: string) => { const element = document.getElementById(id); if (element) element.textContent = value; };
    const underlyingCode = marketUnderlyingCode(instrument);
    const scope = instrument.productType !== 'futures' ? ''
        : underlyingCode ? ` · ${marketText(`${underlyingCode} stock charts`, `${underlyingCode} 現股圖表`)}` : ` · ${marketText('TAIFEX futures charts', '期交所期貨圖表')}`;
    const marketLabel = instrumentMarketLabel(instrument, marketLocale() === 'zh-TW' ? 'zh' : 'en');
    setText('market-detail-title', `${instrument.code} · ${instrument.name}${marketLabel ? ` · ${marketLabel}` : ''}${scope}`);
    renderStockNotice(instrument);
    renderStockShare(instrument);
    const institutionalDescription = document.getElementById('market-history-institutional-description');
    if (institutionalDescription) institutionalDescription.textContent = instrument.productType === 'futures'
        ? (underlyingCode
            ? `${underlyingCode} ${marketI18n('marketHistorySpotInstitutionalDescription', 'spot ticker institutional net trading · shares')}`
            : marketI18n('marketHistoryTaifexAggregateDescription', 'TAIFEX participant totals for the futures product category; not contract-specific positions.'))
        : marketI18n('marketHistoryInstitutionalDescription', 'Foreign, investment trust, and dealer net trading · shares');
}

// Open insider sale filings (內部人持股轉讓事前申報) mark the detail header and every row of that stock, holdings included.
function stockBadge(notice: StockNotice) {
    const tag = document.createElement('span'); tag.className = `market-insider-badge market-insider-badge--${notice.tone}`;
    tag.textContent = notice.text; tag.title = notice.title;
    return tag;
}

// Every stock has its own address with a preview of its current analysis (docs/SHARING.md).
function renderStockShare(instrument: DashboardInstrument) {
    document.getElementById('market-detail-share')?.remove();
    const path = stockSharePath(instrument);
    if (!path) return;
    const zh = marketLocale() === 'zh-TW';
    const holder = document.createElement('div'); holder.id = 'market-detail-share';
    holder.append(shareButton(zh ? '分享這檔' : 'Share this stock', () => ({ title: instrument.name === instrument.code ? instrument.code : `${instrument.code} ${instrument.name}`, url: window.location.origin + path }), zh));
    document.getElementById('market-detail-tabs')?.before(holder);
}

function renderStockNotice(instrument: DashboardInstrument) {
    const title = document.getElementById('market-detail-title');
    if (!title) return;
    document.getElementById('market-detail-insider')?.remove();
    const notices = stockNotices(marketEventsForInstrument(instrument), marketLocale() === 'zh-TW');
    if (!notices.length) return;
    const holder = document.createElement('span'); holder.id = 'market-detail-insider';
    holder.append(...notices.map(stockBadge));
    title.after(holder);
}

function applyStockBadges() {
    document.querySelectorAll<HTMLElement>('.market-watch-row[data-market-code]').forEach((row) => {
        row.querySelectorAll('.market-insider-badge').forEach((badge) => badge.remove());
        const instrument = [...marketAutoInstruments, ...marketCustomInstruments].find((item) => item.code === row.dataset.marketCode);
        const notices = instrument ? stockNotices(marketEventsForInstrument(instrument), marketLocale() === 'zh-TW') : [];
        row.querySelector('.market-watch-instrument')?.append(...notices.map(stockBadge));
    });
    if (selectedMarketInstrument) renderStockNotice(selectedMarketInstrument);
}

function setMarketDetailInstrument(instrument: DashboardInstrument) {
    selectedMarketInstrument = instrument;
    const detail = document.getElementById('market-instrument-detail'); if (detail) detail.hidden = false;
    const placeholder = document.getElementById('market-chart-placeholder'); if (placeholder) placeholder.hidden = true;
    const underlyingCode = marketUnderlyingCode(instrument);
    renderMarketDetailHeader(instrument);
    // Keep all four tabs available. Stock futures use their underlying stock;
    // index futures show TAIFEX price/category data and explain unsupported
    // stock-only margin, lending, and ownership panels.
    // Overseas holdings get price, fundamentals and AI analysis from persisted IBKR/SEC data; institutional,
    // margin and ownership tabs are TWSE/TPEx/TDCC data with no overseas equivalent.
    const taiwan = isTaiwanInstrument(instrument);
    const overseasTabs = overseasDetailTabs(instrument.market);
    document.querySelectorAll<HTMLButtonElement>('[data-market-tab]').forEach((tab) => { tab.hidden = !taiwan && !overseasTabs.includes(tab.dataset.marketTab || ''); });
    document.getElementById('market-overseas-kpis')?.remove();
    if (taiwan) {
        const defaultTab = underlyingCode || instrument.productType === 'stock' ? 'fundamentals' : 'price';
        selectMarketDetailTab(preferredMarketTab ?? defaultTab);
    } else {
        selectMarketDetailTab(preferredMarketTab && overseasTabs.includes(preferredMarketTab) ? preferredMarketTab : 'price');
    }
}

// The holdings panel and the report list below share one industry choice (see market/holdingsFilter.ts).
let holdingFilterList: HoldingFilter[] = [];
let holdingFilterKey = 'all';
let syncingIndustry = false;
function applyHoldingFilter(key: string) {
    holdingFilterKey = key;
    document.querySelectorAll<HTMLElement>('#market-auto-list .market-holding-industry').forEach((section) => { section.hidden = key !== 'all' && section.dataset.groupKey !== key; });
    document.querySelectorAll<HTMLButtonElement>('#market-holding-filters .market-report-filter').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.key === key)));
    renderCategoryBoard();
}
function renderHoldingFilters(filters: HoldingFilter[]) {
    holdingFilterList = filters;
    const bar = document.getElementById('market-holding-filters');
    if (!bar) return;
    bar.replaceChildren();
    if (filters.length < 2) { bar.hidden = true; applyHoldingFilter('all'); return; }
    bar.hidden = false;
    const total = filters.reduce((sum, filter) => sum + filter.count, 0);
    for (const filter of [{ key: 'all', label: marketText('All holdings', '全部'), count: total, tagIds: [] } as HoldingFilter, ...filters]) {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'market-report-filter';
        button.textContent = `${filter.label} ${filter.count}`; button.dataset.key = filter.key;
        button.addEventListener('click', () => {
            // Picking a category goes back to its list on the right (on a phone the open chart stays under its row).
            if (!window.matchMedia(MARKET_ACCORDION_QUERY).matches) {
                document.querySelector<HTMLButtonElement>('#txf-quote-section[aria-expanded="true"], .market-watch-row--selected[aria-expanded="true"]')?.click();
            }
            applyHoldingFilter(filter.key);
            if (!window.matchMedia(MARKET_ACCORDION_QUERY).matches) openFirstTile();
            const tag = filter.key === 'all' ? 'all' : reportTagForFilter(filter);
            if (!tag) return;
            syncingIndustry = true;
            document.querySelector<HTMLButtonElement>(`#market-report-filters [data-tag-id="${tag}"]`)?.click();
            syncingIndustry = false;
        });
        bar.append(button);
    }
    applyHoldingFilter(filters.some((filter) => filter.key === holdingFilterKey) ? holdingFilterKey : 'all');
}
document.addEventListener('market-report-category', (event) => {
    if (syncingIndustry) return;
    const category = (event as CustomEvent<string>).detail;
    applyHoldingFilter(category === 'all' ? 'all' : filterForReportTag(holdingFilterList, category)?.key ?? 'all');
});

function renderDashboardRows(targetId: string, instruments: DashboardInstrument[], emptyText: string) {
    const target = document.getElementById(targetId);
    if (!target) return;
    const detail = document.getElementById('market-instrument-detail');
    const openCode = detail && !detail.hidden && marketDetailRow && target.contains(marketDetailRow) ? marketDetailRow.dataset.marketCode : undefined;
    if (detail && target.contains(detail)) document.getElementById('market-chart-section')?.prepend(detail);
    target.replaceChildren();
    if (!instruments.length) {
        const empty = document.createElement('p');
        empty.className = 'market-updated';
        empty.textContent = emptyText;
        target.append(empty);
        return;
    }
    const groups = new Map<string, HTMLElement>();
    const holdingRows: HoldingRow[] = [];
    for (const instrument of instruments) {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'market-watch-row market-watch-row--selected';
        row.dataset.marketCode = instrument.code;
        row.setAttribute('aria-expanded', 'false');
        const quote = instrument.quote;
        const item = document.createElement('span'); item.className = 'market-watch-instrument';
        const code = document.createElement('strong'); code.textContent = instrument.code;
        const name = document.createElement('small'); name.textContent = `${instrument.name} · ${instrument.productType === 'stock' ? marketText('Stock', '股票') : instrument.productType === 'crypto' ? marketText('Spot', '現貨') : marketText('Futures', '期貨')}${quote?.deliveryMonth ? ` · ${quote.deliveryMonth}` : ''}`;
        item.append(code, name);
        const marketLabel = instrumentMarketLabel(instrument, marketLocale() === 'zh-TW' ? 'zh' : 'en');
        if (marketLabel) name.append(` · ${marketLabel}`);
        const watch = watchBadge(instrument, marketLocale() === 'zh-TW');
        if (watch) { const tag = document.createElement('span'); tag.className = 'market-watch-badge'; tag.textContent = watch.text; tag.title = watch.title; item.append(tag); }
        const analysisLabel = document.createElement('span'); analysisLabel.className = 'market-row-analysis';
        item.append(analysisLabel);
        // the holdings panel hides this badge, so it is only fetched for the custom list
        if (targetId !== 'market-auto-list') { writeWait(analysisLabel, marketText('Checking analysis…', '檢查評論…')); void loadRowAnalysisBadge(analysisLabel, instrument); }
        const instrumentEvents = marketEventsForInstrument(instrument);
        if (instrumentEvents.length) {
            row.classList.add('market-watch-row--event');
            const badges = document.createElement('span'); badges.className = 'market-event-badges';
            for (const event of instrumentEvents.filter((item) => !hasStockNotice(item.type)).slice(0, 3)) {
                const badge = document.createElement('span'); badge.className = 'market-event-badge';
                badge.textContent = `${marketEventLabel(event.type)} \u00b7 ${dayText(event.date)}`; badges.append(badge);
            }
            if (badges.childElementCount) item.append(badges);
        }
        const price = document.createElement('span'); price.className = 'market-watch-price';
        const last = document.createElement('strong'); last.textContent = quote?.close ? formatNumber(quote.close, 'price') : '--';
        const change = document.createElement('small');
        // IBKR position quotes carry no previous close, so their change is unknown (—), not zero.
        change.textContent = quote ? `${formatNumber(quote.change, 'price', { signed: true })} (${formatNumber(quote.changePercent, 'percent', { signed: true })})` : marketText('Quote unavailable', '暫無報價');
        // Unchanged (0) stays neutral; only real moves get red/green.
        change.classList.toggle('up', Boolean(quote && quote.change > 0)); change.classList.toggle('down', Boolean(quote && quote.change < 0));
        price.append(last, change);
        const timestamp = document.createElement('span'); timestamp.className = 'market-updated';
        // Off-session or broker down: the backend serves the last saved price / last daily close; say so.
        const lastKnown = quote && quote.quoteSource && quote.quoteSource !== 'live'
            ? `${quote.quoteSource === 'dailyClose' ? marketText('Last close', '最後收盤') : marketText('Last price', '最後價格')} · ` : '';
        timestamp.textContent = quote?.timestamp ? `${lastKnown}${momentText(quote.timestamp)}` : '--';
        if (!isTaiwanInstrument(instrument) && instrument.productType !== 'crypto' && quote) {
            timestamp.prepend(`${brokerAvailabilityLabel(quote.availability, marketLocale() === 'zh-TW' ? 'zh' : 'en')} · `);
        }
        row.append(item, price, timestamp);
        if (targetId === 'market-auto-list') {
            name.textContent = instrument.name;
            row.classList.toggle('market-holding-up', Boolean(quote && quote.change > 0));
            row.classList.toggle('market-holding-down', Boolean(quote && quote.change < 0));
            row.title = [instrument.code, instrument.name, marketLabel, last.textContent, change.textContent, timestamp.textContent, watch?.text, ...instrumentEvents.map(event => `${marketEventLabel(event.type)} ${event.date}`)].filter(Boolean).join(' · ');
            row.setAttribute('aria-label', row.title);
        }
        row.addEventListener('click', () => {
            document.querySelectorAll<HTMLButtonElement>('.market-watch-row--selected').forEach((item) => item.setAttribute('aria-expanded', String(item === row && row.getAttribute('aria-expanded') !== 'true')));
            const detail = document.getElementById('market-instrument-detail');
            const expanded = row.getAttribute('aria-expanded') === 'true';
            if (detail) detail.hidden = !expanded;
            const placeholder = document.getElementById('market-chart-placeholder');
            if (placeholder) placeholder.hidden = expanded;
            if (expanded) { setMarketDetailInstrument(instrument); placeMarketDetail(row); }
            markOpenTile();
        });
        if (targetId === 'market-auto-list') {
            const identity = researchRecordCode({ ...instrument, underlyingCode: marketUnderlyingCode(instrument) || null });
            const industries = marketHoldingIndustries.get(identity) || [];
            const key = holdingGroupKey(industries, instrument.productType);
            let group = groups.get(key);
            if (!group) {
                group = document.createElement('section'); group.className = 'market-holding-industry'; group.dataset.groupKey = key;
                const heading = document.createElement('h6'); heading.textContent = industries[0] ? marketText(industries[0].name.en, industries[0].name.zh) : HOLDING_KIND_HEADINGS[key] ? marketText(HOLDING_KIND_HEADINGS[key].en, HOLDING_KIND_HEADINGS[key].zh) : marketText('Awaiting classification (filed by the next AI run)', '待分類（下次 AI 排程自動歸組）');
                const rows = document.createElement('div'); rows.className = 'market-holding-industry-rows';
                group.append(heading, rows); groups.set(key, group); target.append(group);
            }
            group.querySelector('.market-holding-industry-rows')?.append(row);
            holdingRows.push({ key, label: group.querySelector('h6')?.textContent ?? key, tagIds: industries[0] ? researchTagIdsForIndustryGroup({ id: industries[0].id, name: industries[0].name }) : [] });
        } else if (targetId === 'market-custom-list') {
            const wrapper = document.createElement('div'); wrapper.className = 'market-opportunity-item';
            const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'market-opportunity-remove';
            remove.textContent = '×';
            remove.setAttribute('aria-label', `${marketText('Remove', '移除')} ${instrument.code}`);
            remove.title = remove.getAttribute('aria-label') || '';
            remove.hidden = (document.getElementById('market-custom-edit') as HTMLButtonElement | null)?.hidden !== false;
            remove.addEventListener('click', async () => {
                const notice = document.getElementById('market-custom-notice');
                const controls = document.querySelectorAll<HTMLButtonElement>('.market-opportunity-remove, #market-custom-edit');
                controls.forEach(control => { control.disabled = true; });
                remove.setAttribute('aria-busy', 'true'); remove.textContent = '';
                if (notice) writeWait(notice, marketText('Removing…', '正在移除…'));
                try {
                    if (instrument.source === 'ai-watch') await removeWatched(fetch, astroApiPath('/api/market/dashboard/watch'), marketAuthHeaders(), instrument.code);
                    else await removeOpportunity(fetch, astroApiPath('/api/market/dashboard/custom'), marketAuthHeaders(), instrument.code);
                    if (row.getAttribute('aria-expanded') === 'true') row.click();
                    if (notice) notice.textContent = marketText('Removed.', '已移除。');
                    await fetchMarketDashboard();
                } catch (cause) {
                    if (notice) notice.textContent = marketText(`Could not remove ${instrument.code}. Please try again.`, `無法移除 ${instrument.code}，請稍後再試。`);
                    console.error('Could not remove opportunity:', cause);
                } finally {
                    controls.forEach(control => { control.disabled = false; });
                    remove.removeAttribute('aria-busy'); remove.textContent = '×';
                }
            });
            wrapper.append(row, remove); target.append(wrapper);
        } else target.append(row);
    }
    if (targetId === 'market-auto-list') {
        renderHoldingFilters(holdingFilters(holdingRows));
        // On the stocks page the first item opens once, on a wide screen.
        const page = document.querySelector<HTMLElement>('.home-page[data-view="stocks"]');
        if (page && !page.dataset.boardOpened && holdingRows.length && !window.matchMedia(MARKET_ACCORDION_QUERY).matches) {
            page.dataset.boardOpened = 'true';
            openFirstTile();
        }
    }
    // Restore the open instrument after the rebuild, without scrolling the page.
    const reopened = openCode ? Array.from(target.querySelectorAll<HTMLElement>('[data-market-code]')).find((row) => row.dataset.marketCode === openCode) : undefined;
    if (reopened) { reopened.setAttribute('aria-expanded', 'true'); placeMarketDetail(reopened, false); markOpenTile(); }
    if (targetId === 'market-auto-list') {
        const link = takeStockDeepLink(window.location.search);
        const row = link ? Array.from(target.querySelectorAll<HTMLElement>('[data-market-code]')).find((item) => item.dataset.marketCode === link.code
            && (!link.market || marketAutoInstruments.some((held) => held.code === link.code && instrumentMarket(held) === link.market))) : undefined;
        if (link) {
            if (link.tab) preferredMarketTab = link.tab;
            if (row) {
                if (row.getAttribute('aria-expanded') !== 'true') row.click();
                row.scrollIntoView?.({ block: 'center' });
            } else {
                // Not held (e.g. a benchmark company): open the detail panel from code and name alone.
                const instrument = { code: link.code, name: link.name, productType: 'stock', ...(link.market ? { market: link.market } : {}) } as DashboardInstrument;
                setMarketDetailInstrument(instrument);
                if (link.name === link.code) void sharedFetch(astroApiPath('/api/market/dashboard/peers'))
                    .then((response) => (response.ok ? response.json() : null))
                    .then((payload) => {
                        const name = nameInGroups(payload, link.market ? `${link.code}-${link.market}` : link.code);
                        if (!name || selectedMarketInstrument !== instrument) return;
                        instrument.name = name;
                        renderMarketDetailHeader(instrument);
                    }).catch(() => undefined);
                (openFold(document.getElementById('market-instrument-detail')), document.getElementById('market-instrument-detail'))?.scrollIntoView({ block: 'start' });
            }
        }
    }
}

let boardReader: string | null = null; // whose answer is on the page: visitors and signed-in readers get different ones

/** After a sign-in, a renewed one or a sign-out, everything that depends on who reads is asked for again. */
function readerChanged() {
    const list = document.getElementById('market-auto-list');
    if (!list || boardReader === signInToken()) return;
    void fetchMarketDashboard();
    void showWholeBrief();
    if (returnLoader?.isLoaded()) void loadResearchEconomics();
}
document.addEventListener('tym:auth-changed', readerChanged);
window.addEventListener('storage', (event) => { if (event.key === 'token' || event.key === null) readerChanged(); });

/** The page arrives with the visitors' summary table; a signed-in reader gets the one with every holding. */
async function showWholeBrief() {
    const brief = document.getElementById('ai-brief');
    if (!brief || !hasMarketAuth()) return;
    brief.setAttribute('aria-busy', 'true');
    try {
        const response = await fetch(astroApiPath('/partials/market-brief'), { cache: 'no-store', headers: signInHeaders(), signal: AbortSignal.timeout(20_000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const whole = new DOMParser().parseFromString(await response.text(), 'text/html').getElementById('ai-brief');
        if (!whole || !brief.isConnected) return;
        whole.setAttribute('data-brief-lang', marketLocale() === 'zh-TW' ? 'zh' : 'en');
        brief.replaceWith(document.importNode(whole, true));
    } catch (error) { console.warn('Whole summary unavailable, keeping the public one:', error); }
    finally { brief.removeAttribute('aria-busy'); }
}

async function fetchMarketDashboard() {
    const sequence = ++marketDashboardSequence;
    boardReader = signInToken();
    try {
        const response = await sharedFetch(astroApiPath('/api/market/dashboard'), signInHeaders());
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json() as MarketDashboardPayload;
        if (sequence !== marketDashboardSequence) return;
        marketAutoInstruments = data.automatic?.positions ?? [];
        const custom = data.custom ?? [];
        renderDashboardRows('market-auto-list', marketAutoInstruments, '目前還沒有完整有效的持股資料。');
        const updated = document.getElementById('market-auto-updated');
        if (updated) updated.textContent = data.automatic?.snapshotAt ? ` · Snapshot ${momentText(data.automatic.snapshotAt)}` : '';
        const more = document.getElementById('market-auto-more');
        if (more) more.replaceChildren(...[moreHoldings(document, data.automatic?.more, marketLocale() === 'zh-TW', here())].filter((line) => line !== null));
        marketCustomInstruments = [];
        const waiting = document.getElementById('market-custom-list');
        if (waiting) writeWait(waiting, marketText('Checking buy ratings…', '正在確認買入評級…'), true);
        const eligible = buyOpportunities(custom, async instrument => {
            const code = marketUnderlyingCode(instrument) || analysisRecordCode(instrument);
            const kind = marketUnderlyingCode(instrument) ? 'stock' : instrument.productType;
            const reply = await fetch(astroApiPath(`/api/market/dashboard/analysis/${encodeURIComponent(code)}?productType=${kind}`), { cache: 'no-store' });
            if (!reply.ok) throw new Error('Analysis unavailable');
            const payload = await reply.json();
            return payload.analysis?.content ?? null;
        });
        const codes = [...new Set(marketAutoInstruments.map(instrument => researchRecordCode({ ...instrument, underlyingCode: marketUnderlyingCode(instrument) || null })))];
        const allGroups = await loadAllIndustryGroups('all').catch(() => [] as IndustryGroup[]);
        if (sequence !== marketDashboardSequence) return;
        marketHoldingIndustries = new Map(codes.map((code) => [code, groupsForCode(allGroups, code)]));
        renderDashboardRows('market-auto-list', marketAutoInstruments, '目前還沒有完整有效的持股資料。');
        const buys = await eligible;
        if (sequence !== marketDashboardSequence) return;
        marketCustomInstruments = buys;
        renderDashboardRows('market-custom-list', marketCustomInstruments, marketText('No buy-rated opportunities, or ratings are unavailable.', '目前沒有買入評級的機會標的，或評級暫時無法讀取。'));
        // Always loaded (not only when the events table scrolls into view): insider sale marks belong on the holding rows.
        await fetchMarketCompanyEvents();
    } catch (error) {
        if (sequence !== marketDashboardSequence) return;
        console.error('Market dashboard unavailable:', error);
        renderDashboardRows('market-auto-list', [], '自動選取的標的暫時無法取得。');
        renderDashboardRows('market-custom-list', [], '自選標的暫時無法取得。');
    }
}


function marketEventLabel(type: MarketCompanyEvent['type']) {
    if (type === 'insider_transfer') return marketText('Insider sale filed', '內部人申報轉讓');
    if (type === 'insider_untransferred') return marketText('Insider sale not completed', '內部人未轉讓申報');
    if (type === 'insider_buy') return marketText('Insider buying', '內部人增持');
    if (type === 'volume_spike') return marketText('Volume spike', '爆大量');
    return type === 'monthly_revenue' ? marketI18n('marketEventRevenue', 'Revenue released')
        : type === 'financial_report' ? marketI18n('marketEventFinancialReport', 'Financial report')
            : marketI18n('marketEventConference', 'Investor conference');
}

async function fetchMarketCompanyEvents() {
    const body = document.getElementById('market-company-events-rows');
    const updated = document.getElementById('market-company-events-updated');
    // the stocks view has no events table, but its rows still need the event marks below
    if (!body && !document.getElementById('market-custom-list')) return;
    try {
        const response = await sharedFetch(astroApiPath('/api/market/dashboard/events'), signInHeaders());
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json() as { events?: MarketCompanyEvent[]; checkedAt?: string; more?: number };
        const events = payload.events || [];
        const otherConferenceSchedules = conferenceOtherScheduleCounts(events);
        marketEventsByCode = new Map();
        for (const event of events) {
            const key = marketEventKey(event.code, event.market);
            const group = marketEventsByCode.get(key) || [];
            group.push(event); marketEventsByCode.set(key, group);
        }
        marketEventInstruments.clear();
        for (const instrument of [...marketAutoInstruments, ...marketCustomInstruments]) {
            marketEventInstruments.set(marketEventKey(instrument.code, instrument.market), instrument);
            const underlyingCode = marketUnderlyingCode(instrument);
            if (underlyingCode) marketEventInstruments.set(underlyingCode, instrument);
        }
        // the holdings panel does not show event badges, so only the custom list is rebuilt
        renderDashboardRows('market-custom-list', marketCustomInstruments, marketText('No buy-rated opportunities, or ratings are unavailable.', '目前沒有買入評級的機會標的，或評級暫時無法讀取。'));
        applyStockBadges();
        if (!body) return;
        body.replaceChildren();
        if (!events.length) {
            const row = document.createElement('tr'); const cell = document.createElement('td');
            cell.colSpan = 4; cell.className = 'market-updated';
            cell.textContent = marketI18n('marketEventsEmpty', 'No recent releases or upcoming conferences.');
            row.append(cell); body.append(row);
        }
        for (const event of events) {
            const row = document.createElement('tr');
            const dateCell = document.createElement('td'); dateCell.className = 'event-date'; dateCell.textContent = event.dateTime ? momentText(event.dateTime) : dayText(event.date);
            const typeCell = document.createElement('td'); typeCell.textContent = marketEventLabel(event.type);
            const otherSchedules = event.type === 'investor_conference' ? otherConferenceSchedules.get(event.code) : undefined;
            if (otherSchedules) {
                const note = document.createElement('small');
                note.className = 'market-company-event-note';
                note.textContent = marketI18n('marketEventsOtherSchedules', 'Same company has {count} other listed time(s)').replace('{count}', String(otherSchedules));
                typeCell.append(document.createElement('br'), note);
            }
            const sourceUrl = companyEventSourceUrl(event);
            if (sourceUrl) {
                const sourceLink = document.createElement('a');
                sourceLink.className = 'market-company-event-source';
                sourceLink.href = sourceUrl;
                sourceLink.target = '_blank';
                sourceLink.rel = 'noopener noreferrer';
                sourceLink.textContent = marketI18n('marketEventsOfficialSource', 'Official source');
                typeCell.append(document.createElement('br'), sourceLink);
            }
            const codeCell = document.createElement('td');
            const target = document.createElement('button'); target.type = 'button'; target.className = 'market-company-event-link';
            target.textContent = event.name && event.name !== event.code ? `${event.code} ${event.name}` : event.code;
            target.addEventListener('click', () => {
                const instrument = marketEventInstruments.get(marketEventKey(event.code, event.market));
                if (!instrument) return;
                const marketRow = Array.from(document.querySelectorAll<HTMLButtonElement>('.market-watch-row--selected'))
                    .find((item) => {
                        const instrument = [...marketAutoInstruments, ...marketCustomInstruments].find((candidate) => candidate.code === item.dataset.marketCode);
                        return item.dataset.marketCode === event.code || Boolean(instrument && marketUnderlyingCode(instrument) === event.code);
                    });
                if (marketRow) marketRow.click();
                else { setMarketDetailInstrument(instrument); (openFold(document.getElementById('market-instrument-detail')), document.getElementById('market-instrument-detail'))?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
            });
            codeCell.append(target);
            const periodCell = document.createElement('td'); periodCell.textContent = event.period || (event.status === 'upcoming' ? marketI18n('marketEventsScheduled', 'Scheduled') : marketI18n('marketEventsReleased', 'Released'));
            typeCell.className = 'event-type'; codeCell.className = 'event-code'; periodCell.className = 'event-period';
            row.append(dateCell, typeCell, codeCell, periodCell);
            if (event.source && event.sourceUrl) row.title = `${event.source}: ${event.sourceUrl}`;
            body.append(row);
        }
        const more = moreEvents(document, payload.more, marketLocale() === 'zh-TW', here());
        document.getElementById('market-company-events-more')?.replaceChildren(...(more ? [more] : []));
        if (updated) updated.textContent = payload.checkedAt ? `${marketI18n('marketEventsUpdated', 'Updated')} ${momentText(payload.checkedAt)}` : '';
    } catch (error) {
        console.error('Market company events unavailable:', error);
        if (!body) return;
        const row = document.createElement('tr'); const cell = document.createElement('td');
        cell.colSpan = 4; cell.className = 'market-updated'; cell.textContent = marketI18n('marketEventsUnavailable', 'Company events are temporarily unavailable.');
        body.replaceChildren(row); row.append(cell);
    }
}

type MacroIndicator = { code: string; name: string; unit: string; frequency?: string; value: string; referencePeriod: string; previousValue?: string | null; previousPeriod?: string | null; change?: number | null; history?: Array<{period:string;value:string}>; expectationHistory?: Array<{period:string;value:string;source?:string;sourceUrl?:string}>; consensusHistory?: Array<{period:string;value:string;source?:string;sourceUrl?:string}>; fetchedAt?: string; source?: string; sourceUrl?: string; cacheStale?: boolean };
type MacroEvent = { id:string; groupId:string; type:string; title:string; scheduledDate:string; scheduledAt?:string|null; timePrecision:string; scheduleVerification:string; highlightLevel:string; source:string; sourceUrl:string; consensusValue?:string|null; actualValue?:string|null; surpriseValue?:string|null; surpriseStatus?:'above'|'below'|'in_line'|null; expectationSource?:string|null };
type MacroSnapshot = { status:string; enabled?:boolean; asOf?:string; indicators?:MacroIndicator[]; events?:MacroEvent[]; sources?:Array<{source:string;availability:string;stale:boolean}>; configuration?:Record<string,string> };


type MacroMetricFormat = MacroSeriesFormat;
type MacroMetricSpec = readonly [code: string, label: () => string, format: MacroMetricFormat];

// Card and tile definitions live in ./market/macroGroups.ts; this only resolves their labels in the page language.
const macroText = (text: MacroText) => 'key' in text ? marketI18n(text.key, text.en) : marketText(text.en, text.zh);
const MACRO_GROUPS: ReadonlyArray<{ id: string; eventGroups: readonly string[]; title: () => string; metrics: readonly MacroMetricSpec[] }> =
    MACRO_GROUP_SPECS.map((group) => ({ id: group.id, eventGroups: group.eventGroups, title: () => macroText(group.title),
        metrics: group.metrics.map((metric) => [metric.code, () => macroText(metric.label), metric.format] as const) }));

// Chart layout per card lives in ./market/macroLayout.ts (MACRO_MERGED_CHARTS).

function macroEventDate(event: MacroEvent, withTime = true) {
    const instant = macroEventInstant(event);
    const time = withTime && event.scheduledAt ? ` · ${clockText(instant)}` : '';
    return `${dayText(instant)}${time}`;
}

function macroHighlightLabel(level: string) {
    return level === 'urgent' ? marketI18n('macroWithin24','Within 24 hours') : level === 'soon' ? marketI18n('macroWithin72','Within 72 hours') : level === 'upcoming' ? marketI18n('macroWithinWeek','Within 7 days') : level === 'published' ? marketI18n('macroPublished','Just published') : level === 'waiting' ? marketI18n('macroWaiting','Awaiting publication') : '';
}

function buildMacroRelease(event: MacroEvent) {
    const card = document.createElement('a'); card.className = `macro-event macro-event--${event.highlightLevel || 'none'}`;
    card.href = event.sourceUrl; card.target = '_blank'; card.rel = 'noopener noreferrer'; card.title = event.title;
    const label = document.createElement('span'); label.className = 'macro-event-label';
    label.textContent = event.highlightLevel === 'waiting' || event.highlightLevel === 'published' ? marketText('This release', '本期公布') : marketText('Next release', '下次公布');
    const when = document.createElement('strong');
    const verification = event.scheduleVerification === 'confirmed' ? '' : ` · ${event.scheduleVerification === 'date_only' ? marketI18n('macroDateOnly','Date only') : marketI18n('macroExpected','Expected')}`;
    when.textContent = `${macroEventDate(event)}${verification}`;
    card.append(label, when);
    const badgeText = macroHighlightLabel(event.highlightLevel);
    if (badgeText) { const badge = document.createElement('small'); badge.textContent = badgeText; card.append(badge); }
    if (event.consensusValue != null || event.actualValue != null) {
        const expectation = document.createElement('span');
        expectation.className = 'macro-surprise-values';
        expectation.textContent = `${event.consensusValue == null ? marketI18n('macroNoConsensus','Consensus data unavailable') : `${marketI18n('macroConsensus','Consensus')} ${event.consensusValue}`}${event.actualValue == null ? '' : ` · ${marketI18n('macroActual','Actual')} ${event.actualValue}`}`;
        card.append(expectation);
        if (event.surpriseStatus) {
            const surprise = document.createElement('small');
            surprise.className = `macro-surprise macro-surprise--${event.surpriseStatus}`;
            surprise.textContent = event.surpriseStatus === 'above' ? marketI18n('macroAboveConsensus','Above expectations') : event.surpriseStatus === 'below' ? marketI18n('macroBelowConsensus','Below expectations') : marketI18n('macroInLineConsensus','In line with expectations');
            card.append(surprise);
        }
    }
    return card;
}

// separateAxes: series in different units (e.g. USD/TWD, JPY/USD, dollar index) share the date axis but each of the
// first three gets its own y-axis (left, right, outer right) drawn in that series' color.
export function buildMacroTrendChart(indicator: MacroIndicator, format: MacroMetricFormat, indicatorLabel: string, comparisons: Array<{ indicator: MacroIndicator; format: MacroMetricFormat; label: string }> = [], options: { separateAxes?: boolean; hiddenSeries?: Set<string> } = {}): HTMLElement {
    const hiddenSeries = options.hiddenSeries ?? new Set<string>();
    const wrap = document.createElement('section');
    wrap.className = 'macro-trend-chart';
    const heading = document.createElement('h6'); heading.className = 'macro-trend-title';
    heading.textContent = macroChartTitle([indicatorLabel, ...comparisons.map((comparison) => comparison.label)]);
    wrap.append(heading);
    const baseSeriesLabel = indicatorLabel;
    const raw = (indicator.history || []).map((item) => ({ period: item.period, value: Number(item.value) }))
        .filter((item) => Number.isFinite(item.value));
    // Currency-strength lines all start at 100 on the latest first date they share (macroCommonStart).
    const strengthStart = macroCommonStart([{ indicator, format }, ...comparisons].filter((item) => item.format === 'fx-strength').map((item) => item.indicator.history));
    const startFor = (lineFormat: MacroMetricFormat) => lineFormat === 'fx-strength' ? strengthStart : undefined;
    const allPoints = macroSeriesPoints(indicator.history, format, indicator.code, true, startFor(format));
    const allComparisonLines = comparisons.map((comparison) => ({ label: comparison.label, code: comparison.indicator.code,
        values: macroSeriesPoints(comparison.indicator.history, comparison.format, comparison.indicator.code, true, startFor(comparison.format)),
        format: comparison.format, unit: comparison.indicator.unit }));
    const allRetailYear = format === 'sales' ? raw.flatMap((item) => {
        const previous = raw.find((candidate) => candidate.period === shiftMacroPeriod(item.period, -12));
        return previous && previous.value !== 0 ? [{ period: item.period, value: (item.value / previous.value - 1) * 100 }] : [];
    }) : [];
    const expectationIndicator = comparisons.find((item) => item.indicator.code === 'CUUR0000SA0')?.indicator || indicator;
    const allExpected = (expectationIndicator.expectationHistory || []).map((item) => ({ period: item.period, value: Number(item.value) }))
        .filter((item) => Number.isFinite(item.value));
    const allConsensus = (expectationIndicator.consensusHistory || []).map((item) => ({ period: item.period, value: Number(item.value) }))
        .filter((item) => Number.isFinite(item.value));
    const chartKey = `macro:${indicator.code}:${format}:${comparisons.map(item => item.indicator.code).join(',')}`;
    const dates = [...allPoints, ...allComparisonLines.flatMap(line => line.values), ...allRetailYear, ...allExpected, ...allConsensus].map(point => point.period);
    const window = chartView(chartKey, dates).window;
    const inView = <T extends { period: string }>(rows: T[]) => visibleRows(rows, point => point.period, window);
    const points = inView(allPoints);
    const comparisonLines = allComparisonLines.map(line => ({ ...line, values: inView(line.values) }));
    const retailYear = inView(allRetailYear), expected = inView(allExpected), consensus = inView(allConsensus);
    const redraw = () => wrap.replaceWith(buildMacroTrendChart(indicator, format, indicatorLabel, comparisons, { ...options, hiddenSeries }));
    addChartControls(wrap, chartKey, dates, redraw, marketLocale() === 'zh-TW');
    const periods = [...new Set([...points.map((point) => point.period), ...comparisonLines.flatMap((line) => line.values.map((point) => point.period)), ...retailYear.map((point) => point.period), ...expected.map((point) => point.period), ...consensus.map((point) => point.period)])].sort();
    const periodIndex = new Map(periods.map((period, index) => [period, index]));
    const unitLabel = format === 'jobs' ? marketText('Monthly change (jobs)', '月增人數')
        : format === 'claims' ? marketText('Initial claims (persons)', '初領失業救濟金人數')
        : format === 'yoy' ? marketText('Year-over-year (%)', '年增率 (%)')
        : format === 'rebased' ? marketText('Index (Jan 2020 = 100)', '指數 (2020-01 = 100)')
        : format === 'fx-strength' ? marketText('Strength vs USD (start = 100)', '對美元強弱（起點 = 100）')
            : ['mom', 'sales'].includes(format) ? marketText(format === 'sales' ? 'Change (%)' : 'Month-over-month (%)', format === 'sales' ? '變動率 (%)' : '月增率 (%)')
                : indicator.code === 'DGS10' ? marketText('Yield (%)', '殖利率 (%)')
                    : marketText('Rate (%)', '百分比');
    const displayUnit = format === 'raw' ? (indicator.code === 'TW_EXPORTS' || indicator.code === 'TW_IMPORTS' ? 'NT$ billion' : indicator.unit) : unitLabel;
    const allValues = [...points, ...comparisonLines.flatMap((line) => line.values), ...retailYear, ...expected, ...consensus];
    if (!allValues.length) {
        const empty = document.createElement('p'); empty.className = 'macro-trend-empty';
        empty.textContent = format === 'yoy'
            ? marketText('YoY trend needs at least 13 saved monthly observations.', '年增率趨勢至少需要 13 個月的已保存資料。')
            : marketText('Not enough saved observations to draw a trend.', '已保存的觀察值不足，暫時無法繪圖。');
        wrap.append(empty); return wrap;
    }
    type ChartSeries = { tone: MacroSeriesTone; label: string; values: Array<{ period: string; value: number; raw?: number }>; format: MacroMetricFormat; unit: string; axis: number; code?: string };
    const separate = Boolean(options.separateAxes) && comparisonLines.length > 0;
    // One y-axis per unit (macroAxisPlan): same-unit lines share a scale; up to four axes (left, right, outer right, outer left).
    const axisPlan = separate ? macroAxisPlan([{ format, unit: indicator.unit }, ...comparisonLines.map((line) => ({ format: line.format, unit: line.unit }))]) : [];
    const series: ChartSeries[] = [
        { tone: 'base' as MacroSeriesTone, label: baseSeriesLabel, values: points, format, unit: displayUnit, axis: 0, code: indicator.code },
        ...comparisonLines.map((line, index) => ({ tone: `series-${index + 1}` as MacroSeriesTone, label: line.label, values: line.values,
            format: line.format, unit: line.unit, axis: separate ? axisPlan[index + 1] : 0, code: line.code })),
        ...(retailYear.length ? [{ tone: 'series-3' as MacroSeriesTone, label: marketText('Year over year', '年增'), values: retailYear, format: 'yoy' as MacroMetricFormat, unit: '%', axis: 0 }] : []),
        ...(expected.length ? [{ tone: 'expected' as MacroSeriesTone, label: marketText('One-year consumer expectation', '消費者一年期預期'), values: expected, format, unit: displayUnit, axis: 0 }] : []),
        ...(consensus.length ? [{ tone: 'consensus' as MacroSeriesTone, label: marketText('CPI release consensus', 'CPI 公布共識預期'), values: consensus, format, unit: displayUnit, axis: 0 }] : []),
    ].filter((item) => item.values.length);
    const axisCount = Math.max(...series.map((item) => item.axis)) + 1;
    const outerLeft = axisCount > 3;
    const width = 340, height = 152, left = 48 + (outerLeft ? 40 : 0), right = 10 + Math.min(axisCount - 1, 2) * 40, top = 8, bottom = 34;
    const plotWidth = width - left - right, plotHeight = height - top - bottom;
    const ranges = Array.from({ length: axisCount }, (_, axis) => macroAxisRange(series.filter((item) => item.axis === axis).flatMap((item) => item.values.map((point) => point.value))));
    const { low, high } = ranges[0];
    const x = (period: string) => left + ((periodIndex.get(period) || 0) / Math.max(periods.length - 1, 1)) * plotWidth;
    const yOn = (axis: number, value: number) => top + ((ranges[axis].high - value) / (ranges[axis].high - ranges[axis].low)) * plotHeight;
    const y = (value: number) => yOn(0, value);
    const toneColor = (tone: MacroSeriesTone) => MACRO_SERIES_TONES[tone];
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `${marketI18n('macroTrend','Trend')}: ${series.map((item) => item.label).join(' / ')}`);
    const add = (tag: string, attrs: Record<string, string>, text?: string) => {
        const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
        Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
        if (text !== undefined) node.textContent = text;
        svg.append(node); return node;
    };
    const tickText = (value: number, tickFormat: MacroMetricFormat, unit = indicator.unit) => formatAxisTick(value, numberKindFor(unit, tickFormat), marketLocale());
    for (let tick = 0; tick <= 3; tick++) {
        const value = low + ((high - low) * tick) / 3, tickY = y(value);
        add('line', { x1: String(left), x2: String(width - right), y1: String(tickY), y2: String(tickY), class: 'macro-trend-gridline' });
        add('text', { x: String(left - 6), y: String(tickY + 3), 'text-anchor': 'end', class: 'macro-trend-axis-label', 'data-macro-axis': '0', ...(separate ? { style: `fill:${toneColor('base')}` } : {}) }, tickText(value, format, indicator.unit));
        for (let axis = 1; axis < axisCount; axis++) {
            const owner = series.find((item) => item.axis === axis)!;
            const axisValue = ranges[axis].low + ((ranges[axis].high - ranges[axis].low) * tick) / 3;
            const onLeft = axis === 3;
            add('text', { x: String(onLeft ? left - 46 : width - right + 4 + (axis - 1) * 40), y: String(tickY + 3), 'text-anchor': onLeft ? 'end' : 'start', class: 'macro-trend-axis-label', 'data-macro-axis': String(axis), style: `fill:${toneColor(owner.tone)}` }, tickText(axisValue, owner.format, owner.unit));
        }
    }
    if (!outerLeft) add('text', { x: '10', y: String(top + plotHeight / 2), transform: `rotate(-90 10 ${top + plotHeight / 2})`, 'text-anchor': 'middle', class: 'macro-trend-axis-title', 'data-macro-axis': '0', ...(separate ? { style: `fill:${toneColor('base')}` } : {}) }, displayUnit);
    add('line', { x1: String(left), x2: String(width - right), y1: String(top + plotHeight), y2: String(top + plotHeight), class: 'macro-trend-axis' });
    const pathOn = (axis: number, values: Array<{period:string;value:number}>) => values.map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(point.period).toFixed(1)} ${yOn(axis, point.value).toFixed(1)}`).join(' ');
    series.forEach((item) => add('path', { d: pathOn(item.axis, item.values), class: `macro-trend-line macro-trend-line--${item.tone}`, style: `--tone:${toneColor(item.tone)}` }));
    const readout = document.createElement('div');
    readout.className = 'market-chart-readout market-chart-readout--compact macro-trend-readout';
    readout.setAttribute('aria-live', 'polite');
    readout.setAttribute('role', 'status');
    // A rebased money stock reads as its index plus the amount in its own currency (trillions).
    const describeMacroPoint = (point: { period: string; value: number; raw?: number }, pointFormat = format, pointUnit = displayUnit, code = indicator.code) => {
        if (pointFormat === 'fx-strength') {
            const index = formatNumber(point.value, 'decimal', { digits: 1, locale: marketLocale() });
            return point.raw === undefined ? index : `${index} (${formatNumber(point.raw, 'decimal', { digits: point.raw < 10 ? 4 : 2, locale: marketLocale() })})`;
        }
        if (pointFormat === 'rebased') {
            if (point.raw !== undefined && isMacroPopulationCode(code)) {
                return `${formatNumber(point.value, 'decimal', { digits: 1, locale: marketLocale() })} (${formatNumber(point.raw, 'decimal', { digits: 2, locale: marketLocale() })} ${marketText('million', '百萬人')})`;
            }
            const stock = point.raw === undefined ? null : macroMoneyStock(code, point.raw);
            const index = formatNumber(point.value, 'decimal', { digits: 1, locale: marketLocale() });
            return stock ? `${index} (${stock.currency} ${formatNumber(stock.trillions, 'decimal', { digits: 2, locale: marketLocale() })} ${marketText('trillion', '兆')})` : index;
        }
        return formatWithUnit(point.value, pointFormat === 'raw' ? pointUnit : pointFormat === 'percent' ? 'percent' : pointUnit, pointFormat,
            pointFormat === 'jobs' ? marketI18n('macroJobs','jobs') : pointFormat === 'claims' ? marketText('persons', '人') : undefined,
            { locale: marketLocale(), digits: pointFormat === 'percent' ? publishedDigits(point.value) : undefined });
    };
    let showPoint: (index: number, hovering: boolean) => void;
    const addAccessiblePoint = (point: {period:string;value:number}, isExpected = false) => {
        const expectationLabel = marketText('One-year consumer expectation', '消費者一年期通膨預期');
        const dot = add('circle', { cx: String(x(point.period)), cy: String(y(point.value)), r: isExpected ? '4' : points.length > 36 ? '2' : '3', class: isExpected ? 'macro-trend-point macro-trend-point--expected' : 'macro-trend-point macro-trend-point--base', style: `--tone:${toneColor(isExpected ? 'expected' : 'base')}`, tabindex: '0', role: 'button', 'aria-label': `${isExpected ? expectationLabel : baseSeriesLabel} ${point.period} ${describeMacroPoint(point)}` });
        dot.addEventListener('focus', () => showPoint(periodIndex.get(point.period) || 0, true));
        dot.addEventListener('click', () => showPoint(periodIndex.get(point.period) || 0, true));
    };
    // Daily series (~130 sessions) would turn per-point dots into a solid bar and 130 tab stops; they draw the line
    // only and rely on the snapping guide, the readout and ←/→ on the focused chart.
    const dense = periods.length > 60;
    if (!dense) points.forEach((point) => addAccessiblePoint(point));
    if (!dense) comparisonLines.forEach((line, index) => line.values.forEach((point) => {
        const tone = `series-${index + 1}` as MacroSeriesTone;
        const dot = add('circle', { cx: String(x(point.period)), cy: String(yOn(series.find((item) => item.tone === tone)?.axis ?? 0, point.value)), r: '3', class: `macro-trend-point macro-trend-point--${tone}`, style: `--tone:${toneColor(tone)}`, tabindex: '0', role: 'button', 'aria-label': `${line.label} ${point.period} ${describeMacroPoint(point, line.format, line.unit, line.code)}` });
        dot.addEventListener('focus', () => showPoint(periodIndex.get(point.period) || 0, true));
        dot.addEventListener('click', () => showPoint(periodIndex.get(point.period) || 0, true));
    }));
    retailYear.forEach((point) => {
        const dot = add('circle', { cx: String(x(point.period)), cy: String(y(point.value)), r: '3', class: 'macro-trend-point macro-trend-point--series-3', style: `--tone:${toneColor('series-3')}`, tabindex: '0', role: 'button', 'aria-label': `${marketText('Year over year', '年增')} ${point.period} ${point.value.toFixed(2)}%` });
        dot.addEventListener('focus', () => showPoint(periodIndex.get(point.period) || 0, true));
        dot.addEventListener('click', () => showPoint(periodIndex.get(point.period) || 0, true));
    });
    expected.forEach((point) => addAccessiblePoint(point, true));
    consensus.forEach((point) => {
        const dot = add('circle', { cx: String(x(point.period)), cy: String(y(point.value)), r: '4', class: 'macro-trend-point macro-trend-point--consensus', style: `--tone:${toneColor('consensus')}`, tabindex: '0', role: 'button', 'aria-label': `CPI release consensus ${point.period} ${describeMacroPoint(point)}` });
        dot.addEventListener('focus', () => showPoint(periodIndex.get(point.period) || 0, true));
        dot.addEventListener('click', () => showPoint(periodIndex.get(point.period) || 0, true));
    });
    // Vertical guide snaps to the nearest period anywhere over the plot, so the pointer need not hit a dot.
    const guide = add('line', { y1: String(top), y2: String(top + plotHeight), class: 'macro-trend-guide' });
    const markers = series.map((item) => add('circle', { r: '4.5', class: 'macro-trend-marker', style: `--tone:${toneColor(item.tone)}` }));
    let active = periods.length - 1;
    const date = document.createElement('strong');
    const readoutValues = series.map(() => document.createElement('span'));
    readout.append(date);
    showPoint = (index: number, hovering: boolean) => {
        active = index;
        const period = periods[index];
        date.textContent = macroPeriodLabel(period, indicator.frequency);
        series.forEach((item, index) => {
            const value = macroValueAtOrBefore(item.values, period);
            const marker = markers[index];
            const hidden = hiddenSeries.has(item.code ?? item.tone);
            const entry = readoutValues[index];
            entry.hidden = hidden || !value;
            entry.textContent = !hidden && value ? ` ${describeMacroPoint(value, item.format, item.unit, item.code)}${value.period === period ? '' : ` (${value.period.length > 7 ? dayText(value.period) : monthText(value.period)})`}` : '';
            marker.style.display = !hidden && hovering && value ? '' : 'none';
            if (!hidden && value) {
                marker.setAttribute('cx', String(x(value.period)));
                marker.setAttribute('cy', String(yOn(item.axis, value.value)));
            }
        });
        guide.setAttribute('x1', String(x(period))); guide.setAttribute('x2', String(x(period)));
        guide.style.display = hovering ? '' : 'none';
    };
    showPoint(active, false);
    const indexAt = (event: PointerEvent) => {
        const rect = svg.getBoundingClientRect();
        const viewX = (event.clientX - rect.left) / rect.width * width;
        return Math.max(0, Math.min(periods.length - 1, Math.round((viewX - left) / plotWidth * (periods.length - 1))));
    };
    svg.addEventListener('pointermove', (event) => showPoint(indexAt(event), true));
    svg.addEventListener('pointerdown', (event) => showPoint(indexAt(event), true));
    svg.addEventListener('pointerleave', () => showPoint(periods.length - 1, false));
    svg.setAttribute('tabindex', '0');
    svg.addEventListener('keydown', (event) => {
        const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
        if (!step) return;
        event.preventDefault();
        showPoint(Math.max(0, Math.min(periods.length - 1, active + step)), true);
    });
    svg.addEventListener('blur', () => showPoint(periods.length - 1, false));
    [...new Set([0, Math.floor((periods.length - 1) / 2), periods.length - 1])].forEach((index) => {
        add('text', { x: String(x(periods[index])), y: String(height - 16), 'text-anchor': index === 0 ? 'start' : index === periods.length - 1 ? 'end' : 'middle', class: 'macro-trend-axis-label' }, macroPeriodLabel(periods[index], indicator.frequency));
    });
    add('text', { x: String(left + plotWidth / 2), y: String(height - 1), 'text-anchor': 'middle', class: 'macro-trend-axis-title' }, marketText('Date', '日期'));
    bindChartZoom(svg, chartKey, dates, redraw, { left: left / width, right: (width - right) / width });
    wrap.append(svg, readout);
    const legend = document.createElement('div'); legend.className = 'macro-trend-legend macro-trend-legend--series';
    const updateAxes = () => {
        const visibleAxes = new Map<number, MacroSeriesTone>();
        for (const item of series) {
            if (!hiddenSeries.has(item.code ?? item.tone) && !visibleAxes.has(item.axis)) {
                visibleAxes.set(item.axis, item.tone);
            }
        }
        svg.querySelectorAll<SVGElement>('[data-macro-axis]').forEach(node => {
            const tone = visibleAxes.get(Number(node.dataset.macroAxis));
            node.style.display = tone ? '' : 'none';
            if (tone && separate) node.style.fill = toneColor(tone);
        });
    };
    for (const [index, item] of series.entries()) {
        const key = item.code ?? item.tone;
        const entry = document.createElement('button');
        entry.type = 'button';
        entry.className = `macro-trend-legend-item macro-trend-legend-item--${item.tone}`;
        entry.style.setProperty('--tone', toneColor(item.tone));
        entry.textContent = item.label;
        entry.setAttribute('aria-label', item.label);
        const value = readoutValues[index];
        value.className = 'macro-trend-readout-item';
        entry.append(value);
        const update = () => {
            const hidden = hiddenSeries.has(key);
            entry.setAttribute('aria-pressed', String(!hidden));
            svg.querySelectorAll<SVGElement>(`.macro-trend-line--${item.tone}, .macro-trend-point--${item.tone}`)
                .forEach(node => { node.style.display = hidden ? 'none' : ''; });
        };
        update();
        entry.addEventListener('click', () => {
            if (hiddenSeries.has(key)) hiddenSeries.delete(key);
            else hiddenSeries.add(key);
            update();
            updateAxes();
            showPoint(active, false);
        });
        legend.append(entry);
    }
    updateAxes();
    readout.append(legend);
    // The Michigan expectation and the release consensus are annual rates: only the YoY CPI chart cites them.
    if (indicator.code === 'CUUR0000SA0') {
        const michiganLink = document.createElement('a'); michiganLink.href = 'https://www.sca.isr.umich.edu/tables.html'; michiganLink.target = '_blank'; michiganLink.rel = 'noopener noreferrer';
        michiganLink.textContent = marketText('Michigan expectation source', '密西根大學預期來源');
        const calendarLink = document.createElement('a'); calendarLink.href = 'https://www.financecalendar.com/api/'; calendarLink.target = '_blank'; calendarLink.rel = 'noopener noreferrer';
        calendarLink.textContent = marketText('Calendar consensus source', '經濟日曆共識來源');
        const links = document.createElement('p'); links.className = 'macro-sources';
        links.append(michiganLink, document.createTextNode(' · '), calendarLink);
        wrap.append(links);
    }
    return wrap;
}

// Growth comparison with a MoM / YoY toggle: each mode draws only lines of that rate (AGENTS.md: MoM with MoM,
// YoY with YoY). The chosen mode survives the dashboard's periodic redraws.
function buildMacroGrowthChart(chartId: string, byCode: Map<string, MacroIndicator>): HTMLElement | null {
    const chart = MACRO_GROWTH_CHARTS[chartId];
    if (!chart || !chart.lines.yoy.some((line) => byCode.has(line.code))) return null;
    const section = document.createElement('section');
    section.className = 'macro-comparison-switcher';
    const controls = document.createElement('div');
    controls.className = 'macro-comparison-switcher-controls';
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', marketText('Compare matching growth rates', '比較相同頻率的增長率'));
    const host = document.createElement('div');
    const render = () => {
        const mode = macroGrowthMode(chartId);
        buttons.forEach(({ value, button }) => button.setAttribute('aria-pressed', String(value === mode)));
        const lines = (chart.lines[mode] || []).flatMap((line) => {
            const indicator = byCode.get(line.code);
            return indicator ? [{ indicator, format: line.format as MacroMetricFormat, label: marketText(line.label.en, line.label.zh) }] : [];
        });
        const [base, ...rest] = lines;
        host.replaceChildren(...(base ? [buildMacroTrendChart(base.indicator, base.format, base.label, rest)] : []));
    };
    const buttons = macroGrowthModes(chartId).map((value) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'macro-comparison-switcher-button';
        button.textContent = value === 'level' ? marketText('Money stock (Jan 2020 = 100)', '存量 (2020-01 = 100)')
            : value === 'mom' ? marketText('Month over month', '月增率比較') : marketText('Year over year', '年增率比較');
        button.addEventListener('click', () => { setMacroGrowthMode(chartId, value); render(); });
        controls.append(button);
        return { value, button };
    });
    section.append(controls, host);
    render();
    return section;
}

// Macro logic chains (default view): each node's chart reuses buildMacroTrendChart; analyses come from the routine.
let macroNodeAnalyses: Promise<Map<string, MacroNodeAnalysis>> | null = null;
function loadMacroNodeAnalyses() {
    macroNodeAnalyses ??= fetch(astroApiPath('/api/market/dashboard/macro/nodes'))
        .then((response) => response.ok ? response.json() : { analyses: [] })
        .then((data: { analyses?: MacroNodeAnalysis[] }) => new Map((data.analyses ?? []).map((row) => [row.code, row])))
        .catch(() => new Map());
    return macroNodeAnalyses;
}

function bindMacroViewToggle() {
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('.macro-view-toggle button[data-macro-view]')];
    for (const button of buttons) {
        if (button.dataset.bound) continue;
        button.dataset.bound = 'true';
        button.addEventListener('click', () => {
            const view = button.dataset.macroView;
            buttons.forEach((other) => other.setAttribute('aria-selected', String(other === button)));
            document.getElementById('macro-chains')!.hidden = view !== 'chains';
            document.getElementById('macro-dashboard')!.dataset.macroView = view === 'grid' ? 'grid' : 'chains';
            document.getElementById('macro-indicator-grid')!.hidden = view !== 'grid';
        });
    }
}

// A daily reading links to /macro/#macro-node-<id>; the cards are drawn after the page loads, so jump once they exist.
let shownMacroLink = '';
function showLinkedMacroNode() {
    const id = window.location.hash.slice(1);
    if (!id.startsWith('macro-node-') || shownMacroLink === window.location.href) return;
    const node = document.getElementById(id);
    if (!node) return;
    shownMacroLink = window.location.href;
    openFold(node);
    node.closest('.macro-chain-row')?.querySelector<HTMLButtonElement>('[data-chain-toggle][aria-expanded="false"]')?.click();
    node.style.scrollMarginTop = 'calc(var(--sticky-top, 6rem) + .75rem)';  // cards are taller than the screen
    node.scrollIntoView?.({ block: 'start', inline: 'center' }); node.focus({ preventScroll: true });
}

async function renderMacroChainsView(snapshot: MacroSnapshot) {
    const target = document.getElementById('macro-chains');
    if (!target) return;
    bindMacroViewToggle();
    const byCode = new Map((snapshot.indicators || []).map((item) => [item.code, item]));
    if (!byCode.size) { target.replaceChildren(Object.assign(document.createElement('p'), { className: 'market-updated', textContent: marketText('Macro data is temporarily unavailable. Please reload the page later.', '總體經濟資料暫時無法取得，請稍後重新整理。') })); return; }
    const specs = new Map(MACRO_GROUPS.flatMap((group) => group.metrics.map(([code, label, format]) => [code, { label, format }] as const)));
    const chart = (node: MacroChainNode) => {
        const [base, ...rest] = chartCodes(node, (code) => byCode.has(code)).flatMap((code) => {
            const indicator = byCode.get(code); const meta = specs.get(code);
            return indicator && meta ? [{ indicator, format: meta.format, label: meta.label() }] : [];
        });
        return base ? buildMacroTrendChart(base.indicator, base.format, base.label, rest,
            { separateAxes: macroChartNeedsSeparateAxes([base, ...rest].map((item) => ({ format: item.format, unit: item.indicator.unit }))) }) : null;
    };
    renderMacroChains(target, { graph: macroLogicGraph as MacroGraph, zh: marketLocale() === 'zh-TW', analyses: await loadMacroNodeAnalyses(), chart });
    showLinkedMacroNode();
}

let macroCountry: MacroCountry | null = null;
let macroSnapshot: MacroSnapshot | null = null;
let macroPreviousView = 'chains';
function bindMacroCountryControls() {
    const controls = document.querySelector<HTMLElement>('.macro-country-coverage');
    if (!controls || controls.dataset.bound) return;
    controls.dataset.bound = 'true';
    controls.addEventListener('click', (event) => {
        const button = (event.target as Element).closest<HTMLButtonElement>('button');
        if (!button) return;
        const next = button.dataset.macroCountry as MacroCountry | undefined;
        if (next && !macroCountry) macroPreviousView = document.getElementById('macro-dashboard')?.dataset.macroView || 'chains';
        macroCountry = next && next !== macroCountry ? next : null;
        controls.querySelectorAll<HTMLButtonElement>('[data-macro-country]').forEach(item => item.setAttribute('aria-pressed', String(item.dataset.macroCountry === macroCountry)));
        const clear = controls.querySelector<HTMLButtonElement>('[data-macro-country-clear]');
        if (clear) clear.hidden = !macroCountry;
        const view = macroCountry ? 'grid' : macroPreviousView;
        document.querySelector<HTMLButtonElement>(`.macro-view-toggle button[data-macro-view="${view}"]`)?.click();
        if (macroSnapshot) renderMacroDashboard(macroSnapshot);
    });
}

// Very top of the macro page: Taiwan VIX (left) and U.S. VIX (right). Daily closes from the macro snapshot; for the U.S. VIX
// today's point and the readout line come from the live endpoint, polled every minute while the page is visible. See MACRO_VOLATILITY_CHARTS.
let volatilityLive: Record<string, LiveVolatility | null> = {};
let futuresProxyLive: LiveFuturesProxy | null = null;
let volatilityByCode: Map<string, MacroIndicator> | null = null;
let volatilityTimer: number | undefined;
const VOLATILITY_POLL_MS = 60_000;

function renderMacroVolatility(byCode?: Map<string, MacroIndicator>) {
    if (byCode) volatilityByCode = byCode;
    const target = document.getElementById('macro-volatility');
    if (!target || !volatilityByCode) return;
    target.replaceChildren();
    for (const chart of MACRO_VOLATILITY_CHARTS) {
        const stored = volatilityByCode.get(chart.code);
        const live = volatilityLive[chart.code] ?? null;
        const card = document.createElement('article'); card.className = 'macro-borrowing-card'; card.dataset.macroCodes = chart.code;
        const title = document.createElement('h5'); title.textContent = marketText(chart.title.en, chart.title.zh);
        const note = document.createElement('p'); note.className = 'macro-borrowing-note'; note.textContent = marketText(chart.note.en, chart.note.zh);
        card.append(title, note);
        const readout = liveReadout(live, marketLocale() === 'zh-TW' ? 'zh' : 'en');
        if (readout) { const line = document.createElement('p'); line.className = 'macro-vol-live'; line.setAttribute('role', 'status'); line.textContent = readout; card.append(line); }
        const proxyLine = chart.code === 'US_VIX' ? futuresProxyReadout(futuresProxyLive, marketLocale() === 'zh-TW' ? 'zh' : 'en') : '';
        if (proxyLine) { const line = document.createElement('p'); line.className = 'macro-vol-live macro-vol-proxy'; line.textContent = proxyLine; card.append(line); }
        const history = withLivePoint(stored?.history, live);
        if (history.length) {
            const indicator: MacroIndicator = { ...(stored ?? { code: chart.code, name: chart.title.en, unit: 'index points', frequency: 'daily', referencePeriod: '' }),
                value: String(live?.value ?? stored?.value ?? ''), history };
            const futuresLabel = marketText('VIX front-month futures settlement', 'VIX 近月期貨結算價');
            const comparisons = chart.compare.flatMap((code) => {
                const line = volatilityByCode?.get(code);
                return line?.history?.length ? [{ indicator: line, format: 'raw' as MacroMetricFormat, label: futuresLabel }] : [];
            });
            card.append(buildMacroTrendChart(indicator, 'raw', marketText(chart.title.en, chart.title.zh), comparisons));
        } else {
            const empty = document.createElement('p'); empty.className = 'market-updated';
            empty.textContent = marketText('Collecting data; the chart fills in after the next refresh.', '資料收集中，下次更新後自動補上。');
            card.append(empty);
        }
        target.append(card);
    }
}

async function refreshVolatilityLive() {
    if (document.visibilityState === 'hidden') return;
    try {
        const response = await fetch(astroApiPath('/api/market/dashboard/volatility/live'), { cache: 'no-store' });
        if (!response.ok) return;
        const data = await response.json() as Record<string, LiveVolatility | null> & { VIX_FUT_PROXY?: LiveFuturesProxy | null };
        const changed = MACRO_VOLATILITY_CHARTS.some((chart) => {
            const before = volatilityLive[chart.code], after = data[chart.code] ?? null;
            return before?.value !== after?.value || before?.asOf !== after?.asOf;
        });
        const proxyChanged = futuresProxyLive?.value !== data.VIX_FUT_PROXY?.value || futuresProxyLive?.asOf !== data.VIX_FUT_PROXY?.asOf;
        futuresProxyLive = data.VIX_FUT_PROXY ?? null;
        volatilityLive = Object.fromEntries(MACRO_VOLATILITY_CHARTS.map((chart) => [chart.code, data[chart.code] ?? null]));
        if (changed || proxyChanged) renderMacroVolatility();
    } catch { /* keep the last reading; the next minute tries again */ }
}

function startVolatilityPolling() {
    if (volatilityTimer !== undefined) return;
    void refreshVolatilityLive();
    volatilityTimer = window.setInterval(() => void refreshVolatilityLive(), VOLATILITY_POLL_MS);
}

let macroBiasWindow = MACRO_BIAS_WINDOWS[0];
const macroCspHiddenSeries = new Set<string>();
const macroBiasHiddenSeries = new Set<string>();

export function renderMacroLeverage(byCode: Map<string, MacroIndicator>) {
    const target = document.getElementById('macro-leverage');
    if (!target) return;
    const risk = MACRO_GROUPS.find((group) => group.id === 'market-risk');
    const spec = new Map((risk?.metrics ?? []).map(([code, label, format]) => [code, { label, format }]));
    const cards = MACRO_TOP_CHARTS.map((chart) => {
        const card = document.createElement('article'); card.className = 'macro-borrowing-card'; card.dataset.macroCodes = chart.codes.join(' ');
        const title = document.createElement('h5'); title.textContent = marketText(chart.title.en, chart.title.zh);
        const note = document.createElement('p'); note.className = 'macro-borrowing-note'; note.textContent = marketText(chart.note.en, chart.note.zh);
        card.append(title, note);
        if (chart.id === 'tw-bias') {   // two averages broken on one day: a warning for a week
            const broken = biasBreakAlert(Object.fromEntries(chart.codes.map((code) => [code, byCode.get(code)?.history])), taipeiDay());
            if (broken) {
                const alert = document.createElement('p'); alert.className = 'macro-bias-alert'; alert.setAttribute('role', 'alert');
                alert.textContent = marketText(`Warning: on ${broken.date} the TAIEX closed below its ${broken.lines.map((line) => line.en).join(' and ')} averages at once. This stays up for a week.`,
                    `警示：${broken.date} 加權指數一次跌破${broken.lines.map((line) => line.zh).join('、')}。此警示自發生日起維持一週。`);
                card.append(alert);
            }
        }
        const own = 'labels' in chart ? chart.labels : undefined;
        const host = document.createElement('div');
        const draw = () => {
            const isBias = chart.id === 'tw-bias';
            const codes = isBias ? macroBiasWindow.codes : chart.codes;
            const [base, ...rest] = codes.flatMap((code) => {
                const indicator = byCode.get(code);
                const meta = spec.get(code) ?? (own?.[code] ? { format: 'raw' as const, label: () => marketText(own[code].en, own[code].zh) } : undefined);
                return indicator?.history?.length && meta ? [{ indicator, format: meta.format, label: meta.label() }] : [];
            });
            host.replaceChildren();
            const missing = isBias ? codes.filter((code) => !byCode.get(code)?.history?.length) : [];
            if (missing.length && own) {
                const unavailable = document.createElement('p');
                unavailable.className = 'market-updated';
                unavailable.textContent = marketText(
                    `Data unavailable for this window: ${missing.map((code) => own[code].en).join(', ')}`,
                    `此均線期間暫無資料：${missing.map((code) => own[code].zh).join('、')}`,
                );
                host.append(unavailable);
            }
            if (base) {
                const hiddenSeries = isBias ? macroBiasHiddenSeries : chart.id === 'csp-capex' ? macroCspHiddenSeries : undefined;
                host.append(buildMacroTrendChart(base.indicator, base.format, base.label, rest, {
                    separateAxes: macroChartNeedsSeparateAxes([base, ...rest].map((item) => ({ format: item.format, unit: item.indicator.unit }))),
                    hiddenSeries,
                }));
            } else {
                const empty = document.createElement('p');
                empty.className = 'market-updated';
                empty.textContent = marketText('Collecting data; the chart fills in after the next refresh.', '資料收集中，下次更新後自動補上。');
                host.append(empty);
            }
        };
        if (chart.id === 'tw-bias') {
            const label = document.createElement('label');
            label.className = 'macro-bias-window';
            label.textContent = marketText('Moving average', '移動平均線');
            const select = document.createElement('select');
            for (const interval of MACRO_BIAS_WINDOWS) {
                const option = document.createElement('option');
                option.value = String(interval.days);
                option.textContent = marketText(interval.en, interval.zh);
                select.append(option);
            }
            select.value = String(macroBiasWindow.days);
            select.addEventListener('change', () => {
                macroBiasWindow = MACRO_BIAS_WINDOWS.find(window => String(window.days) === select.value) ?? MACRO_BIAS_WINDOWS[0];
                draw();
            });
            label.append(select);
            card.append(label);
        }
        card.append(host);
        draw();
        return card;
    });
    target.replaceChildren(...cards);
}

function renderMacroBorrowing(byCode: Map<string, MacroIndicator>) {
    const target = document.getElementById('macro-borrowing');
    if (!target) return;
    const rates = MACRO_GROUPS.find((group) => group.id === 'rates');
    const spec = new Map((rates?.metrics ?? []).map(([code, label, format]) => [code, { label, format }]));
    target.replaceChildren();
    for (const chart of MACRO_BORROWING_CHARTS) {
        const card = document.createElement('article'); card.className = 'macro-borrowing-card'; card.dataset.macroCodes = chart.codes.join(' ');
        const title = document.createElement('h5'); title.textContent = marketText(chart.title.en, chart.title.zh);
        const note = document.createElement('p'); note.className = 'macro-borrowing-note'; note.textContent = marketText(chart.note.en, chart.note.zh);
        card.append(title, note);
        const [base, ...rest] = chart.codes.flatMap((code) => {
            const indicator = byCode.get(code); const meta = spec.get(code);
            return indicator && meta ? [{ indicator, format: meta.format, label: meta.label() }] : [];
        });
        if (base) card.append(buildMacroTrendChart(base.indicator, base.format, base.label, rest));
        else { const empty = document.createElement('p'); empty.className = 'market-updated'; empty.textContent = marketText('Collecting data; the chart fills in after the next refresh.', '資料收集中，下次更新後自動補上。'); card.append(empty); }
        target.append(card);
    }
}

function renderMacroDashboard(snapshot: MacroSnapshot) {
    macroSnapshot = snapshot;
    const byCode = new Map((snapshot.indicators || []).map((item) => [item.code, item]));
    renderMacroLeverage(byCode);
    const preview = document.querySelector('#macro-dashboard[data-macro-preview]');
    if (preview) {
        const status = document.getElementById('macro-dashboard-status');
        if (status) status.textContent = snapshot.asOf ? `${marketI18n('macroUpdated','Updated')} · ${momentText(snapshot.asOf)}` : '';
        return;
    }
    bindMacroCountryControls();
    void renderMacroChainsView(snapshot);
    const grid = document.getElementById('macro-indicator-grid');
    const list = document.getElementById('macro-event-list');
    const status = document.getElementById('macro-dashboard-status');
    if (!list || !grid) return;
    grid.replaceChildren(); list.replaceChildren();
    renderMacroVolatility(byCode);
    startVolatilityPolling();
    renderMacroBorrowing(byCode);
    const events = dedupeMacroEvents(snapshot.events || []);
    const claimed = new Set<MacroEvent>();
    // Fast variables first, then slow ones; the country filter still orders the cards inside each section.
    const { fast: fastGroups, slow: slowGroups } = splitMacroBySpeed(prioritizeMacroGroups(MACRO_GROUP_SPECS, macroCountry));
    let shownSpeed: MacroSpeed | null = null;
    for (const groupSpec of [...fastGroups, ...slowGroups]) {
        const group = MACRO_GROUPS.find(item => item.id === groupSpec.id)!;
        const inGroup = events.filter((event) => group.eventGroups.includes(event.groupId)
            && (group.id === 'consumption' || !MACRO_FOREIGN_EVENT.test(event.title)));
        inGroup.forEach((event) => claimed.add(event));
        // Past releases stay visible only while flagged (awaiting data or just published).
        const now = Date.now();
        const groupEvents = inGroup.filter((event) => macroEventInstant(event).getTime() >= now || event.highlightLevel === 'waiting' || event.highlightLevel === 'published');
        // Line charts only: every indicator of a card is drawn in one of its charts (no one-number tiles).
        const indicators = group.metrics.flatMap(([code]) => byCode.get(code) ?? []);
        const growthCharts = Object.keys(MACRO_GROWTH_CHARTS).filter((id) => MACRO_GROWTH_CHARTS[id].group === group.id);
        if (!indicators.length && !groupEvents.length) continue;
        const card = document.createElement('article'); card.className = `macro-group macro-group--${group.id}`; card.dataset.macroGroup = group.id;
        const header = document.createElement('header'); header.className = 'macro-group-header';
        const title = document.createElement('h5'); title.textContent = group.title();
        header.append(title);
        const [next, ...later] = groupEvents;
        if (next) header.append(buildMacroRelease(next));
        card.append(header);
        if (MACRO_MERGED_CHARTS[group.id]) {
            const spec = new Map(group.metrics.map(([code, label, format]) => [code, { label, format }]));
            for (const codes of MACRO_MERGED_CHARTS[group.id]) {
                const [base, ...rest] = codes.flatMap((choice) => {
                    const code = resolveMacroCode(choice, (candidate) => byCode.has(candidate));
                    const indicator = byCode.get(code); const meta = spec.get(code);
                    return indicator && meta ? [{ indicator, format: meta.format, label: meta.label() }] : [];
                });
                if (base) {
                    const chart = buildMacroTrendChart(base.indicator, base.format, base.label, rest, { separateAxes: macroChartNeedsSeparateAxes([base, ...rest].map((item) => ({ format: item.format, unit: item.indicator.unit }))) });
                    chart.dataset.macroCodes = codes.join(' ').replace(/\|/g, ' '); // nav bar search lands on the chart by code
                    card.append(chart);
                }
            }
        }
        for (const id of growthCharts) {
            const growth = buildMacroGrowthChart(id, byCode);
            if (growth) card.append(growth);
        }
        const sources = [...new Set(indicators.map((indicator) => indicator.source).filter(Boolean))];
        if (sources.length) {
            const note = document.createElement('p'); note.className = 'macro-sources';
            note.textContent = `${marketText('Sources', '來源')}: ${sources.join(' · ')}`;
            card.append(note);
        }
        if (later.length) {
            const upcoming = document.createElement('p'); upcoming.className = 'macro-later';
            upcoming.textContent = `${marketText('Then', '之後')}: ${later.map((event) => macroEventDate(event, false)).join(' · ')}`;
            card.append(upcoming);
        }
        const speed = macroSpeedOf(group.id);
        if (speed !== shownSpeed) {
            shownSpeed = speed;
            const heading = MACRO_SPEED_HEADINGS[speed];
            const section = document.createElement('header'); section.className = `macro-speed-heading macro-speed-heading--${speed}`;
            const name = document.createElement('h4'); name.textContent = marketText(heading.en, heading.zh);
            const note = document.createElement('p'); note.textContent = marketText(heading.noteEn, heading.noteZh);
            section.append(name, note);
            grid.append(section);
        }
        grid.append(card);
    }
    if (!grid.childElementCount) {
        const empty = document.createElement('p'); empty.className = 'market-updated';
        empty.textContent = snapshot.status === 'disabled' ? marketI18n('macroNotConfigured','Macro data collection is not enabled yet.') : marketI18n('macroNoEvents','No upcoming macro releases in the calendar.');
        grid.append(empty);
    }
    const others = events.filter((event) => !claimed.has(event));
    list.hidden = !others.length;
    if (others.length) {
        const heading = document.createElement('span'); heading.className = 'macro-other-title';
        heading.textContent = marketText('Other releases', '其他經濟事件');
        list.append(heading);

        for (const event of others.slice(0, 12)) list.append(buildMacroRelease(event));

    }
    if (status) {
        const stale = (snapshot.sources || []).some((source) => source.stale);
        status.textContent = snapshot.status === 'disabled' ? marketI18n('macroNotConfigured','Macro data collection is not enabled yet.')
            : `${stale ? marketI18n('macroStale','Some data sources are stale') : marketI18n('macroUpdated','Updated')} · ${snapshot.asOf ? momentText(snapshot.asOf) : ''}`;
    }
}

function macroMetricForPeriod(indicator: MacroIndicator, format: string, period: string): number | null {
    const history = indicator.history || [];
    const point = history.find((item) => item.period === period);
    if (!point) return null;
    const value = Number(point.value);
    if (!Number.isFinite(value)) return null;
    if (format === 'jobs' || format === 'mom' || format === 'yoy') {
        const offset = format === 'yoy' ? 12 : 1;
        const base = history.find((item) => item.period === shiftMacroPeriod(period, -offset));
        if (!base) return null;
        const baseValue = Number(base.value);
        if (!Number.isFinite(baseValue) || baseValue === 0) return null;
        return format === 'jobs' ? (value - baseValue) * 1000 : (value / baseValue - 1) * 100;
    }
    return value;
}

async function fetchMacroDashboard() {
    const section = document.getElementById('macro-dashboard'); if (!section) return;
    try {
        const response = await fetch(astroApiPath('/api/market/dashboard/macro?historyMonths=60'));
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        renderMacroDashboard(await response.json() as MacroSnapshot);
    } catch (error) {
        console.error('Macro dashboard unavailable:', error);
        renderMacroDashboard({ status: 'unavailable', indicators: [], events: [] });
    }
}

type CustomInstrument = { code: string; name: string; productType: 'stock' | 'futures'; deliveryMonth?: string };
const CUSTOM_LIMIT = 5;

// Owner only: IB session reminder plus the AI-analysis routines maya-sawa fired once IBKR data arrived.
async function loadMarketAutomation(): Promise<boolean> {
    const box = document.getElementById('market-automation');
    if (!box || !hasMarketAuth()) return false;
    const response = await fetch(astroApiPath('/api/market/automation'), { method: 'POST', headers: marketAuthHeaders(), cache: 'no-store' }).catch(() => null);
    if (!response?.ok) return false;  // signed in without the owner role, or the service is down: show nothing
    const status = await response.json() as AutomationStatus;
    // The login is running: keep its button and message until the server sees the session.
    if (!status.ib.authenticated && box.querySelector('[aria-busy="true"]')) return false;
    const notice = automationNotice(status, marketLocale() === 'zh-TW' ? 'zh' : 'en');
    box.replaceChildren();
    box.hidden = !notice;
    if (!notice) return status.ib.authenticated;
    box.dataset.tone = notice.tone;
    for (const line of notice.lines) { const p = document.createElement('p'); p.textContent = line; box.append(p); }
    if (notice.loginUrl) {
        const link = Object.assign(document.createElement('a'), { href: notice.loginUrl, target: '_blank', rel: 'noopener', className: 'market-automation-login' });
        link.textContent = marketText('Sign in to IB', '登入 IB');
        box.append(link);
    } else if (notice.loginHint) {
        box.append(ibLoginControl({
            zh: marketLocale() === 'zh-TW', windows: /Windows/.test(navigator.userAgent),
            open: (url) => { window.location.href = url; }, check: loadMarketAutomation,
        }));
    }
    for (const item of notice.links) {
        const link = Object.assign(document.createElement('a'), { href: item.url, target: '_blank', rel: 'noopener' });
        link.textContent = marketText(`Open run: ${item.label}`, `查看執行：${item.label}`);
        box.append(link);
    }
    return status.ib.authenticated;
}

function initMarketCustomEditor() {
    const button = document.getElementById('market-custom-edit') as HTMLButtonElement | null;
    const dialog = document.getElementById('market-custom-dialog') as HTMLDialogElement | null;
    if (!button || !dialog || button.dataset.bound === 'true') return;
    button.dataset.bound = 'true';
    let selected: CustomInstrument[] = [];
    let saved = '';
    let lastResults: CustomInstrument[] = [];
    let searchSeq = 0;
    let debounce: number | null = null;
    const slots = document.getElementById('market-custom-selected');
    const results = document.getElementById('market-search-results');
    const heading = document.getElementById('market-search-heading');
    const state = document.getElementById('market-search-state');
    const error = document.getElementById('market-custom-error');
    const input = document.getElementById('market-symbol-search') as HTMLInputElement | null;
    const saveButton = document.getElementById('market-custom-save') as HTMLButtonElement | null;
    const key = (item: { code: string }) => item.code.toUpperCase();
    const isSelected = (item: CustomInstrument) => selected.some((value) => key(value) === key(item));
    const typeBadge = (item: CustomInstrument) => {
        const badge = document.createElement('span');
        badge.className = `mcd-badge${item.productType === 'futures' ? ' mcd-badge--futures' : ''}`;
        badge.textContent = item.productType === 'futures'
            ? `${marketText('Futures', '期貨')}${item.deliveryMonth ? ` ${item.deliveryMonth}` : ''}` : marketText('Stock', '股票');
        return badge;
    };
    const label = (item: CustomInstrument, withBadge: boolean) => {
        const text = document.createElement('span'); text.className = 'mcd-slot-text';
        const code = document.createElement('strong'); code.className = 'mcd-code'; code.textContent = item.code;
        const name = document.createElement('span'); name.className = 'mcd-name'; name.textContent = item.name; name.title = item.name;
        text.append(code, name); if (withBadge) text.append(typeBadge(item));
        return text;
    };
    const refresh = () => {
        if (!slots) return;
        slots.replaceChildren();
        const count = document.getElementById('market-custom-count'); if (count) count.textContent = `${selected.length} / ${CUSTOM_LIMIT}`;
        for (let index = 0; index < CUSTOM_LIMIT; index++) {
            const slot = document.createElement('li');
            const item = selected[index];
            if (!item) { slot.className = 'mcd-slot mcd-slot--empty'; slot.textContent = marketText('Empty slot', '空位'); slots.append(slot); continue; }
            slot.className = 'mcd-slot';
            const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'mcd-remove'; remove.textContent = '×';
            remove.setAttribute('aria-label', `${marketText('Remove', '移除')} ${item.code}`);
            remove.addEventListener('click', () => { selected.splice(index, 1); refresh(); });
            slot.append(label(item, false), remove); slots.append(slot);
        }
        if (saveButton) saveButton.disabled = JSON.stringify(selected.map(key)) === saved;
        renderResults(lastResults);
    };
    const renderResults = (items: CustomInstrument[], emptyText?: string) => {
        if (!results) return;
        lastResults = items;
        results.replaceChildren();
        for (const item of items) {
            const row = document.createElement('li'); row.className = 'mcd-result';
            const add = document.createElement('button'); add.type = 'button'; add.className = 'mcd-add';
            const added = isSelected(item);
            add.textContent = added ? `✓ ${marketText('Added', '已加入')}` : `+ ${marketText('Add', '加入')}`;
            add.classList.toggle('is-added', added);
            add.disabled = added || selected.length >= CUSTOM_LIMIT;
            if (!added && selected.length >= CUSTOM_LIMIT) add.title = marketText('Remove one first (limit 5)', '已滿 5 檔，請先移除');
            add.addEventListener('click', () => { if (!isSelected(item) && selected.length < CUSTOM_LIMIT) { selected.push(item); refresh(); } });
            row.append(label(item, true), add); results.append(row);
        }
        if (!items.length && emptyText) { const empty = document.createElement('li'); empty.className = 'mcd-empty'; empty.textContent = emptyText; results.append(empty); }
    };
    const showRecent = async () => {
        if (heading) heading.textContent = marketText('Recently seen', '最近出現過');
        if (state) writeWait(state, marketText('Loading…', '載入中…'));
        const response = await fetch(`${astroApiPath('/api/market/dashboard/candidates')}?q=`, { headers: marketAuthHeaders() }).catch(() => null);
        const payload = response?.ok ? await response.json() : { results: [] };
        if (input?.value.trim()) return; // the user started typing meanwhile
        if (state) state.textContent = '';
        renderResults((payload.results ?? []).slice(0, 30), marketText('Type a code or name to search.', '輸入代號或名稱開始搜尋。'));
    };
    const search = async (query: string) => {
        const seq = ++searchSeq;
        if (heading) heading.textContent = marketText('Search results', '搜尋結果');
        if (state) writeWait(state, marketText('Searching…', '搜尋中…'));
        if (error) error.textContent = '';
        const response = await fetch(`${astroApiPath('/api/market/dashboard/search')}?q=${encodeURIComponent(query)}`, { headers: marketAuthHeaders() }).catch(() => null);
        if (seq !== searchSeq) return; // a newer keystroke superseded this request
        if (!response?.ok) {
            if (state) state.textContent = '';
            renderResults([], marketText(`Search unavailable${response ? ` (HTTP ${response.status})` : ''}.`, `搜尋暫時無法使用${response ? `（HTTP ${response.status}）` : ''}。`));
            return;
        }
        const payload = await response.json();
        const items: CustomInstrument[] = payload.results ?? [];
        if (state) state.textContent = items.length ? marketText(`${items.length} found`, `${items.length} 筆`) : '';
        renderResults(items, marketText('No matching stock or futures contract.', '找不到符合的股票或期貨。'));
    };
    input?.addEventListener('input', () => {
        if (debounce !== null) window.clearTimeout(debounce);
        const query = input.value.trim();
        if (!query) { searchSeq++; void showRecent(); return; }
        debounce = window.setTimeout(() => { void search(query); }, 300);
    });
    input?.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        if (debounce !== null) window.clearTimeout(debounce);
        if (input.value.trim()) void search(input.value.trim());
    });
    button.addEventListener('click', async () => {
        if (!hasMarketAuth()) {
            if (error) error.textContent = marketText('Sign in to edit custom instruments.', '請先登入再編輯自選標的。');
            return;
        }
        button.disabled = true; button.setAttribute('aria-busy', 'true');
        try {
            const response = await fetch(astroApiPath('/api/market/dashboard/custom'), { headers: marketAuthHeaders() });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const payload = await response.json();
            selected = payload.symbols ?? [];
            saved = JSON.stringify(selected.map(key));
            lastResults = [];
            if (input) { input.value = ''; input.placeholder = marketText('Code or name, e.g. 2330 or TSMC', '代號或名稱，例如 2330 或台積電'); }
            if (error) error.textContent = '';
            refresh();
            dialog.showModal();
            input?.focus();
            void showRecent();
        } catch (cause) {
            if (error) error.textContent = marketText('Could not load custom instruments. Please try again.', '自選標的載入失敗，請稍後再試。');
            console.error('Custom instruments unavailable:', cause);
        } finally { button.disabled = false; button.removeAttribute('aria-busy'); }
    });
    document.getElementById('market-custom-cancel')?.addEventListener('click', () => dialog.close());
    // Clicking the dimmed backdrop closes the dialog like the × button.
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    saveButton?.addEventListener('click', async () => {
        const response = await whileBusy(saveButton, () => fetch(astroApiPath('/api/market/dashboard/custom'), {
            method: 'PUT', headers: { ...marketAuthHeaders(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ symbols: selected }),
        })).catch(() => null);
        if (!response?.ok) {
            if (error) error.textContent = marketText(`Save failed${response ? ` (HTTP ${response.status})` : ''}.`, `儲存失敗${response ? `（HTTP ${response.status}）` : ''}。`);
            return;
        }
        const notice = document.getElementById('market-custom-notice');
        if (notice) notice.textContent = addedNotice(await response.json().catch(() => null), marketLocale() === 'zh-TW');
        dialog.close(); await fetchMarketDashboard();
    });
    // owner-only endpoint: signed-out visitors (and signed-in non-owners) never see the Edit button
    button.hidden = true;
    if (hasMarketAuth()) {
        void fetch(astroApiPath('/api/market/dashboard/candidates?limit=1'), { headers: marketAuthHeaders() })
            .then((response) => { button.hidden = !canEditCustomSelection(true, response.ok); document.querySelectorAll<HTMLButtonElement>('.market-opportunity-remove').forEach(remove => { remove.hidden = button.hidden; }); }).catch(() => undefined);
    }
}

type ReportClaimsPayload = { reports: MarketReport[] };
const reportsByList = new WeakMap<HTMLElement, MarketReport[]>();

function renderMarketReports(reports: MarketReport[]) {
    const list = document.getElementById('market-report-list');
    if (!list) return;
    reportsByList.set(list, reports);
    const filters = document.getElementById('market-report-filters');
    list.replaceChildren();
    filters?.replaceChildren();
    reports = reports.filter(reportHasAnalyzableText);
    if (!reports.length) {
        const empty = document.createElement('p'); empty.className = 'market-updated'; empty.textContent = '目前沒有公開研究報告。'; list.append(empty); return;
    }
    const reportGroups = groupReportDocuments(reports);
    const weights = reportRecencyWeights(reports.filter(({ visibility }) => visibility === 'public'));
    // Reports that already have claims to read come first; the ones still waiting for extraction follow.
    const claimCount = (group: (typeof reportGroups)[number]) => group.reports.reduce((sum, report) => sum + (report.claims?.length ?? 0), 0);
    const categorized = [...reportGroups].sort((a, b) => Number(claimCount(b) > 0) - Number(claimCount(a) > 0)).map((group) => {
        const claims = group.reports.flatMap((report) => report.claims ?? []);
        const filing = { title: group.title, publisher: group.reports[0]?.publisher, claims };
        return { group, industry: reportIndustryForReport(filing), tagId: reportTagIdForReport(filing) };
    });
    const allCategory = 'all';
    let selectedCategory = allCategory;
    const search = document.getElementById('market-report-search') as HTMLInputElement | null;
    const PAGE = 12;
    let previewLimit = Number(list.dataset.reportPreview) || PAGE;
    const more = document.getElementById('market-report-more') as HTMLButtonElement | null;
    if (more) more.onclick = () => { previewLimit += PAGE; applyFilters(); };
    const library = document.querySelector<HTMLAnchorElement>('#home-all-reports');
    const applyFilters = () => {
        const query = search?.value.trim() ?? '';
        if (library) library.href = `/reports/${query ? `?${new URLSearchParams({ q: query })}` : ''}#market-reports`;
        let shown = 0;
        const body = fulltext.matches();
        const matches = new Set(filterMarketReports(reports, selectedCategory, search?.value ?? '', new Set(body.keys())).map((report) => report.id));
        list.querySelectorAll<HTMLElement>('.market-report-card').forEach((card) => {
            const ids = (card.dataset.reportIds ?? '').split(' ').filter(Boolean);
            const matched = ids.some((id) => matches.has(id));
            card.hidden = !matched || shown >= previewLimit;
            if (matched) shown++;
            // Where in the body the words were found, so a card that matched outside its title explains itself.
            const hit = ids.map((id) => body.get(id)).find(Boolean);
            let note = card.querySelector<HTMLElement>('.market-report-fulltext');
            if (!hit) { note?.remove(); return; }
            if (!note) { note = document.createElement('p'); note.className = 'market-report-fulltext'; card.append(note); }
            note.textContent = `${marketText('Full text', '全文')} p.${hit.page}：…${hit.snippet}…`;
        });
        if (more) more.hidden = shown <= previewLimit;
    };
    // The words of a report are looked up on the server: the count beside the title turns meanwhile.
    const count = document.getElementById('market-reports-status');
    const fulltext = createFulltextSearch((url) => {
        count?.setAttribute('aria-busy', 'true');
        return fetch(astroApiPath(url), { cache: 'no-store' }).finally(() => count?.removeAttribute('aria-busy'));
    }, () => applyFilters());
    if (search?.value) fulltext.query(search.value);
    if (filters) {
        const counts = new Map<string, number>();
        for (const { tagId } of categorized) counts.set(tagId, (counts.get(tagId) ?? 0) + 1);
        // Benchmark annual reports cut across industries: one extra filter lists all of them together.
        const benchmarkCount = reportGroups.filter((group) => reportIsBenchmarkAnnual(group)).length;
        if (benchmarkCount) counts.set('benchmark', benchmarkCount);
        const categories = [allCategory, ...[...counts.keys()].filter((key) => key !== 'benchmark').sort((a, b) => a.localeCompare(b, 'zh-TW')), ...(benchmarkCount ? ['benchmark'] : [])];
        for (const category of categories) {
            const button = document.createElement('button'); button.type = 'button'; button.className = 'market-report-filter';
            const label = category === allCategory ? marketText('All reports', '全部') : category === 'benchmark' ? marketText('Benchmark annual reports', 'Benchmark 股東年報') : researchTagLabel(category, marketLocale() === 'zh-TW' ? 'zh' : 'en');
            button.textContent = `${label} ${category === allCategory ? reportGroups.length : counts.get(category)}`;
            button.setAttribute('aria-pressed', String(category === allCategory)); button.dataset.category = category; button.dataset.tagId = category;
            button.addEventListener('click', () => {
                selectedCategory = category;
                filters.querySelectorAll<HTMLButtonElement>('.market-report-filter').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
                applyFilters();
                document.dispatchEvent(new CustomEvent('market-report-category', { detail: category }));
            });
            filters.append(button);
        }
    }
    if (search) search.oninput = () => { fulltext.query(search.value); applyFilters(); };
    for (const { group, industry, tagId } of categorized) {
        const report = group.reports[0];
        const card = document.createElement('article'); card.className = 'market-report-card'; card.dataset.industry = industry; card.dataset.tagId = tagId; card.dataset.reportIds = group.reports.map(({ id }) => id).join(' ');
        const category = document.createElement('span'); category.className = 'market-report-industry'; category.textContent = researchTagLabel(tagId, marketLocale() === 'zh-TW' ? 'zh' : 'en'); card.append(category);
        const title = document.createElement('h5'); title.textContent = group.title; card.append(title);
        const meta = document.createElement('p');
        // the publisher is a name and stays as it is; the rest is translated
        const line = reportDocumentGroupMeta(group), publisher = group.reports[0]?.publisher;
        if (publisher && line.startsWith(`${publisher} · `)) {
            const name = document.createElement('span'), rest = document.createElement('span');
            name.translate = false; name.textContent = publisher; rest.textContent = line.slice(publisher.length + 3);
            meta.replaceChildren(name, ' · ', rest);
        } else meta.textContent = line;
        card.append(meta);
        const extractionNote = document.createElement('p');
        if (group.isSecFiling && group.reports.length > 1) {
            extractionNote.textContent = `同一份 SEC 申報拆成 ${group.reports.length} 個區段，合併呈現以便閱讀。`;
            if (report.source_url) {
                const source = document.createElement('a'); source.href = report.source_url; source.target = '_blank'; source.rel = 'noopener noreferrer'; source.textContent = ' 查看 SEC 原文';
                extractionNote.append(source);
            }
        } else if (reportIsBenchmarkAnnual(report) && report.source_url) {
            extractionNote.textContent = 'Benchmark 公司的官方股東年報；主張只取產業與技術段落。';
            const source = document.createElement('a'); source.href = report.source_url; source.target = '_blank'; source.rel = 'noopener noreferrer'; source.textContent = ' 查看原文';
            extractionNote.append(source);
        } else if (reportIsWebArticle(report)) {
            extractionNote.textContent = '來自頻道連結的網路文章；主張依文章文字整理。';
            const source = document.createElement('a'); source.href = report.source_url!; source.target = '_blank'; source.rel = 'noopener noreferrer'; source.textContent = ' 查看原文';
            extractionNote.append(source);
        } else if (reportIsChannelPost(report)) {
            extractionNote.textContent = '來自公開 Telegram 頻道；主張依貼文文字整理。';
            const source = document.createElement('a'); source.href = report.source_url!; source.target = '_blank'; source.rel = 'noopener noreferrer'; source.textContent = ' 查看原貼文';
            extractionNote.append(source);
        } else extractionNote.textContent = '圖表內容未擷取；主張依報告文字敘述整理。';
        card.append(extractionNote);
        if (group.reports.some(({ visibility }) => visibility === 'owner')) { const privacy = document.createElement('p'); privacy.textContent = '只有你看得到'; card.append(privacy); }
        if (group.isSecFiling && group.reports.length > 1) {
            const sections = document.createElement('details');
            const summary = document.createElement('summary'); summary.textContent = `查看文件區段（${group.sections.length}）`;
            sections.append(summary);
            const sectionList = document.createElement('ol'); sectionList.className = 'market-report-sections';
            for (const section of group.sections) {
                const row = document.createElement('li');
                const pages = `${section.report.page_count} 頁`;
                const status = section.report.status === 'claims_pending' || section.report.status === 'backlog'
                    ? '主張整理中'
                    : `${section.report.claim_count} 項主張`;
                row.textContent = `${section.title} · ${pages} · ${status}`;
                sectionList.append(row);
            }
            sections.append(sectionList); card.append(sections);
        }
        if (group.reports.some(({ claims }) => claims?.length)) {
            const first = group.reports.find(({ claims }) => claims?.length);
            const claim = first?.claims?.[0];
            if (claim) {
                const preview = document.createElement('p');
                preview.className = 'market-report-claim';
                preview.textContent = `p.${formatNumber(claim.page, 'count')} · ${claim.claim}`;
                if (first?.source_url?.startsWith('https://')) {
                    const source = document.createElement('a');
                    source.href = first.source_url;
                    source.textContent = marketText('Open original source', '查看原文');
                    preview.append(' · ', source);
                }
                card.append(preview);
            }
            const details = reportClaimsDetails(group.reports, weights, marketLocale() === 'zh-TW');
            details.addEventListener('toggle', () => { if (details.open) trackReaderEvent('claims_open', report.id); });
            card.append(details);
        }
        for (const reportDocument of group.reports.filter(({ can_download }) => can_download)) {
            const actions = document.createElement('div'); actions.className = 'market-report-actions';
            const download = document.createElement('button'); download.type = 'button'; download.textContent = group.reports.length > 1 ? `下載區段 ${group.sections.findIndex(({ report: item }) => item.id === reportDocument.id) + 1}` : '下載原始 PDF';
            download.addEventListener('click', () => void whileBusy(download, () => downloadMarketReport(reportDocument.id))); actions.append(download);
            const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = group.reports.length > 1 ? '刪除此區段' : '刪除報告';
            remove.addEventListener('click', () => void whileBusy(remove, () => deleteMarketReport(reportDocument.id))); actions.append(remove); card.append(actions);
        }
        list.append(card);
    }
    applyFilters(); // words typed in the hero search before the list loaded apply as soon as it renders
}

async function loadMarketReports() {
    const status = document.getElementById('market-reports-status');
    const form = document.getElementById('market-report-upload') as HTMLFormElement | null;
    if (!status || !form) return;
    const headers = marketAuthHeaders();
    let owner = false;
    if (Object.keys(headers).length) {
        const auth = await fetch(astroApiPath('/api/market/auth-status'), { headers, cache: 'no-store' }).catch(() => null);
        owner = Boolean(auth?.ok);
    }
    form.hidden = !canUploadReports(Object.keys(headers).length > 0, owner);
    // The hero's upload link follows the same rule, so visitors are never sent to a form they cannot see.
    document.querySelectorAll<HTMLElement>('[data-report-owner-only]').forEach((item) => { item.hidden = form.hidden; });
    const response = await fetch(astroApiPath('/api/market/reports'), { headers, cache: 'no-store' }).catch(() => null);
    if (!response?.ok) { status.textContent = '報告列表暫時無法載入。'; return; }
    const payload = await response.json() as ReportClaimsPayload;
    const visibleReports = (payload.reports ?? []).filter(reportHasAnalyzableText);
    renderMarketReports(visibleReports);
    status.textContent = `${visibleReports.length} 份報告`;
}

async function downloadMarketReport(id: string) {
    const response = await fetch(astroApiPath(`/api/market/reports/${encodeURIComponent(id)}?download=true`), { headers: marketAuthHeaders() }).catch(() => null);
    if (!response?.ok) { window.alert('PDF 下載失敗，請確認登入身分。'); return; }
    const objectUrl = URL.createObjectURL(await response.blob());
    const anchor = document.createElement('a'); anchor.href = objectUrl; anchor.download = `${id}.pdf`; anchor.click(); URL.revokeObjectURL(objectUrl);
}

async function deleteMarketReport(id: string) {
    if (!window.confirm('確定刪除這份研究報告及其切塊與主張？')) return;
    const response = await fetch(astroApiPath(`/api/market/reports/${encodeURIComponent(id)}`), { method: 'DELETE', headers: marketAuthHeaders() }).catch(() => null);
    if (!response?.ok) { window.alert('刪除失敗。'); return; }
    await loadMarketReports();
}

function initMarketReports() {
    const form = document.getElementById('market-report-upload') as HTMLFormElement | null;
    if (!form || form.dataset.bound) return;
    form.dataset.bound = 'true';
    const fileInput = form.elements.namedItem('file') as HTMLInputElement;
    let uploadBatchSequence = 0;
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const files = Array.from(fileInput.files ?? []);
        const status = document.getElementById('market-report-upload-status');
        if (files.length === 0 || !status) return;
        const invalid = files.find(file => !reportFileAllowed(file.size, file.type, file.name));
        if (invalid) { status.textContent = `${invalid.name}：請選擇 40 MB 以下的 PDF。`; return; }
        const plans = planReportUploads(files, { title: '', publisher: '', publishedAt: '', visibility: 'public' });
        const batch = ++uploadBatchSequence;
        writeWait(status, `已開始傳送 ${plans.length} 份 PDF；擷取與主張狀態由後端管理。`);
        form.reset();
        const headers = new Headers(marketAuthHeaders());
        const results = await Promise.all(plans.map(async plan => {
            const data = new FormData();
            data.append('file', plan.file);
            data.append('title', plan.title);
            if (plan.publisher) data.append('publisher', plan.publisher);
            if (plan.publishedAt) data.append('published_at', plan.publishedAt);
            data.append('visibility', plan.visibility);
            const response = await fetch(astroApiPath('/api/market/reports'), { method: 'POST', headers, body: data }).catch(() => null);
            return Boolean(response?.ok);
        }));
        if (batch === uploadBatchSequence) {
            const accepted = results.filter(Boolean).length;
            const failed = results.length - accepted;
            status.textContent = `傳送完成：${accepted} 份已交由後端處理${failed ? `，${failed} 份傳送失敗` : ''}。`;
        }
        if (results.some(Boolean)) await loadMarketReports();
    });
    reportsLoader?.cancel();
    reportsLoader = lazyLoader(document.getElementById('market-reports'), () => { void loadMarketReports(); });
    _lazyLoaders.push(reportsLoader);
}

type PortfolioHistoryPoint = { date: string; valuedAt: string; totalAssets: number };

let tokenCosts: TokenCostPoint[] = [];

/** Daily token cost (Claude Code, Codex) for the second axis; the return line still draws when this is unavailable. */
async function loadTokenCosts() {
    const base = import.meta.env.PUBLIC_TYMB_URL;
    if (!base) return;
    try {
        const response = await fetch(`${base}/ai-usage/daily?days=400`, { headers: { Accept: 'application/json' } });
        if (response.ok) tokenCosts = tokenCostsFromDaily(await response.json());
    } catch { /* keep the return line without a cost line */ }
}

let researchReturnSequence = 0;
/** The founder's return over all accounts: one calculation for every signed-in reader, the founder included. */
async function loadResearchEconomics() {
    const svg = document.getElementById('research-economics-return-chart') as SVGSVGElement | null;
    const readout = document.getElementById('research-economics-return-readout') as HTMLOutputElement | null;
    const note = document.getElementById('research-economics-basis');
    if (!svg || !readout || !note) return;
    const sequence = ++researchReturnSequence;
    const zh = marketLocale() === 'zh-TW';
    const show = (signedIn: boolean) => {
        svg.style.display = signedIn ? '' : 'none'; readout.hidden = !signedIn;
        document.querySelector<HTMLElement>('.research-economics-cost-note')?.toggleAttribute('hidden', !signedIn);
    };
    const askForSignIn = () => { show(false); note.replaceChildren(invitation(document, zh ? '報酬率登入後可看。' : 'Sign in to see the return. ', zh, here())); };
    if (!hasMarketAuth()) { askForSignIn(); return; }
    show(true); note.replaceChildren();
    if (!svg.childElementCount) writeWait(readout, zh ? '載入中…' : 'Loading…', true);
    try {
        const [response] = await Promise.all([callWithSignIn(astroApiPath('/api/market/research-economics')), loadTokenCosts()]);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const { history, basis } = await response.json() as FounderReturn;
        if (sequence !== researchReturnSequence) return;
        renderResearchReturnChart(svg, readout, buildResearchEconomicsFromReturns(history ?? [], tokenCosts), zh ? 'zh' : 'en');
        note.textContent = returnNote(basis, zh);
    } catch (error) {
        if (sequence !== researchReturnSequence) return;
        if (error instanceof SignedOut) { askForSignIn(); return; }
        console.error('Portfolio return unavailable:', error);
        renderResearchReturnChart(svg, readout, [], zh ? 'zh' : 'en');
    }
}

export function renderPortfolioHistory(points: PortfolioHistoryPoint[]) {
    const svg = document.getElementById('portfolio-history-svg') as SVGSVGElement | null;
    const empty = document.getElementById('portfolio-history-empty');
    const status = document.getElementById('portfolio-history-status');
    if (!svg || !empty || !status) return;
    const allPoints = points;
    const dates = allPoints.map(point => point.date);
    const redraw = () => renderPortfolioHistory(allPoints);
    points = visibleRows(allPoints, point => point.date, chartView('portfolio-history', dates).window);
    svg.parentElement?.querySelector('.market-chart-controls')?.remove();
    svg.parentElement?.querySelector('.market-chart-readout')?.remove();
    if (svg.parentElement) addChartControls(svg.parentElement, 'portfolio-history', dates, redraw, marketLocale() === 'zh-TW');
    svg.onwheel = null;
    svg.replaceChildren();

    if (points.length === 0) {
        svg.classList.add('is-hidden');
        empty.hidden = false;
        empty.textContent = '目前還沒有每日總值紀錄。';
        status.textContent = '0 days';
        return;
    }

    empty.hidden = true;
    svg.classList.remove('is-hidden');
    status.textContent = `${points.length} ${points.length === 1 ? 'day' : 'days'}`;
    const ns = 'http://www.w3.org/2000/svg';
    const make = (tag: string, attrs: Record<string, string>) => {
        const node = document.createElementNS(ns, tag);
        Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
        return node;
    };
    bindChartZoom(svg, 'portfolio-history', dates, redraw);
    const width = 900;
    const height = 280;
    const pad = { top: 20, right: 28, bottom: 42, left: 92 };
    const values = points.map((point) => point.totalAssets);
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);
    const valueRange = maxValue - minValue || Math.max(maxValue * 0.05, 1);
    const low = minValue - valueRange * 0.12;
    const high = maxValue + valueRange * 0.12;
    const x = (index: number) => points.length === 1
        ? (pad.left + width - pad.right) / 2
        : pad.left + (index / (points.length - 1)) * (width - pad.left - pad.right);
    const y = (value: number) => pad.top + ((high - value) / (high - low)) * (height - pad.top - pad.bottom);
    const format = (value: number) => `NT$ ${formatNumber(value, 'count', { locale: marketLocale() })}`;
    const readout = document.createElement('div'); readout.className = 'market-chart-readout';
    readout.setAttribute('aria-live', 'polite');
    svg.parentElement?.append(readout);
    let active = points.length - 1;
    const show = (index: number) => { active = index; readout.textContent = `${points[index].date} · ${marketText('Total assets', '總資產')} ${format(points[index].totalAssets)}`; };
    show(active);
    svg.setAttribute('tabindex', '0');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', marketText('Portfolio total assets (TWD)', '投資組合總資產（新臺幣）'));
    svg.onpointermove = event => {
        const rect = svg.getBoundingClientRect();
        const fraction = ((event.clientX - rect.left) / Math.max(rect.width, 1) * width - pad.left) / (width - pad.left - pad.right);
        show(Math.max(0, Math.min(points.length - 1, Math.round(fraction * (points.length - 1)))));
    };
    svg.onpointerdown = svg.onpointermove;
    svg.onkeydown = event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        show(event.key === 'Home' ? 0 : event.key === 'End' ? points.length - 1 : Math.max(0, Math.min(points.length - 1, active + (event.key === 'ArrowLeft' ? -1 : 1))));
    };

    for (let tick = 0; tick < 4; tick += 1) {
        const value = low + ((high - low) * tick) / 3;
        const tickY = y(value);
        svg.append(make('line', { x1: String(pad.left), x2: String(width - pad.right), y1: String(tickY), y2: String(tickY), class: 'portfolio-history-gridline' }));
        const label = make('text', { x: String(pad.left - 10), y: String(tickY + 4), 'text-anchor': 'end', class: 'portfolio-history-axis-label' });
        label.textContent = compactNumber(value, 1);
        svg.append(label);
    }

    const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(index)} ${y(point.totalAssets)}`).join(' ');
    svg.append(make('path', { d: path, class: 'portfolio-history-line' }));
    points.forEach((point, index) => {
        const circle = make('circle', { cx: String(x(index)), cy: String(y(point.totalAssets)), r: '3.5', class: 'portfolio-history-point', tabindex: '0' });
        const date = dayText(point.date);
        const title = make('title', {});
        title.textContent = `${date} · ${format(point.totalAssets)}`;
        circle.append(title);
        circle.addEventListener('focus', () => show(index));
        circle.addEventListener('click', () => show(index));
        svg.append(circle);
    });

    [...new Set([0, points.length - 1])].forEach((index) => {
        const anchor = points.length === 1 ? 'middle' : index === 0 ? 'start' : 'end';
        const label = make('text', { x: String(x(index)), y: String(height - 12), 'text-anchor': anchor, class: 'portfolio-history-axis-label' });
        label.textContent = dayText(points[index].date);
        svg.append(label);
    });
}

async function fetchPortfolioHistory() {
    const status = document.getElementById('portfolio-history-status');
    if (!status) return;
    if (!hasMarketAuth()) {
        renderPortfolioHistory([]);
        status.textContent = 'Login';
        return;
    }
    try {
        const response = await fetch(astroApiPath('/api/market/history'), { headers: marketAuthHeaders() });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json() as { history?: PortfolioHistoryPoint[] };
        const history = Array.isArray(payload.history) ? payload.history : [];
        renderPortfolioHistory(history);
    } catch (error) {
        console.error('Error fetching daily portfolio history:', error);
        renderPortfolioHistory([]);
        status.textContent = 'Offline';
        const empty = document.getElementById('portfolio-history-empty');
        if (empty) empty.textContent = '每日總值紀錄暫時無法取得。';
    }
}

// 定義提示文字（全域常量）
const shadeDescriptions: Record<string, string> = {
    shade1: "Score 5 Strong",
    shade2: "Score 4 Sufficient",
    shade3: "Score 3 Understood",
    shade4: "Score 2 Applicable",
    shade5: "Score 1 Basic",
};

// 分數映射（全域常量）
const shadeScores: Record<string, number> = {
    shade1: 5,
    shade2: 4,
    shade3: 3,
    shade4: 2,
    shade5: 1,
};

// 全域 tooltip 元素（只創建一次）
let globalTooltip: HTMLElement | null = null;

function getOrCreateTooltip(): HTMLElement {
    if (globalTooltip && document.body.contains(globalTooltip)) {
        return globalTooltip;
    }
    
    globalTooltip = document.createElement("div");
    globalTooltip.id = "global-pill-tooltip";
    globalTooltip.style.position = "absolute";
    globalTooltip.style.padding = "5px 10px";
    globalTooltip.style.backgroundColor = "#333";
    globalTooltip.style.color = "#fff";
    globalTooltip.style.borderRadius = "4px";
    globalTooltip.style.fontSize = "12px";
    globalTooltip.style.display = "none";
    globalTooltip.style.zIndex = "1000";
    globalTooltip.style.pointerEvents = "none";
    document.body.appendChild(globalTooltip);
    return globalTooltip;
}

function initTooltips() {
    const tooltip = getOrCreateTooltip();

    // 計算每個類別的總分數
    function calculateCategoryScores() {
        const categories = document.querySelectorAll('.category');
        
        categories.forEach((category) => {
            const pills = category.querySelectorAll('.skill-pill');
            let totalScore = 0;
            
            pills.forEach((pill) => {
                const shadeClass = [...pill.classList].find((cls) => cls.startsWith("shade"));
                if (shadeClass && shadeScores[shadeClass]) {
                    totalScore += shadeScores[shadeClass];
                }
            });
            
            // 找到類別標題
            const title = category.querySelector('h5');
            if (title && !title.dataset.scoreAdded) {
                // 添加總分 - 改為小字格式（標記已添加避免重複）
                title.innerHTML = `${title.textContent} <sup style="font-size: 0.65em; color: #888; margin-left: 4px;">${totalScore}</sup>`;
                title.dataset.scoreAdded = 'true';
            }
        });
    }

    // 處理 hover 事件
    const pills = document.querySelectorAll<HTMLElement>(".pill");
    pills.forEach((pill) => {
        // 避免重複綁定事件
        if (pill.dataset.tooltipBound) return;
        pill.dataset.tooltipBound = 'true';

        let tooltipTextValue: string | null = null;
        if (pill.hasAttribute('data-explanation')) {
            tooltipTextValue = pill.getAttribute('data-explanation');
        } else {
            const shadeClass = [...pill.classList].find((cls) => cls.startsWith("shade"));
            if (shadeClass && shadeDescriptions[shadeClass]) {
                tooltipTextValue = shadeDescriptions[shadeClass];
            }
        }

        if (tooltipTextValue !== null) {
            const finalTooltipText = tooltipTextValue; // Ensures non-null string for closure
            // 滑鼠進入
            pill.addEventListener("mouseenter", (e) => {
                tooltip.textContent = finalTooltipText;
                tooltip.style.display = "block";
                const target = e.target as HTMLElement;
                const rect = target.getBoundingClientRect();
                tooltip.style.left = `${rect.left + window.scrollX}px`;
                tooltip.style.top = `${rect.top + window.scrollY - tooltip.offsetHeight - 5}px`;
            });

            // 滑鼠移動
            pill.addEventListener("mousemove", (e) => {
                tooltip.style.left = `${e.pageX}px`;
                tooltip.style.top = `${e.pageY - tooltip.offsetHeight - 5}px`;
            });

            // 滑鼠離開
            pill.addEventListener("mouseleave", () => {
                tooltip.style.display = "none";
            });
        }
    });

    // 計算並顯示分數
    calculateCategoryScores();
}

// 監聽 View Transitions 事件（支援客戶端導航）
document.addEventListener('astro:page-load', initTooltips);
// 備用：首次載入時也觸發
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTooltips);
} else {
    initTooltips();
}

// HEX to RGB 顏色轉換
function hexToRgb(hex: string): { r: number, g: number, b: number } {
    const bigint = parseInt(hex.slice(1), 16);
    return {
        r: (bigint >> 16) & 255,
        g: (bigint >> 8) & 255,
        b: bigint & 255,
    };
}

// RGB to HSL 顏色轉換
function rgbToHsl(r: number, g: number, b: number): { h: number, s: number, l: number } {
    r /= 255;
    g /= 255;
    b /= 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;

    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (delta !== 0) {
        s = delta / (1 - Math.abs(2 * l - 1));
        switch (max) {
            case r:
                h = ((g - b) / delta + (g < b ? 6 : 0)) % 6;
                break;
            case g:
                h = (b - r) / delta + 2;
                break;
            case b:
                h = (r - g) / delta + 4;
                break;
        }
        h *= 60;
    }

    return { h, s: s * 100, l: l * 100 };
}

// HSL to HEX 顏色轉換
function hslToHex(h: number, s: number, l: number): string {
    s /= 100;
    l /= 100;

    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = l - c / 2;

    let r = 0,
        g = 0,
        b = 0;

    if (h >= 0 && h < 60) {
        r = c;
        g = x;
        b = 0;
    } else if (h >= 60 && h < 120) {
        r = x;
        g = c;
        b = 0;
    } else if (h >= 120 && h < 180) {
        r = 0;
        g = c;
        b = x;
    } else if (h >= 180 && h < 240) {
        r = 0;
        g = x;
        b = c;
    } else if (h >= 240 && h < 300) {
        r = x;
        g = 0;
        b = c;
    } else if (h >= 300 && h < 360) {
        r = c;
        g = 0;
        b = x;
    }

    r = Math.round((r + m) * 255);
    g = Math.round((g + m) * 255);
    b = Math.round((b + m) * 255);

    return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

// 調整顏色的函數 (從原色到黑色漸層)
function adjustColorToBlack(hex: string, shadeLevel: number): { r: number, g: number, b: number } {
    const rgb = hexToRgb(hex);
    
    // 計算漸層比例 (shade1 = 0%, shade5 = 100%)
    const factor = (shadeLevel - 1) / 4;
    
    // 將顏色向黑色漸變
    return {
        r: Math.round(rgb.r * (1 - factor)),
        g: Math.round(rgb.g * (1 - factor)),
        b: Math.round(rgb.b * (1 - factor))
    };
}

// 將 RGB 顏色轉為 HEX 的輔助函數
function rgbToHex(rgb: string): string {
    const match = rgb.match(/\d+/g);
    if (!match) throw new Error('Invalid RGB color');
    const [r, g, b] = match.map(Number);
    return (
        '#' +
        ((1 << 24) + (r << 16) + (g << 8) + b)
            .toString(16)
            .slice(1)
            .toUpperCase()
    );
}

// 初始化 shade 與 pill 顏色
const applyShadesToPills = () => {
    const pills = document.querySelectorAll<HTMLElement>('.pill');

    pills.forEach((pill) => {
        // 避免重複處理
        if (pill.dataset.shadeApplied) return;
        
        const baseColor = getComputedStyle(pill).backgroundColor;
        const shadeClass = [...pill.classList].find((cls) => cls.startsWith('shade'));
        if (shadeClass) {
            const shadeLevel = parseInt(shadeClass.replace('shade', ''), 10);
            const adjustedColor = adjustColorToBlack(rgbToHex(baseColor), shadeLevel);
            pill.style.backgroundColor = `rgb(${adjustedColor.r}, ${adjustedColor.g}, ${adjustedColor.b})`;
            pill.dataset.shadeApplied = 'true';
        }
    });
}

// applyShadesToPills 已經在 initTooltips 中被間接處理，但確保也支援 View Transitions
document.addEventListener('astro:page-load', applyShadesToPills);

interface ErrorData {
    detail?: {
        message?: string;
    };
    message?: string;
}

// LeetCode API Integration
async function fetchLeetCodeStats() {
    const username = 'Vinskao';
    try {
        // 使用 Maya Sawa 代理 API 来绕过 CORS 限制
        // 生产环境：https://tymultiverse.cc/maya-sawa/proxy/leetcode-stats/{username}
        // 本地开发：http://localhost:8000/maya-sawa/proxy/leetcode-stats/{username}
        const response = await fetch(`/maya-sawa/proxy/leetcode-stats/${username}`);
        
        // Proxy/backend 5xx means the optional local Maya Sawa chain is unavailable.
        if (response.status >= 500) {
            serviceAvailabilityManager.block(SERVICE_KEYS.LEETCODE);
            return;
        }

        // 检查响应状态
        if (!response.ok) {
            const errorData: ErrorData | unknown = await response.json().catch(() => ({ detail: { message: `HTTP ${response.status}` } }));
            const msg = (errorData as ErrorData).detail?.message || (errorData as any)?.detail || `HTTP ${response.status}`;
            throw new Error(msg);
        }

        const data = await response.json();
        serviceAvailabilityManager.unblock(SERVICE_KEYS.LEETCODE);
        
        // Update the stats in the DOM with null checks
        const totalSolved = document.getElementById('total-solved');
        const easySolved = document.getElementById('easy-solved');
        const mediumSolved = document.getElementById('medium-solved');
        const hardSolved = document.getElementById('hard-solved');
        
        const totalProgress = document.getElementById('total-progress');
        const easyProgress = document.getElementById('easy-progress');
        const mediumProgress = document.getElementById('medium-progress');
        const hardProgress = document.getElementById('hard-progress');
        
        if (totalSolved) totalSolved.textContent = data.totalSolved;
        if (easySolved) easySolved.textContent = data.easySolved;
        if (mediumSolved) mediumSolved.textContent = data.mediumSolved;
        if (hardSolved) hardSolved.textContent = data.hardSolved;
        
        // Update progress bars
        if (totalProgress) totalProgress.style.width = `${(data.totalSolved / 2000) * 100}%`;
        if (easyProgress) easyProgress.style.width = `${(data.easySolved / 1000) * 100}%`;
        if (mediumProgress) mediumProgress.style.width = `${(data.mediumSolved / 800) * 100}%`;
        if (hardProgress) hardProgress.style.width = `${(data.hardSolved / 200) * 100}%`;
        
        // Add some animation
        const cards = document.querySelectorAll<HTMLElement>('.leetcode-card');
        cards.forEach((card, index) => {
            card.style.opacity = '0';
            card.style.transform = 'translateY(20px)';
            setTimeout(() => {
                card.style.transition = 'all 0.5s ease';
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            }, index * 200);
        });
    } catch (error: any) {
        console.error('Error fetching LeetCode stats:', error);
        const leetcodeStats = document.getElementById('leetcode-stats');
        if (leetcodeStats) {
            // 使用后端返回的友好错误信息，或使用默认消息
            let errorMessage = error.message || marketText('Failed to load LeetCode stats', 'LeetCode 統計載入失敗');
            
            // 为常见错误提供更友好的消息
            if (errorMessage.includes('temporarily unavailable')) {
                errorMessage = '⏱️ ' + errorMessage;
            } else if (errorMessage.includes('timed out')) {
                errorMessage = '⏰ ' + errorMessage;
            } else if (!errorMessage.includes('LeetCode')) {
                errorMessage = `${marketText('Failed to load LeetCode stats', 'LeetCode 統計載入失敗')}: ${errorMessage}`;
            }
            
            leetcodeStats.innerHTML = `
                <div style="text-align: center; padding: 2rem;">
                    <p style="color: var(--gray-300); margin-bottom: 0.5rem;">${errorMessage}</p>
                    <button onclick="location.reload()" style="margin-top: 1rem; padding: 0.5rem 1rem; background: var(--accent-regular); color: white; border: none; border-radius: 4px; cursor: pointer;">
                        Retry
                    </button>
                </div>
            `;
        }
    }
}

interface TxfQuote {
    symbol: string;
    underlyingCode?: string;
    quoteSource?: string;
    availability?: string;
    deliveryMonth?: string;
    close: number;
    open: number;
    high: number;
    low: number;
    change: number;
    changePercent: number;
    volume: number;
    volumeShares?: number | null;
    timestamp?: string;
    fetchedAt?: string;
}

interface MarketUsage {
    connections: number;
    bytes: number;
    limitBytes: number;
    remainingBytes: number;
    usedMb: number;
    limitMb: number;
    remainingMb: number;
    fetchedAt: string;
    source: string;
}

const TXF_QUOTE_CACHE_KEY = 'market:txf-quote';
const MARKET_USAGE_CACHE_KEY = 'market:usage';
const PORTFOLIO_CACHE_KEY = 'market:portfolio';

const astroApiPath = (path: string) => {
    const base = import.meta.env.BASE_URL || '/';
    return `${base.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
};

// Usage refreshes server-side every ~10 min; treat data older than this as stale.
const MARKET_USAGE_STALE_MS = 30 * 60 * 1000;

/**
 * Returns true only when `fetchedAt` is missing/invalid or older than maxAgeMs.
 * Used so a reachable-but-unauthorised (HTTP 401) request that falls back to a
 * recent cached snapshot is NOT mislabelled "Offline" — only genuinely old or
 * absent data is. */
function isDataStale(fetchedAt: string | undefined, maxAgeMs: number): boolean {
    if (!fetchedAt) return true;
    const ts = new Date(fetchedAt).getTime();
    if (!Number.isFinite(ts)) return true;
    return Date.now() - ts > maxAgeMs;
}
const LEGACY_STOCK_NAMES: Record<string, string> = {
    '1785': '光洋科',
    '2313': '華通',
    '2327': '國巨*',
    '2344': '華邦電',
    '2368': '金像電',
    '2375': '凱美',
    '2408': '南亞科',
    '2472': '立隆電',
    '2478': '大毅',
    '2492': '華新科',
    '3008': '大立光',
    '3026': '禾伸堂',
    '3044': '健鼎',
    '3081': '聯亞',
    '3357': '臺慶科',
    '6173': '信昌電',
    '6213': '聯茂',
    '6274': '台燿',
    '6285': '啟碁',
    '6531': '愛普*',
};

function readCachedMarketData<T>(key: string): T | null {
    try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return null;
        const value = JSON.parse(raw) as T;
        if (key === PORTFOLIO_CACHE_KEY) {
            const portfolio = value as Portfolio;
            let migrated = false;
            portfolio.positions?.forEach((position) => {
                if (!position.name && LEGACY_STOCK_NAMES[position.code]) {
                    position.name = LEGACY_STOCK_NAMES[position.code];
                    migrated = true;
                }
            });
            if (migrated) {
                window.localStorage.setItem(key, JSON.stringify(portfolio));
            }
        }
        return value;
    } catch (error) {
        console.warn(`Failed to read cached market data for ${key}:`, error);
        return null;
    }
}

function writeCachedMarketData<T>(key: string, value: T) {
    try {
        window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        console.warn(`Failed to cache market data for ${key}:`, error);
    }
}

function marketAuthHeaders(): HeadersInit {
    // #4: token 不再從 URL 取，一律從 localStorage（canonical 來源）
    const token = window.localStorage.getItem('token')
        || window.localStorage.getItem('accessToken');
    return token ? { Authorization: `Bearer ${token}` } : {};
}

function hasMarketAuth(): boolean {
    return Object.keys(marketAuthHeaders()).length > 0;
}

function clearPortfolioCache() {
    try {
        window.localStorage.removeItem(PORTFOLIO_CACHE_KEY);
    } catch (error) {
        console.warn('Failed to clear portfolio cache:', error);
    }
}

function adminOnlyMessage(): string {
    return (window as any).AppLang?.get?.() === 'zh'
        ? '此功能僅供管理員使用，請聯繫管理員。'
        : 'This feature is available to administrators. Please contact an administrator.';
}

function showAdminOnly(section: HTMLElement, statusId: string, messageId: string) {
    section.classList.remove('is-offline');
    const status = document.getElementById(statusId);
    if (status) status.textContent = '403';
    const message = document.getElementById(messageId);
    if (message) {
        message.textContent = adminOnlyMessage();
        message.hidden = false;
    }
}

function renderTxfQuote(quote: TxfQuote, offline = false) {
    const section = document.getElementById('txf-quote-section');
    if (!section) return;

    const formatNumber = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 2 });
    const setText = (id: string, value: string) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    };

    section.classList.toggle('is-offline', offline);
    setText('txf-price', formatNumber(quote.close));
    setText('txf-change', `${quote.change > 0 ? '+' : ''}${formatNumber(quote.change)} (${quote.changePercent > 0 ? '+' : ''}${quote.changePercent.toFixed(2)}%)`);
    setText('txf-market-status', offline ? marketText('Offline', '離線') : marketText('Last price', '最後價格'));
    const quoteTime = quote.timestamp || quote.fetchedAt;
    setText(
        'txf-updated',
        quoteTime
            ? momentText(quoteTime)
            : marketText('Quote time unavailable', '報價時間不明'),
    );

    const change = document.getElementById('txf-change');
    change?.classList.toggle('up', quote.change > 0);
    change?.classList.toggle('down', quote.change < 0);
}

function renderMarketUsage(usage: MarketUsage, offline = false) {
    const section = document.getElementById('market-usage-section');
    if (!section) return;

    const setText = (id: string, value: string) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    };

    section.classList.toggle('is-offline', offline);
    const accessMessage = document.getElementById('market-usage-access-message');
    if (accessMessage) accessMessage.hidden = true;
    setText('market-usage-used', `${usage.usedMb.toFixed(1)} MB`);
    setText('market-usage-limit', `/ ${usage.limitMb.toFixed(0)} MB`);
    setText('market-usage-remaining', `${usage.remainingMb.toFixed(1)} MB`);
    setText('market-usage-connections', usage.connections.toString());
    setText('market-usage-updated', clockText(usage.fetchedAt));
    // source intentionally hidden
    setText('market-usage-status', offline ? 'Offline' : '10m');

    const progress = document.getElementById('market-usage-progress-bar');
    if (progress) {
        const usedRatio = usage.limitBytes > 0 ? Math.min((usage.bytes / usage.limitBytes) * 100, 100) : 0;
        progress.style.width = `${usedRatio}%`;
    }
}

function prettifyFormula(formula: string): string {
    // "(A + B + C) / (D + E + F)"  →  vertical fraction
    const formatGroup = (group: string): string => {
        const inner = group.trim().replace(/^\(|\)$/g, '').trim();
        const terms = inner.split(/\s*\+\s*/);
        if (terms.length <= 1) return group.trim();
        const [first, ...rest] = terms;
        return `( ${first}\n` + rest.map((t) => `+ ${t}`).join('\n') + ' )';
    };

    const parts = formula.split(' / ');
    if (parts.length === 2) {
        return `${formatGroup(parts[0])}\n÷\n${formatGroup(parts[1])}`;
    }
    return formula;
}

function renderPortfolio(portfolio: Portfolio, offline = false) {
    portfolio = taiwanPortfolio(portfolio);
    const positioning = {
        cashPercentage: portfolio.cashPercentage,
        leverageRatio: portfolio.leverageRatio,
        regions: portfolio.regions,
    };
    (window as any).__marketPortfolioPositioning = positioning;
    window.dispatchEvent(new CustomEvent('market:portfolio-positioning', { detail: positioning }));
    const section = document.getElementById('portfolio-section');
    if (!section) return;

    const currency = (value: number) => `NT$ ${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
    const setSummaryTooltip = (valueId: string, tooltipId: string, formula: string | null | undefined) => {
        const valueEl = document.getElementById(valueId);
        const tooltipEl = document.getElementById(tooltipId);
        if (!valueEl || !tooltipEl) return;
        const content = formula?.trim() || 'Unavailable';
        tooltipEl.textContent = content;
        valueEl.setAttribute('aria-label', `${valueEl.textContent || ''}. Formula: ${content}`);
    };

    section.classList.toggle('is-offline', offline);
    const accessMessage = document.getElementById('portfolio-access-message');
    if (accessMessage) accessMessage.hidden = true;
    document.getElementById('portfolio-status')!.textContent = offline ? 'Offline' : '1h';
    document.getElementById('portfolio-cash')!.textContent = portfolio.cashBalance === null
        ? 'Unavailable'
        : currency(portfolio.cashBalance);
    document.getElementById('portfolio-total')!.textContent = portfolio.totalAssetsEstimated === null
        ? currency(portfolio.totalPositionExposure)
        : currency(portfolio.totalAssetsEstimated);
    document.getElementById('portfolio-updated')!.textContent = `${momentText(portfolio.fetchedAt)} · ${portfolio.valuationNote}`;
    const totalPnl = portfolio.totalPnl ?? portfolio.positions.reduce((sum, position) => sum + position.pnl, 0);
    document.getElementById('portfolio-pnl')!.textContent = currency(totalPnl);
    document.getElementById('portfolio-pnl')!.className = totalPnl >= 0 ? 'up' : 'down';
    const leverage = document.getElementById('portfolio-leverage');
    if (leverage) {
        const totalLev = portfolio.regions?.total?.leverage ?? portfolio.leverageRatio;
        leverage.textContent = totalLev === null || totalLev === undefined
            ? 'Unavailable'
            : `${totalLev.toFixed(2)}x`;
    }
    setSummaryTooltip('portfolio-cash', 'portfolio-cash-tooltip', portfolio.summaryFormulas?.cashBalance);
    setSummaryTooltip('portfolio-total', 'portfolio-total-tooltip', portfolio.summaryFormulas?.totalAssetsEstimated);
    const futPos = portfolio.futuresPositions ?? portfolio.positions.filter((p) => p.productType === 'futures');
    const secPos = portfolio.positions.filter((p) => p.productType !== 'futures');
    const secPnl = secPos.reduce((s, p) => s + p.pnl, 0);
    const futPnl = futPos.reduce((s, p) => s + p.pnl, 0);
    const nbCurrency = (value: number) => {
        const sign = value > 0 ? '+' : value < 0 ? '-' : '';
        const amount = Math.abs(value).toLocaleString(undefined, { maximumFractionDigits: 0 });
        return `${sign}NT$ ${amount}`;
    };
    // Crypto P/L covers only coins with a known purchase cost (not deposits or Earn rewards).
    const cryptoPnl = portfolio.binance?.twd.unrealizedPnl;
    setSummaryTooltip('portfolio-pnl', 'portfolio-pnl-tooltip',
        `${marketText('Securities', '證券')}  ${nbCurrency(secPnl)}\n+ ${marketText('Futures', '期貨')}  ${nbCurrency(futPnl)}`
        + (typeof cryptoPnl === 'number' ? `\n+ ${marketText('Crypto (known cost)', '加密貨幣（有成本者）')}  ${nbCurrency(cryptoPnl)}` : '')
    );
    // Region split sub-lines (台 Taiwan · 外 Overseas) under Cash / Total / Leverage.
    const regions = portfolio.regions;
    const hasOverseas = hasOverseasRegion(regions);

    // 合併槓桿的後端公式與台灣單區公式不同；tooltip 和小字都必須跟目前顯示值一致。
    const combinedLeverageFormula = hasOverseas && portfolio.ibkr && portfolio.totalAssetsEstimated
        ? `(${Math.round(portfolio.totalPositionExposure).toLocaleString()} + IBKR ${Math.round(portfolio.ibkr.twd.netPositionValue ?? portfolio.ibkr.twd.grossPositionValue).toLocaleString()}) / ${Math.round(portfolio.totalAssetsEstimated).toLocaleString()}`
        : portfolio.summaryFormulas?.leverageRatio;
    setSummaryTooltip('portfolio-leverage', 'portfolio-leverage-tooltip',
        combinedLeverageFormula ? prettifyFormula(combinedLeverageFormula) : undefined);

    const leverageFormulaNote = document.getElementById('portfolio-leverage-formula');
    const leverageLabel = document.getElementById('portfolio-leverage-label');
    const lang = (window as any).AppLang?.get?.() === 'zh' ? 'zh' : 'en';
    if (leverageFormulaNote) {
        const key = hasOverseas ? 'leverageFormulaCombined' : 'leverageFormulaTaiwan';
        const copy = i18nData.home[key];
        leverageFormulaNote.dataset.i18n = `home.${key}`;
        leverageFormulaNote.textContent = copy[lang];
    }
    if (leverageLabel) {
        const key = hasOverseas ? 'portfolioLeverageCombined' : 'portfolioLeverageTaiwan';
        const copy = i18nData.home[key];
        leverageLabel.dataset.i18n = `home.${key}`;
        leverageLabel.textContent = copy[lang];
    }
    const cur0 = (v: number | null) => v === null ? '—' : currency(v);
    const lev = (v: number | null) => v === null || v === undefined ? '—' : `${v.toFixed(2)}x`;
    const setSplit = (id: string, field: 'cash' | 'totalAssets') => {
        const el = document.getElementById(id);
        if (!el) return;
        const text = regionSplit(regions, field, marketLocale() === 'zh-TW' ? 'zh' : 'en', cur0);
        el.textContent = text ?? '';
        el.hidden = text === null;
    };
    setSplit('portfolio-cash-split', 'cash');
    setSplit('portfolio-total-split', 'totalAssets');
    const leverageSplit = document.getElementById('portfolio-leverage-split');
    const taiwanLeverage = document.getElementById('portfolio-leverage-taiwan');
    const overseasLeverage = document.getElementById('portfolio-leverage-overseas');
    if (leverageSplit && regions && hasOverseas) {
        if (taiwanLeverage) taiwanLeverage.textContent = lev(regions.taiwan.leverage);
        if (overseasLeverage) overseasLeverage.textContent = lev(regions.overseas.leverage);
        leverageSplit.hidden = false;
    } else if (leverageSplit) {
        leverageSplit.hidden = true;
    }
    showPortfolioBeta(portfolio.beta);
    renderPortfolioAllocation(portfolio);
}

function resetPortfolioDisplay(message = '登入後才能查看帳戶資產') {
    (window as any).__marketPortfolioPositioning = null;
    window.dispatchEvent(new CustomEvent('market:portfolio-positioning', { detail: null }));
    const section = document.getElementById('portfolio-section');
    if (!section) return;

    section.classList.remove('is-offline');
    const setText = (id: string, value: string) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    };

    setText('portfolio-status', 'Login');
    setText('portfolio-cash', '--');
    setText('portfolio-total', '--');
    setText('portfolio-pnl', '--');
    setText('portfolio-leverage', '--');
    showPortfolioBeta(null);
    ['portfolio-cash-split', 'portfolio-total-split'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) { el.textContent = ''; (el as HTMLElement).hidden = true; }
    });
    const leverageSplit = document.getElementById('portfolio-leverage-split');
    if (leverageSplit) leverageSplit.hidden = true;
    setText('portfolio-leverage-taiwan', '--');
    setText('portfolio-leverage-overseas', '--');
    setText('portfolio-position-count', '--');
    setText('portfolio-futures-count', '--');
    setText('portfolio-combined-count', '--');
    setText('portfolio-securities-value', '--');
    setText('portfolio-futures-equity', '--');
    setText('portfolio-updated', message);

    document.getElementById('portfolio-pnl')?.classList.remove('up', 'down');
    document.querySelectorAll('.portfolio-summary-tooltip').forEach((tooltip) => {
        tooltip.textContent = '';
        tooltip.classList.remove('is-visible');
    });
    const accessMessage = document.getElementById('portfolio-access-message');
    if (accessMessage) {
        accessMessage.textContent = '';
        accessMessage.hidden = true;
    }
    [
        'portfolio-donut-svg', 'portfolio-futures-donut-svg', 'portfolio-overseas-donut-svg',
        'portfolio-combined-tw-donut-svg', 'portfolio-combined-os-donut-svg', 'portfolio-combined-donut-svg',
    ].forEach((id) => {
        const svg = document.getElementById(id);
        if (svg) svg.innerHTML = '<circle class="portfolio-donut-track" cx="60" cy="60" r="46"></circle>';
    });
    [
        'portfolio-tooltip', 'portfolio-futures-tooltip', 'portfolio-overseas-tooltip',
        'portfolio-combined-tw-tooltip', 'portfolio-combined-os-tooltip', 'portfolio-combined-tooltip',
    ].forEach((id) => {
        document.getElementById(id)?.classList.remove('is-visible');
    });
    ['portfolio-overseas-count', 'portfolio-combined-tw-count', 'portfolio-combined-os-count'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = '--';
    });
    const overseasValue = document.getElementById('portfolio-overseas-value');
    if (overseasValue) overseasValue.textContent = '--';
    ['portfolio-overseas-section', 'portfolio-combined-os-wrap'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) (el as HTMLElement).hidden = true;
    });
}


type OverseasMeta = {
    name: string;
    assetClass: string;
    currency: string;
    quantity: number;
    averagePrice: number;
    lastPrice: number;
    marketValueNative: number;
    pnlNative: number;
    pnlTwd: number;
};
type DonutSlice = {
    key: string;
    code: string;
    value: number;
    position: PortfolioPosition | null;
    isFutures?: boolean;
    isOverseas?: boolean;
    overseas?: OverseasMeta;
};

function getAllocationValue(position: PortfolioPosition): number {
    return Math.abs(position.allocationValue ?? position.marketValue);
}

function buildPnlColorFns(profitableSlices: DonutSlice[], losingSlices: DonutSlice[]) {
    const maxProfitPnl = Math.max(...profitableSlices.map((s) => Math.abs(s.position?.pnl ?? 0)), 1);
    const maxLossPnl   = Math.max(...losingSlices.map((s)   => Math.abs(s.position?.pnl ?? 0)), 1);

    // Bigger absolute P/L → darker (lower lightness); near-zero → lighter
    const absLightness = (absPnl: number, maxPnl: number) => 76 - (absPnl / maxPnl) * 42;

    return (slice: DonutSlice) => {
        const position = slice.position;
        if (!position) return '#8b95a5';
        const l = position.pnl >= 0
            ? absLightness(Math.abs(position.pnl), maxProfitPnl)
            : absLightness(Math.abs(position.pnl), maxLossPnl);
        return position.pnl >= 0
            ? `hsl(4 78% ${l.toFixed(1)}%)`
            : `hsl(154 62% ${l.toFixed(1)}%)`;
    };
}

function renderDonut(
    svgEl: HTMLElement,
    tooltipEl: HTMLElement,
    countEl: HTMLElement | null,
    slices: DonutSlice[],
    total: number,
    colorFn: (slice: DonutSlice) => string,
    currency: (v: number) => string,
    ariaLabel: string,
) {
    if (countEl) countEl.textContent = String(slices.filter((s) => s.position).length);
    svgEl.setAttribute('aria-label', ariaLabel);
    svgEl.innerHTML = '<circle class="portfolio-donut-track" cx="60" cy="60" r="46"></circle>';
    let cursor = 0;
    const circumference = 2 * Math.PI * 46;

    const showTip = (slice: DonutSlice, pct: number) => {
        const pos = slice.position;
        if (!pos) {
            tooltipEl.innerHTML = `<strong>${marketText('Cash', '現金')} · ${pct.toFixed(2)}%</strong><span>${currency(slice.value)}</span>`;
        } else if (slice.isOverseas && slice.overseas) {
            const o = slice.overseas;
            const nativeFmt = (v: number) => v.toLocaleString(undefined, { maximumFractionDigits: 0 });
            tooltipEl.innerHTML = `<strong>${o.name || slice.code}</strong>
               <small>${slice.code} · ${o.assetClass} · ${pct.toFixed(2)}%</small>
               <span>${marketText('Qty', '數量')} ${o.quantity} · ${marketText('Cost', '成本')} ${nativeFmt(o.averagePrice)} · ${marketText('Last', '現價')} ${nativeFmt(o.lastPrice)}</span>
               <span>${marketText('Value', '市值')} ${o.currency} ${nativeFmt(o.marketValueNative)} · ${currency(slice.value)}</span>
               <b class="${o.pnlTwd > 0 ? 'up' : o.pnlTwd < 0 ? 'down' : ''}">${marketText('P/L', '損益')} ${o.pnlTwd > 0 ? '+' : ''}${currency(o.pnlTwd)}</b>`;
        } else if (slice.isFutures) {
            tooltipEl.innerHTML = `<strong>${pos.name || pos.code}</strong>
               <small>${pos.code} · ${pct.toFixed(2)}%</small>
               <span>${pos.direction} · ${marketText('Net', '淨口數')} ${pos.signedQuantity > 0 ? '+' : ''}${pos.signedQuantity}</span>
               <span>${marketText('Cost', '成本')} ${pos.averagePrice.toLocaleString()} · ${marketText('Last', '現價')} ${pos.lastPrice.toLocaleString()}</span>
               <span>${marketText('Exposure', '分子')} ${currency(slice.value)} / ${marketText('Total', '分母')} ${currency(total)}</span>
               <b class="${pos.pnl > 0 ? 'up' : pos.pnl < 0 ? 'down' : ''}">${marketText('P/L', '損益')} ${pos.pnl > 0 ? '+' : ''}${currency(pos.pnl)}</b>`;
        } else {
            tooltipEl.innerHTML = `<strong>${pos.name || pos.code}</strong>
               <small>${pos.code} · ${pct.toFixed(2)}%</small>
               <span>${pos.quantity} ${marketText('shares', '股')} · ${marketText('Prev. day', '昨日')} ${pos.ydQuantity ?? 0}</span>
               <span>${marketText('Cost', '成本')} ${pos.averagePrice.toLocaleString()} · ${marketText('Last', '現價')} ${pos.lastPrice.toLocaleString()}</span>
               <span>Value ${currency(pos.marketValue)}</span>
               <b class="${pos.pnl > 0 ? 'up' : pos.pnl < 0 ? 'down' : ''}">${marketText('P/L', '損益')} ${pos.pnl > 0 ? '+' : ''}${currency(pos.pnl)}</b>`;
        }
        tooltipEl.classList.add('is-visible');
    };

    slices.forEach((slice) => {
        const pct = total > 0 ? (slice.value / total) * 100 : 0;
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('class', 'portfolio-donut-slice');
        circle.setAttribute('cx', '60');
        circle.setAttribute('cy', '60');
        circle.setAttribute('r', '46');
        circle.setAttribute('stroke', colorFn(slice));
        circle.setAttribute('stroke-dasharray', `${circumference * pct / 100} ${circumference}`);
        circle.setAttribute('stroke-dashoffset', `${-circumference * cursor / 100}`);
        circle.setAttribute('tabindex', '0');
        circle.setAttribute('role', 'button');
        circle.setAttribute('aria-label', `${slice.code}, ${pct.toFixed(2)} percent`);
        circle.addEventListener('pointerenter', () => showTip(slice, pct));
        circle.addEventListener('focus', () => showTip(slice, pct));
        circle.addEventListener('click', () => showTip(slice, pct));
        circle.addEventListener('pointerleave', () => tooltipEl.classList.remove('is-visible'));
        circle.addEventListener('blur', () => tooltipEl.classList.remove('is-visible'));
        svgEl.appendChild(circle);
        cursor += pct;
    });
}

function renderPortfolioAllocation(portfolio: Portfolio) {
    const currency = (value: number) => `NT$ ${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
    const stockPositions = portfolio.stockPositions ?? portfolio.positions.filter((p) => p.productType === 'stock');
    const futuresPositions = portfolio.futuresPositions ?? portfolio.positions.filter((p) => p.productType === 'futures');

    // Build stock slices
    const profitableStock: DonutSlice[] = stockPositions
        .filter((p) => p.pnl >= 0 && getAllocationValue(p) > 0)
        .map((p, index) => ({ key: `stock:profit:${p.code}:${index}`, code: p.code, value: getAllocationValue(p), position: p }))
        .sort((a, b) => Math.abs(b.position!.pnl) - Math.abs(a.position!.pnl));
    const losingStock: DonutSlice[] = stockPositions
        .filter((p) => p.pnl < 0 && getAllocationValue(p) > 0)
        .map((p, index) => ({ key: `stock:loss:${p.code}:${index}`, code: p.code, value: getAllocationValue(p), position: p }))
        .sort((a, b) => Math.abs(a.position!.pnl) - Math.abs(b.position!.pnl));
    const stockSlices: DonutSlice[] = [...profitableStock, ...losingStock];
    const stockTotal = stockSlices.reduce((sum, slice) => sum + slice.value, 0);

    // Build futures slices
    const profitableFut: DonutSlice[] = futuresPositions
        .map((p, index) => ({ key: `futures:${p.code}:${index}`, code: p.code, value: getAllocationValue(p), position: p, isFutures: true }))
        .filter((slice) => slice.position!.pnl >= 0 && slice.value > 0)
        .sort((a, b) => Math.abs(b.position!.pnl) - Math.abs(a.position!.pnl));
    const losingFut: DonutSlice[] = futuresPositions
        .map((p, index) => ({ key: `futures:${p.code}:${index}`, code: p.code, value: getAllocationValue(p), position: p, isFutures: true }))
        .filter((slice) => slice.position!.pnl < 0 && slice.value > 0)
        .sort((a, b) => Math.abs(a.position!.pnl) - Math.abs(b.position!.pnl));
    const futuresSlices: DonutSlice[] = [...profitableFut, ...losingFut];

    // Build 海外 (IBKR) slices, converted to NT$. The merge already folded IBKR
    // cash into portfolio.cashBalance, so recover the Taiwan-only cash here.
    const ibkrCashTwd = portfolio.ibkr?.twd.cashBalance ?? 0;
    const overseasPositions = portfolio.ibkr?.positions ?? [];
    const toOverseasSlice = (p: NonNullable<Portfolio['ibkr']>['positions'][number], index: number): DonutSlice => ({
        key: `os:${p.code}:${index}`,
        code: p.code,
        value: Math.abs(p.marketValueTwd),
        position: { pnl: p.pnlTwd } as PortfolioPosition, // only .pnl is read (color)
        isOverseas: true,
        overseas: {
            name: p.name,
            assetClass: p.assetClass,
            currency: p.currency,
            quantity: p.quantity,
            averagePrice: p.averagePrice,
            lastPrice: p.lastPrice,
            marketValueNative: p.marketValue,
            pnlNative: p.pnl,
            pnlTwd: p.pnlTwd,
        },
    });
    const profitableOs: DonutSlice[] = overseasPositions
        .filter((p) => p.pnlTwd >= 0 && Math.abs(p.marketValueTwd) > 0)
        .map(toOverseasSlice)
        .sort((a, b) => Math.abs(b.position!.pnl) - Math.abs(a.position!.pnl));
    const losingOs: DonutSlice[] = overseasPositions
        .filter((p) => p.pnlTwd < 0 && Math.abs(p.marketValueTwd) > 0)
        .map(toOverseasSlice)
        .sort((a, b) => Math.abs(a.position!.pnl) - Math.abs(b.position!.pnl));
    const overseasSlices: DonutSlice[] = [...profitableOs, ...losingOs];
    const overseasTotal = overseasSlices.reduce((s, sl) => s + sl.value, 0);

    const twCash = Math.max((portfolio.cashBalance ?? 0) - ibkrCashTwd, 0);
    const twCashSlices: DonutSlice[] = twCash > 0
        ? [{ key: 'tw-cash', code: 'Cash', value: twCash, position: null }]
        : [];
    const osCashSlices: DonutSlice[] = ibkrCashTwd > 0
        ? [{ key: 'os-cash', code: 'Cash', value: ibkrCashTwd, position: null }]
        : [];

    // Combined views: 台灣 / 海外 / 全部
    const twCombinedSlices: DonutSlice[] = [...twCashSlices, ...stockSlices, ...futuresSlices];
    const osCombinedSlices: DonutSlice[] = [...osCashSlices, ...overseasSlices];
    const allCombinedSlices: DonutSlice[] = [...twCombinedSlices, ...osCombinedSlices];
    const sumValues = (slices: DonutSlice[]) => slices.reduce((s, sl) => s + sl.value, 0);

    // Shared P/L color function across all donut views (all values are NT$).
    const colorFn = buildPnlColorFns(
        [...profitableStock, ...profitableFut, ...profitableOs],
        [...losingStock, ...losingFut, ...losingOs],
    );

    const drawDonut = (svgId: string, tipId: string, countId: string | null, slices: DonutSlice[], total: number, aria: string) => {
        const svg = document.getElementById(svgId);
        const tip = document.getElementById(tipId);
        const count = countId ? document.getElementById(countId) : null;
        if (svg && tip) renderDonut(svg, tip, count, slices, total, colorFn, currency, aria);
    };

    // 台灣 Securities donut
    drawDonut('portfolio-donut-svg', 'portfolio-tooltip', 'portfolio-position-count', stockSlices, stockTotal, `${stockPositions.length} stock positions`);
    const securitiesValueEl = document.getElementById('portfolio-securities-value');
    if (securitiesValueEl) securitiesValueEl.textContent = currency(portfolio.stockMarketValue ?? stockTotal);

    // 台灣 Futures donut
    const futuresTotal = sumValues(futuresSlices);
    drawDonut('portfolio-futures-donut-svg', 'portfolio-futures-tooltip', 'portfolio-futures-count', futuresSlices, futuresTotal, `${futuresPositions.length} futures positions`);
    const futuresEquityEl = document.getElementById('portfolio-futures-equity');
    if (futuresEquityEl) {
        const eq = portfolio.futuresEquity ?? portfolio.futuresSummary?.equity;
        futuresEquityEl.textContent = eq !== undefined ? currency(eq) : '--';
    }

    // 海外 (IBKR) donut — hide the whole region when there are no overseas holdings
    const hasOverseas = overseasSlices.length > 0 || ibkrCashTwd > 0;
    const overseasSection = document.getElementById('portfolio-overseas-section');
    const overseasCombinedWrap = document.getElementById('portfolio-combined-os-wrap');
    if (overseasSection) overseasSection.hidden = !hasOverseas;
    if (overseasCombinedWrap) overseasCombinedWrap.hidden = !hasOverseas;
    if (hasOverseas) {
        drawDonut('portfolio-overseas-donut-svg', 'portfolio-overseas-tooltip', 'portfolio-overseas-count', overseasSlices, overseasTotal, `${overseasSlices.length} overseas positions`);
        const overseasValueEl = document.getElementById('portfolio-overseas-value');
        if (overseasValueEl) overseasValueEl.textContent = currency(portfolio.ibkr?.twd.netLiquidation ?? overseasTotal);
        drawDonut('portfolio-combined-os-donut-svg', 'portfolio-combined-os-tooltip', 'portfolio-combined-os-count', osCombinedSlices, sumValues(osCombinedSlices), `${osCombinedSlices.length} overseas combined`);
    }

    // Combined 台灣
    drawDonut('portfolio-combined-tw-donut-svg', 'portfolio-combined-tw-tooltip', 'portfolio-combined-tw-count', twCombinedSlices, sumValues(twCombinedSlices), `${twCombinedSlices.length} Taiwan combined`);

    // Combined 全部
    const combinedCount = document.getElementById('portfolio-combined-count');
    if (combinedCount) combinedCount.textContent = String(stockPositions.length + futuresPositions.length + overseasSlices.length);
    drawDonut('portfolio-combined-donut-svg', 'portfolio-combined-tooltip', null, allCombinedSlices, sumValues(allCombinedSlices), `${allCombinedSlices.length} total positions`);
}

async function fetchTxfQuote() {
    const section = document.getElementById('txf-quote-section');
    if (!section) return;
    const cachedQuote = readCachedMarketData<TxfQuote>(TXF_QUOTE_CACHE_KEY);
    const showOffline = () => {
        if (cachedQuote) {
            renderTxfQuote(cachedQuote, true);
        } else {
            section.classList.add('is-offline');
            const status = document.getElementById('txf-market-status');
            if (status) status.textContent = 'Offline';
            const updated = document.getElementById('txf-updated');
            if (updated && updated.textContent === 'Loading...') {
                updated.textContent = '市場資料暫時無法取得';
            }
        }
    };

    try {
        const response = await fetch('/maya-sawa/market/taiex-futures');
        if (!response.ok) {
            showOffline();
            return;
        }

        const quote: TxfQuote = await response.json();
        writeCachedMarketData(TXF_QUOTE_CACHE_KEY, quote);
        renderTxfQuote(quote);
    } catch (error) {
        console.error('Error fetching TXF quote:', error);
        showOffline();
    }
}

async function fetchMarketUsage() {
    const section = document.getElementById('market-usage-section');
    if (!section) return;
    const cachedUsage = readCachedMarketData<MarketUsage>(MARKET_USAGE_CACHE_KEY);
    const showOffline = () => {
        if (cachedUsage) {
            // The endpoint is reachable but this request failed. Only flag offline if the cached snapshot is actually stale.
            renderMarketUsage(cachedUsage, isDataStale(cachedUsage.fetchedAt, MARKET_USAGE_STALE_MS));
        } else {
            section.classList.add('is-offline');
            const status = document.getElementById('market-usage-status');
            if (status) status.textContent = 'Offline';
        }
    };

    try {
        const response = await fetch(astroApiPath('/api/market/usage'));
        if (!response.ok) {
            showOffline();
            return;
        }

        const usage: MarketUsage = await response.json();
        writeCachedMarketData(MARKET_USAGE_CACHE_KEY, usage);
        renderMarketUsage(usage);
    } catch (error) {
        console.error('Error fetching market usage:', error);
        showOffline();
    }
}

async function fetchPortfolio() {
    const section = document.getElementById('portfolio-section');
    if (!section) return;
    setAccountSections(document, hasMarketAuth());
    if (!hasMarketAuth()) {
        clearPortfolioCache();
        resetPortfolioDisplay();
        await fetchPortfolioHistory();
        return;
    }
    goToAccount();
    const cachedPortfolio = readCachedMarketData<Portfolio>(PORTFOLIO_CACHE_KEY);
    try {
        const response = await fetch(astroApiPath('/api/market/portfolio'), {
            headers: marketAuthHeaders(),
        });
        if (!response.ok) {
            let detail = '';
            try {
                const body = await response.json();
                detail = body?.error?.message || body?.detail?.message || body?.detail || '';
            } catch {
                // Keep the HTTP status when the response body is not JSON.
            }
            // A member without the right to read the founder's account has the zone 個人資產 instead (docs/MY_ASSETS.md).
            if (response.status === 403) {
                clearPortfolioCache();
                setAccountSections(document, false);
                await fetchMarketDashboard();
                return;
            }
            throw new Error(`HTTP ${response.status}${detail ? `: ${detail}` : ''}`);
        }
        const portfolio: Portfolio = await response.json();
        writeCachedMarketData(PORTFOLIO_CACHE_KEY, portfolio);
        renderPortfolio(portfolio);
        goToAccount(true);
    } catch (error) {
        console.error('Error fetching portfolio:', error);
        if (cachedPortfolio) renderPortfolio(cachedPortfolio, true);
        else {
            section.classList.add('is-offline');
            const status = document.getElementById('portfolio-status');
            if (status) status.textContent = 'Offline';
            const updated = document.getElementById('portfolio-updated');
            if (updated) {
                const message = error instanceof Error ? error.message : 'Portfolio unavailable';
                updated.textContent = `${message} · Portfolio data unavailable`;
            }
        }
    }
    // The portfolio endpoint persists today's valid snapshot before it returns;
    // load history only after that write has completed to avoid an empty-day race.
    await fetchPortfolioHistory();
    await fetchMarketDashboard();
}

// Call the function when the page loads - 支援 View Transitions
function initIndexPage() {
    // 檢查是否在首頁，避免在其他頁面執行
    // Runs wherever the dashboard is rendered: the homepage and its one-zone pages (/reports, /macro, /stocks).
    const marketRoot = document.getElementById('market-overview');
    if (!marketRoot || marketRoot.dataset.marketInitialized === 'true') return;
    marketRoot.dataset.marketInitialized = 'true';

    // 登記各服務的健康檢查端點（idempotent）
    const apiBaseUrl = import.meta.env.PUBLIC_API_BASE_URL || 'https://tymultiverse.cc';
    serviceAvailabilityManager.register(SERVICE_KEYS.LEETCODE,  `/maya-sawa/proxy/leetcode-stats/Vinskao`);
    serviceAvailabilityManager.register(SERVICE_KEYS.BACKEND,   `${config.api.backendUrl || apiBaseUrl + '/tymb'}/actuator/health`);
    serviceAvailabilityManager.register(SERVICE_KEYS.GATEWAY,   `${config.api.gatewayUrl || apiBaseUrl + '/tymg'}/tymg/actuator/health`);
    serviceAvailabilityManager.register(SERVICE_KEYS.MAYA_SAWA, `${config.api.mayaSawaUrl || apiBaseUrl + '/maya-sawa'}/health`);

    // LeetCode 區塊：依 flag 決定顯示/隱藏
    const leetcodeSection = document.querySelector('.leetcode-graph') as HTMLElement | null;
    const setLeetcodeVisible = (v: boolean) => { if (leetcodeSection) leetcodeSection.style.display = v ? '' : 'none'; };

    setLeetcodeVisible(true);

    // 清除上一次的監聽，避免 View Transitions 重複累積
    if (_leetcodeAvailabilityCleanup) _leetcodeAvailabilityCleanup();
    _leetcodeAvailabilityCleanup = serviceAvailabilityManager.onChange(SERVICE_KEYS.LEETCODE, setLeetcodeVisible);

    // Always retry on page load so stale local availability state cannot keep this section hidden.
    _lazyLoaders.forEach((loader) => loader.cancel());
    _lazyLoaders = [];
    initMarketWatchlist();
    initMarketAiAnalysis();
    initMacroCommentary();
    initMarketCustomEditor();
    initMarketReports();
    _heroSearchCleanup?.();
    _heroSearchCleanup = initHeroSearch(document, trackReaderEvent);
    _searchLandingCleanup?.(); _searchLandingCleanup = landSearchHit(document);
    void loadMarketAutomation();
    void fetchMarketDashboard();
    void wireCardShares(document, marketLocale() === 'zh-TW');
    macroLoader = lazyLoader(document.getElementById('macro-dashboard'), () => { void fetchMacroDashboard(); void loadMacroCommentary(); });
    eventsLoader = lazyLoader(document.getElementById('market-company-events'), () => { void fetchMarketCompanyEvents(); });
    _lazyLoaders.push(macroLoader, eventsLoader);
    fetchLeetCodeStats();
    fetchTxfQuote();
    fetchMarketUsage();
    peerLoader = lazyLoader(document.getElementById('peer-comparison'), loadPeerSection);
    _lazyLoaders.push(peerLoader);
    returnLoader = lazyLoader(document.getElementById('research-economics-panel'), () => { void loadResearchEconomics(); });
    _lazyLoaders.push(returnLoader);
    void showWholeBrief();
    fetchPortfolio();
    if (_marketQuoteTimer !== null) window.clearInterval(_marketQuoteTimer);
    _marketQuoteTimer = window.setInterval(() => {
        fetchTxfQuote();
        fetchMarketUsage();
    }, 600_000);
    if (_marketEventsTimer !== null) window.clearInterval(_marketEventsTimer);
    _marketEventsTimer = window.setInterval(() => { if (eventsLoader?.isLoaded()) void fetchMarketCompanyEvents(); }, 300_000);
    if (_macroRefreshTimer !== null) window.clearInterval(_macroRefreshTimer);
    _macroRefreshTimer = window.setInterval(() => { if (macroLoader?.isLoaded()) void fetchMacroDashboard(); }, 900_000);
    if (_portfolioTimer !== null) window.clearInterval(_portfolioTimer);
    _portfolioTimer = window.setInterval(fetchPortfolio, 300_000);
    if (_marketLangCleanup) _marketLangCleanup();
    _marketLangCleanup = (window as any).AppLang?.onChange?.(refreshMarketLanguage) ?? null;
}

// Charts, tiles and tooltips are drawn by JS with the language at render time; redraw them on a switch.
function refreshMarketLanguage() {
    void wireCardShares(document, marketLocale() === 'zh-TW');
    if (peerLoader?.isLoaded()) loadPeerSection();
    const reportList = document.getElementById('market-report-list');
    const reports = reportList && reportsByList.get(reportList);
    if (reports) renderMarketReports(reports);
    if (selectedMarketInstrument) {
        renderMarketDetailHeader(selectedMarketInstrument);
        const current = document.querySelector<HTMLButtonElement>('[data-market-tab][aria-selected="true"]')?.dataset.marketTab || 'price';
        selectMarketDetailTab(current);
    }
    // The server is slow: keep the page spinner up until the refetched data is back (AppLang.busy, public/scripts/lang.js).
    const jobs: Promise<unknown>[] = [fetchMarketDashboard()];
    if (macroLoader?.isLoaded()) jobs.push(fetchMacroDashboard(), loadMacroCommentary());
    if (returnLoader?.isLoaded()) jobs.push(loadResearchEconomics());
    jobs.push(Promise.resolve(fetchTxfQuote()), Promise.resolve(fetchMarketUsage()), Promise.resolve(fetchPortfolio()));
    const work = Promise.allSettled(jobs);
    const appLang = (window as any).AppLang;
    if (appLang?.busy) void appLang.busy(work); else void work;
}

// 監聽 View Transitions 事件
document.addEventListener('astro:page-load', initIndexPage);
document.addEventListener('astro:page-load', () => {
    void initForeignFlowStrip(astroApiPath('/api/market/dashboard/institutional-total'), marketLocale() === 'zh-TW' ? 'zh' : 'en');
    void initTrendTurn(astroApiPath('/api/market/dashboard/trend-turn'), marketLocale() === 'zh-TW' ? 'zh' : 'en');
    void initBottomSignal(astroApiPath('/api/market/dashboard/bottom-signal'));
});
// Initialize the market as soon as its DOM exists; slow third-party images or
// iframes must not keep the watchlist/editor waiting for the page-load event.
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initIndexPage, { once: true });
else initIndexPage();
