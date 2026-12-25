import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { clockText, dayText, longDayText, longMomentText, momentText, monthText, taipeiDay, tickText, weekdayText } from '../../src/scripts/format/dates';

const now = new Date('2026-12-25T07:00:00Z');
afterEach(() => { delete (window as any).AppLang; });

describe('one way to write a date', () => {
  it('is Taipei time on a 24-hour clock, whatever the visitor\'s computer says', () => {
    expect(momentText('2026-12-25T07:06:09Z', 'zh', now)).toBe('12/25 15:06');
    expect(momentText('2026-12-25T07:06:09Z', 'en', now)).toBe('Dec 25, 15:06');
    expect(momentText('2026-12-31T16:05:00Z', 'zh', new Date('2027-01-01T00:00:00Z'))).toBe('1/1 00:05'); // the next year in Taipei
    expect(clockText('2026-12-25T16:00:00Z')).toBe('00:00');
    expect(taipeiDay(new Date('2026-12-25T16:30:00Z'))).toBe('2026-12-26');
  });

  it('adds the year only when it is another one', () => {
    expect(dayText('2026-01-05', 'zh', now)).toBe('1/5');
    expect(dayText('2025-01-05', 'zh', now)).toBe('2025/1/5');
    expect(dayText('2025-01-05', 'en', now)).toBe('Jan 5, 2025');
    expect(tickText('2025-01-05')).toBe('1/5');
  });

  it('has a long form, months and weekdays', () => {
    expect(longDayText('2026-12-05', 'zh')).toBe('2026年12月5日');
    expect(longDayText('2026-12-05', 'en')).toBe('Dec 5, 2026');
    expect(longMomentText('2026-12-25T01:05:00Z', 'zh')).toBe('2026年12月25日 09:05');
    expect(longMomentText('2026-12-25T01:05:00Z', 'en')).toBe('Dec 25, 2026, 09:05');
    expect([monthText('2026-12', 'zh'), monthText('2026-12-03', 'en')]).toEqual(['12 月', 'Dec']);
    expect([monthText('2026-12', 'zh', true), monthText('2026-12', 'en', true)]).toEqual(['2026 年 12 月', 'December 2026']);
    expect([weekdayText('2026-12-25', 'zh'), weekdayText('2026-12-25', 'en')]).toEqual(['五', 'Fri']);
  });

  it('reads a time without a zone as Taipei time, the way the exchange writes it', () => {
    expect(momentText('2027/01/13 09:00', 'zh', now)).toBe('2027/1/13 09:00');
    expect(momentText('2026-12-31T23:30:00', 'en', now)).toBe('Dec 31, 23:30');
  });

  it('follows the language of the page and shows a dash for nothing', () => {
    (window as any).AppLang = { get: () => 'zh' };
    expect(momentText('2026-12-25T07:06:09Z', undefined, now)).toBe('12/25 15:06');
    (window as any).AppLang = { get: () => 'en' };
    expect(momentText('2026-12-25T07:06:09Z', undefined, now)).toBe('Dec 25, 15:06');
    for (const nothing of [null, undefined, '', 'soon']) expect(momentText(nothing, 'zh')).toBe('—');
  });
});

it('no other file writes a date by itself', () => {
  const own = /toLocale(Date|Time)String\(|Intl\.DateTimeFormat|new Date\((?:[^()]|\([^()]*\))*\)\.toLocaleString\(|learnDate\([^)]*\)\.toLocale/;
  // "2026-12-05".slice(5) and its relatives: a date cut and pasted by hand.
  const cut = /slice\(5(?:, ?10)?\)\.replace\(['"]-['"]|\$\{[\w.()]*(?:date|day|start|period|at)\)?\.slice\(5\)\}|slice\(5, ?7\)\)?\}\/|(?:date|day)\.slice\(5\) :|getUTCDate\(\)\)\} |replace\('T', ?' '\)/i;
  const files = (readdirSync('src', { recursive: true }) as string[]).map(name => name.replace(/\\/g, '/')).filter(name => /\.(astro|tsx?|js)$/.test(name));
  const found = files.filter(name => name !== 'scripts/format/dates.ts' && [own, cut].some(way => way.test(readFileSync(`src/${name}`, 'utf8'))));
  expect(found, 'Use dayText, momentText, clockText or taipeiDay of src/scripts/format/dates.ts').toEqual([]);
});
