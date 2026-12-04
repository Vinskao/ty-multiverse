export function reportStock(value: string) {
  const symbol = value.trim().toUpperCase();
  const match = /^([A-Z0-9.]{1,12})-(TW|US|JP|KR|HK)$/.exec(symbol);
  if (match) return { code: match[1], market: match[2] };
  return /^\d{4}$/.test(symbol) ? { code: symbol, market: 'TW' } : null;
}

export type DailyBar = { date: string; close: number; high?: number; low?: number; volume?: number };
export type TechnicalTone = 'strong' | 'neutral' | 'weak';
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const positive = (value: number | undefined): value is number => Number.isFinite(value) && Number(value) > 0;

function confirmedBoxBreak(bars: DailyBar[]): number {
  const baseline = bars.slice(-22, -2);
  const [attempt, latest] = bars.slice(-2);
  const highs = baseline.map(bar => bar.high);
  const lows = baseline.map(bar => bar.low);
  const volumes = baseline.map(bar => bar.volume);
  if (!highs.every(positive) || !lows.every(positive) || !volumes.every(positive) || !positive(attempt.volume)) return 0;
  const high = Math.max(...highs);
  const low = Math.min(...lows);
  if ((high - low) / low > .15 || attempt.volume < 1.5 * mean(volumes)) return 0;
  const touchedTwice = (values: number[], edge: number) => {
    const first = values.findIndex(value => Math.abs(value / edge - 1) <= .01);
    return first >= 0 && values.slice(first + 2).some(value => Math.abs(value / edge - 1) <= .01);
  };
  if (!touchedTwice(highs, high) || !touchedTwice(lows, low)) return 0;
  if (attempt.close >= high * 1.01 && latest.close > high) return 1;
  if (attempt.close <= low * .99 && latest.close < low) return -1;
  return 0;
}

export function classifyTechnical(input: DailyBar[], benchmark: ReadonlyMap<string, number>, today: string): TechnicalTone | null {
  const byDay = new Map(input.filter(bar => positive(bar.close)).map(bar => [bar.date, bar]));
  // Stock prices are ingested a day or so after the index; compare on the stock's latest day, not the index's.
  const stockLast = [...byDay.keys()].sort().at(-1);
  if (!stockLast) return null;
  const days = [...benchmark.keys()].filter(day => day <= today && day <= stockLast && positive(benchmark.get(day))).sort().slice(-60);
  const last = days.at(-1);
  if (!last || days.length < 60 || Date.parse(today) - Date.parse(last) > 7 * 86400000) return null;
  const bars = days.map(day => byDay.get(day));
  if (bars.some(bar => !bar)) return null;
  const complete = bars as DailyBar[];
  const closes = complete.map(bar => bar.close);
  const close = closes[59];
  const relative = close / closes[39] - benchmark.get(last)! / benchmark.get(days[39])!;
  const ma20 = mean(closes.slice(-20));
  const ma60 = mean(closes);
  const breakout = confirmedBoxBreak(complete);
  if (relative > 0 && breakout >= 0 && (breakout > 0 || close > ma20 && close > ma60)) return 'strong';
  if (relative < 0 && breakout <= 0 && (breakout < 0 || close < ma20 && close < ma60)) return 'weak';
  return 'neutral';
}
