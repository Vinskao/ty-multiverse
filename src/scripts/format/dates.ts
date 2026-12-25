// The one place that decides how a date or a time is written; covered by tests/format/dates.test.ts, which also refuses
// a file that formats a date by itself. Always Taipei time and a 24-hour clock: the site's data is dated in Taipei, and a
// time in the visitor's own zone could not be compared with it. The year shows only when it is not this year.
import { nameLang } from '../palais/personName';

export type DateLang = 'zh' | 'en';
type Moment = string | number | Date | null | undefined;

const NONE = '—';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TAIPEI = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** A day or a time without a zone ("2026-12-25", "2027/01/13 09:00") is Taipei's. */
const PLAIN = /^(\d{4})[-/](\d{2})[-/](\d{2})(?:[T ](\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?)?$/;
function read(at: Moment) {
  if (at === null || at === undefined || at === '') return null;
  const plain = typeof at === 'string' ? PLAIN.exec(at) : null;
  const date = plain ? new Date(`${plain[1]}-${plain[2]}-${plain[3]}T${plain[4] ?? '00:00'}:00+08:00`) : new Date(at);
  if (Number.isNaN(date.getTime())) return null;
  const part = Object.fromEntries(TAIPEI.formatToParts(date).map(one => [one.type, one.value]));
  return { iso: `${part.year}-${part.month}-${part.day}`, year: Number(part.year), month: Number(part.month), day: Number(part.day), clock: `${part.hour}:${part.minute}` };
}

/** "2026-12-25": today in Taipei, or the day of a moment. For comparing and for data, not for reading. */
export const taipeiDay = (at: Moment = new Date()): string => read(at)?.iso ?? '';

/** 12/25, Dec 25; with the year when it is another one. */
export function dayText(at: Moment, lang: DateLang = nameLang(), now: Moment = new Date()): string {
  const one = read(at);
  if (!one) return NONE;
  const other = one.year !== read(now)?.year;
  return lang === 'zh' ? `${other ? `${one.year}/` : ''}${one.month}/${one.day}` : `${MONTHS[one.month - 1].slice(0, 3)} ${one.day}${other ? `, ${one.year}` : ''}`;
}

/** 12/5 in both languages: only for a tick under a narrow column, where a month's name does not fit. */
export const tickText = (at: Moment): string => dayText(at, 'zh', at);

/** 15:06 */
export const clockText = (at: Moment): string => read(at)?.clock ?? NONE;

/** 12/25 15:06, Dec 25, 15:06 */
export function momentText(at: Moment, lang: DateLang = nameLang(), now: Moment = new Date()): string {
  const one = read(at);
  return one ? `${dayText(at, lang, now)}${lang === 'zh' ? ' ' : ', '}${one.clock}` : NONE;
}

/** 2026年12月25日, Dec 25, 2026: for a heading or a file that is read later. */
export function longDayText(at: Moment, lang: DateLang = nameLang()): string {
  const one = read(at);
  if (!one) return NONE;
  return lang === 'zh' ? `${one.year}年${one.month}月${one.day}日` : `${MONTHS[one.month - 1].slice(0, 3)} ${one.day}, ${one.year}`;
}
export function longMomentText(at: Moment, lang: DateLang = nameLang()): string {
  const one = read(at);
  return one ? `${longDayText(at, lang)}${lang === 'zh' ? ' ' : ', '}${one.clock}` : NONE;
}

/** 12 月, Dec; with the year: 2026 年 12 月, December 2026. Takes "2026-12" or a day. */
export function monthText(month: string, lang: DateLang = nameLang(), withYear = false): string {
  const [year, number] = month.split('-').map(Number);
  if (!number) return NONE;
  if (lang === 'zh') return `${withYear ? `${year} 年 ` : ''}${number} 月`;
  return withYear ? `${MONTHS[number - 1]} ${year}` : MONTHS[number - 1].slice(0, 3);
}

/** 五, Fri */
export function weekdayText(day: string, lang: DateLang = nameLang()): string {
  const at = new Date(`${day}T00:00:00Z`).getUTCDay();
  return Number.isNaN(at) ? NONE : lang === 'zh' ? '日一二三四五六'[at] : WEEKDAYS[at];
}
