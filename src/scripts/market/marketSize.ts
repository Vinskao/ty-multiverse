// Market size (TAM) of the markets a stock sells into, as served by /market/dashboard/market-sizes.
// Pure formatting: the stock page only draws what this returns. Backend: maya-sawa docs/MARKET_SIZE.md

export interface MarketSizeEstimate {
  year: number;
  value: number;
  currency: string;
  unit: 'million' | 'billion' | 'trillion';
  forecastYear?: number | null;
  forecastValue?: number | null;
  cagrPct?: number | null;
  sourceName: string;
  sourceUrl: string;
  sourceDate: string;
  note?: string | null;
}

export interface MarketSize {
  id: string;
  name: { zh: string; en: string };
  latest: MarketSizeEstimate | null;
  previous: MarketSizeEstimate | null;
}

export interface MarketSizeView {
  title: string;
  size: string;
  forecast: string | null;
  growth: string | null;
  revision: string | null;
  source: { label: string; url: string | null };
  note: string | null;
  stale: boolean;
}

type Locale = 'zh' | 'en';
const FACTOR = { million: 1e6, billion: 1e9, trillion: 1e12 } as const;
const CURRENCY_ZH: Record<string, string> = { USD: '美元', TWD: '新台幣', JPY: '日圓', KRW: '韓元', EUR: '歐元', CNY: '人民幣' };
const SUFFIX = { million: 'M', billion: 'B', trillion: 'T' } as const;
const STALE_DAYS = 365;

const trim = (value: number, digits: number) => Number(value.toFixed(digits)).toLocaleString('en-US', { maximumFractionDigits: digits });

export function formatMarketMoney(value: number, currency: string, unit: MarketSizeEstimate['unit'], locale: Locale): string {
  if (locale === 'zh') {
    const amount = value * FACTOR[unit];
    const label = CURRENCY_ZH[currency] ?? currency;
    return amount >= 1e12 ? `${trim(amount / 1e12, 1)} 兆${label}` : `${trim(amount / 1e8, 0)} 億${label}`;
  }
  const number = `${trim(value, 2)}${SUFFIX[unit]}`;
  return currency === 'USD' ? `US$${number}` : `${currency} ${number}`;
}

function revisionText(latest: MarketSizeEstimate, previous: MarketSizeEstimate | null, locale: Locale): string | null {
  if (!previous || previous.year !== latest.year || previous.currency !== latest.currency) return null;
  const change = (latest.value * FACTOR[latest.unit]) / (previous.value * FACTOR[previous.unit]) - 1;
  const pct = Math.round(Math.abs(change) * 100);
  if (pct === 0) return null;
  const up = change > 0;
  return locale === 'zh'
    ? `較上次估計（${previous.sourceDate}）${up ? '上修' : '下修'} ${pct}%`
    : `Revised ${up ? 'up' : 'down'} ${pct}% from the earlier estimate (${previous.sourceDate})`;
}

export function marketSizeView(market: MarketSize, locale: Locale, today: Date = new Date()): MarketSizeView | null {
  const e = market.latest;
  if (!e) return null;
  const money = (value: number) => formatMarketMoney(value, e.currency, e.unit, locale);
  const forecast = e.forecastYear && e.forecastValue
    ? (locale === 'zh' ? `預估 ${e.forecastYear} 年 ${money(e.forecastValue)}` : `Forecast ${money(e.forecastValue)} by ${e.forecastYear}`)
    : null;
  const growth = e.cagrPct ? (locale === 'zh' ? `年複合成長 ${e.cagrPct}%` : `CAGR ${e.cagrPct}%`) : null;
  const ageDays = (today.getTime() - new Date(`${e.sourceDate}T00:00:00Z`).getTime()) / 86_400_000;
  return {
    title: market.name[locale],
    size: locale === 'zh' ? `${e.year} 年約 ${money(e.value)}` : `About ${money(e.value)} in ${e.year}`,
    forecast,
    growth,
    revision: revisionText(e, market.previous, locale),
    source: { label: `${e.sourceName} · ${e.sourceDate}`, url: /^https:\/\//.test(e.sourceUrl) ? e.sourceUrl : null },
    note: e.note?.trim() || null,
    stale: ageDays > STALE_DAYS,
  };
}
