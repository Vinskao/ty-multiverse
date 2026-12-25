// How scared the market is (page /tools/fear): the Taiwan and the U.S. VIX against every close the site has stored.
type Series = { code: string; history?: { period: string; value: string | number }[] };
export type Close = { date: string; value: number };
export type Fear = { tw: Close[] | null; us: Close[] | null };
export type Live = Record<string, { value?: number; asOf?: string } | null | undefined>;

/** The last Taiwan close the exchange published to us; later days are worked out from its option settlement prices. */
export const TAIWAN_OFFICIAL_UNTIL = '2026-12-24';
export const isEstimate = (market: 'tw' | 'us', date: string): boolean => market === 'tw' && date > TAIWAN_OFFICIAL_UNTIL;

/** Too few closes say nothing about how unusual a day is. */
const LEAST = 20;

/** Worked out on the server, so a phone does not download the 2 MB macro snapshot. */
export function fearFrom(snapshot: { indicators?: Series[] } | null | undefined): Fear {
  const closes = (code: string) => {
    const rows = (snapshot?.indicators?.find(s => s.code === code)?.history ?? []).map(r => ({ date: r.period, value: Number(r.value) }))
      .filter(r => Number.isFinite(r.value) && r.value > 0).sort((a, b) => a.date.localeCompare(b.date));
    return rows.length > LEAST ? rows : null;
  };
  return { tw: closes('TW_VIX'), us: closes('US_VIX') };
}

/** The live number is the newest point: it replaces the close of the same day and is never older than the last one. */
export function withLive(closes: Close[], live: Live[string]): Close[] {
  const date = String(live?.asOf ?? '').slice(0, 10);
  if (typeof live?.value !== 'number' || !(live.value > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < closes[closes.length - 1].date) return closes;
  return [...closes.filter(c => c.date < date), { date, value: live.value }];
}

/** What one series says: the newest value, its change, and the share of earlier trading days that were calmer. */
export function fearReading(closes: Close[]) {
  const [now, earlier] = [closes[closes.length - 1], closes.slice(0, -1)];
  const previous = earlier[earlier.length - 1].value;
  return { value: now.value, date: now.date, changePct: (now.value / previous - 1) * 100, days: earlier.length, since: closes[0].date,
    calmer: Math.round((earlier.filter(c => c.value < now.value).length / earlier.length) * 100), level: fearLevel(now.value), dailyMove: now.value / Math.sqrt(252) };
}

/** Same levels as the market bar (maya-sawa market_status.py): 25 is fear, 30 is an alert. */
export type FearLevel = 'calm' | 'normal' | 'warm' | 'fear' | 'high';
export const fearLevel = (v: number): FearLevel => (v >= 30 ? 'high' : v >= 25 ? 'fear' : v >= 20 ? 'warm' : v >= 15 ? 'normal' : 'calm');
export const LEVEL_TEXT: Record<FearLevel, { zh: string; en: string }> = {
  calm: { zh: '平靜', en: 'Calm' }, normal: { zh: '正常', en: 'Normal' }, warm: { zh: '升溫', en: 'Warming up' }, fear: { zh: '恐慌', en: 'Fear' }, high: { zh: '高度恐慌', en: 'High fear' },
};
