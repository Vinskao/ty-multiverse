// Foreign investors' cash-market net buying/selling for the home strip, as served by /market/dashboard/institutional-total.
// Pure wording: the verdict (big buy/sell) is decided by the backend. maya-sawa docs/INSTITUTIONAL_TOTAL.md

export interface ForeignFlowLatest {
  date: string; foreignYi: number; trustYi: number; dealerYi?: number; level: string; streak: number;
  /** Today's size against the average daily net of the previous `priorDays` days; null while there is too little history. */
  ratio?: number | null; trustRatio?: number | null; priorDays?: number;
}
export interface ForeignFlowView { badge: string; tone: 'buy' | 'sell' | 'flat'; big: boolean; text: string }

const LEVELS: Record<string, { tone: ForeignFlowView['tone']; big: boolean; zh: string; en: string }> = {
  'big-buy': { tone: 'buy', big: true, zh: '大買超', en: 'heavy net buying' },
  buy: { tone: 'buy', big: false, zh: '買超', en: 'net buying' },
  flat: { tone: 'flat', big: false, zh: '持平', en: 'flat' },
  sell: { tone: 'sell', big: false, zh: '賣超', en: 'net selling' },
  'big-sell': { tone: 'sell', big: true, zh: '大賣超', en: 'heavy net selling' },
};

const yi = (value: number) => Math.round(Math.abs(value)).toLocaleString('en-US');
const billions = (value: number) => (Math.abs(value) / 10).toFixed(1);
const day = (date: string) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;

export function foreignFlowView(data: { latest: ForeignFlowLatest | null } | null | undefined, lang: 'zh' | 'en'): ForeignFlowView | null {
  const latest = data?.latest;
  const level = latest ? LEVELS[latest.level] : undefined;
  if (!latest || !level || !Number.isFinite(latest.foreignYi) || !Number.isFinite(latest.trustYi)) return null;
  const streak = latest.streak >= 2 && level.tone !== 'flat';
  const trust = latest.trustYi;
  const days = Math.min(20, latest.priorDays ?? 20);
  const times = (value: number | null | undefined) => (typeof value === 'number' && Number.isFinite(value) ? value.toFixed(1) : null);
  const foreignTimes = times(latest.ratio), trustTimes = times(latest.trustRatio);
  if (lang === 'zh') {
    const streakText = streak ? `，連續 ${latest.streak} 日${level.tone === 'buy' ? '買超' : '賣超'}` : '';
    const trustText = trust === 0 ? '' : `；投信${trust > 0 ? '買超' : '賣超'}${trustTimes ? `，為近 ${days} 日平均的 ${trustTimes} 倍` : ` ${yi(trust)} 億元`}`;
    const amount = level.tone === 'flat' ? '' : foreignTimes ? `，為近 ${days} 日平均單日淨額的 ${foreignTimes} 倍` : ` ${yi(latest.foreignYi)} 億元`;
    return { badge: level.zh, tone: level.tone, big: level.big, text: `外資現貨 ${day(latest.date)} ${level.zh}${amount}${streakText}${trustText}` };
  }
  const streakText = streak ? `, ${latest.streak} days in a row` : '';
  const trustText = trust === 0 ? '' : `; trust net ${trust > 0 ? 'buying' : 'selling'}${trustTimes ? `, ${trustTimes}x its ${days}-day average` : ` NT$${billions(trust)}B`}`;
  const amount = level.tone === 'flat' ? '' : foreignTimes ? `, ${foreignTimes}x the ${days}-day average daily net` : ` NT$${billions(latest.foreignYi)}B`;
  return { badge: level.en, tone: level.tone, big: level.big, text: `Foreign cash market ${day(latest.date)}: ${level.en}${amount}${streakText}${trustText}` };
}
