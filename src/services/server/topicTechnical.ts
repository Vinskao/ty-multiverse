import { classifyTechnical, reportStock, type DailyBar, type TechnicalTone } from '../../scripts/market/topicTechnical';
import { getReportStats } from './reportStats';

const base = process.env.MAYA_SAWA_INTERNAL_URL || import.meta.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa';
// These are the local market indices currently available as persisted dashboard series.
const indexCodes: Record<string, string> = { TW: 'TW_TAIEX', US: 'US_SP500' };
type History = { daily?: DailyBar[]; points?: Array<{ date: string; sources: Record<string, DailyBar & { volume_shares?: number }> }> };
type Macro = { indicators?: Array<{ code: string; history?: Array<{ period: string; value: string | number }> }> };
type Summary = { strong: number; neutral: number; weak: number; total: number };
type Snapshot = Record<string, Summary>;
let cache: { expires: number; result: Snapshot } | undefined;
let pending: Promise<Snapshot> | undefined;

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
  const start = new Date(Date.parse(today) - 130 * 86400000).toISOString().slice(0, 10);
  const stocks = new Map<string, NonNullable<ReturnType<typeof reportStock>>>();
  const topics = new Map<string, Set<string>>();
  for (const topic of reports.ranking) {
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
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(4, eligible.length) }, async () => {
    while (cursor < eligible.length && !signal.aborted) {
      const [key, stock] = eligible[cursor++];
      const benchmark = indices.get(indexCodes[stock.market]);
      if (!benchmark?.size) continue;
      try {
        const path = stock.market === 'TW'
          ? '/market/dashboard/history/' + encodeURIComponent(stock.code) + '?start=' + start + '&end=' + today
          : '/market/dashboard/overseas/' + encodeURIComponent(stock.code) + '?market=' + stock.market;
        const history = await read<History>(path, signal);
        const bars = history.daily ?? (history.points ?? []).flatMap(({ date, sources }) => {
          const price = sources['twse:daily-price'] ?? sources['tpex:daily-price'];
          return price ? [{ ...price, date, volume: price.volume_shares }] : [];
        });
        const tone = classifyTechnical(bars, benchmark, today);
        if (tone) results.set(key, tone);
      } catch { /* Unavailable tickers stay in the coverage denominator. */ }
    }
  }));
  return Object.fromEntries([...topics].map(([tag, keys]) => {
    const summary = { strong: 0, neutral: 0, weak: 0, total: keys.size };
    for (const key of keys) {
      const tone = results.get(key);
      if (tone) summary[tone]++;
    }
    return [tag, summary];
  }));
}

export function getTopicTechnical(): Promise<Snapshot> {
  if (cache && cache.expires > Date.now()) return Promise.resolve(cache.result);
  pending ??= load().then(result => {
    cache = { result, expires: Date.now() + 10 * 60_000 };
    return result;
  }).finally(() => { pending = undefined; });
  return pending;
}
