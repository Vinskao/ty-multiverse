import { classifyTechnical, reportStock, type DailyBar, type TechnicalTone } from '../../scripts/market/topicTechnical';
import { getReportStats } from './reportStats';
import { createServerSnapshot } from './serverSnapshot';

const base = process.env.MAYA_SAWA_INTERNAL_URL || import.meta.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa';
// These are the local market indices currently available as persisted dashboard series.
const indexCodes: Record<string, string> = { TW: 'TW_TAIEX', US: 'US_SP500' };
type Bars = { items: Record<string, { bars: DailyBar[] }> };
type Macro = { indicators?: Array<{ code: string; history?: Array<{ period: string; value: string | number }> }> };
type Summary = { strong: number; neutral: number; weak: number; total: number };
type Snapshot = Record<string, Summary>;

async function read<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(base + path, { signal });
  if (!response.ok) throw new Error('Market history unavailable');
  return response.json();
}

async function load(): Promise<Snapshot> {
  const reports = await getReportStats();
  if (!reports) throw new Error('Report ranking unavailable');
  const signal = AbortSignal.timeout(18000);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei', dateStyle: 'short' }).format(new Date());
  const stocks = new Map<string, NonNullable<ReturnType<typeof reportStock>>>();
  const topics = new Map<string, Set<string>>();
  for (const topic of reports.ranking) {
    if (topic.tagId === 'macro') continue; // rates and prices have no chart of their own to judge
    const keys = new Set<string>();
    for (const symbol of topic.stockCodes ?? []) {
      const stock = reportStock(symbol);
      if (!stock) continue;
      const key = stock.market + ':' + stock.code;
      stocks.set(key, stock);
      keys.add(key);
    }
    topics.set(topic.tagId, keys);
  }
  const eligible = [...stocks].filter(([, stock]) => indexCodes[stock.market]);
  const macro = eligible.length ? await read<Macro>('/market/dashboard/macro?historyMonths=12', signal) : {};
  const indices = new Map((macro.indicators ?? []).filter(series => Object.values(indexCodes).includes(series.code))
    .map(series => [series.code, new Map((series.history ?? []).map(point => [point.period, Number(point.value)]))]));
  const results = new Map<string, TechnicalTone>();
  if (eligible.length) {
    // One read for all of them, from the daily bars maya-sawa keeps for every stock the reports name (docs/DATA_SOURCES.md there).
    const codes = eligible.slice(0, 120).map(([, stock]) => `${stock.code}-${stock.market}`).join(',');
    const { items } = await read<Bars>(`/market/dashboard/bars?days=90&codes=${encodeURIComponent(codes)}`, signal);
    for (const [key, stock] of eligible) {
      const benchmark = indices.get(indexCodes[stock.market]);
      const bars = items[`${stock.code}-${stock.market}`]?.bars;
      const tone = benchmark?.size && bars ? classifyTechnical(bars, benchmark, today) : null;
      if (tone) results.set(key, tone);
    }
  }
  return Object.fromEntries([...topics].map(([tag, keys]) => {
    const summary = { strong: 0, neutral: 0, weak: 0, total: keys.size };
    for (const key of keys) {
      const tone = results.get(key);
      if (tone) summary[tone]++;
    }
    return [tag, summary];
  }));
}

export const getTopicTechnical = createServerSnapshot(load, {
  freshMs: 10 * 60_000,
  maxAgeMs: 60 * 60_000,
});
