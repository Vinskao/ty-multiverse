import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { formatDuration, progress, sportsIn, type Workout } from '../../src/scripts/home/healthProgress';

const w = (activity: string, day: string, km: number, seconds: number, ascentM: number | null = null): Workout => ({ activity, day, km, seconds, ascentM });
const today = '2026-11-28'; // a Saturday; the week started Monday 11-23

it('scales the whole active-week flame to fit its calendar cell', () => {
  const component = readFileSync('src/components/HealthRecord.astro', 'utf8');
  const activeWeek = component.match(/\.hp-cal-week\.is-done\s*\{[^}]+\}/)?.[0];

  expect(activeWeek).toMatch(/mask:\s*url\([^)]*viewBox[^)]*\) center \/ contain no-repeat/);
  expect(activeWeek).not.toContain('clip-path: path(');
});

describe('health progress (Strava-style)', () => {
  const workouts = [
    w('Running', '2026-11-24', 5, 1800, 10), w('Hiking', '2026-11-25', 8.6, 3840, 22), // this week
    w('Running', '2026-11-03', 6, 2000), // week of 11-02
    w('Running', '2026-11-17', 3, 1000), // last week
    w('Walking', '2026-09-01', 2, 1200), // older than 12 weeks
  ];

  it('totals this week for the chosen sport: distance, time and climb', () => {
    expect(progress(workouts, 'all', today).week).toEqual({ km: 13.6, seconds: 5640, ascentM: 32 });
    expect(progress(workouts, 'Running', today).week).toEqual({ km: 5, seconds: 1800, ascentM: 10 });
  });

  it('gives 12 weekly points ending this week, with zeros for empty weeks', () => {
    const weeks = progress(workouts, 'Running', today).weeks;
    expect(weeks).toHaveLength(12);
    expect(weeks.at(-1)).toMatchObject({ start: '2026-11-23', km: 5 });
    expect(weeks.at(-2)).toMatchObject({ start: '2026-11-16', km: 3 });
    expect(weeks.at(-3)!.km).toBe(0);
    expect(weeks.at(-4)).toMatchObject({ start: '2026-11-02', km: 6 });
  });

  it('counts consecutive active weeks and retains the streak when this week is empty', () => {
    expect(progress(workouts, 'Running', today).streakWeeks).toBe(2); // 11-23 and 11-16; 11-09 empty
    expect(progress([w('Running', '2026-11-17', 3, 1000)], 'all', today).streakWeeks).toBe(1);
    expect(progress([], 'all', today).streakWeeks).toBe(0);
  });

  it('totals only the selected sport in consecutive weeks and combines workouts on the same day', () => {
    const rows = [...workouts, w('Running', '2026-11-24', 1.25, 350), w('Running', '2026-11-29', 15, 3600)];
    const running = progress(rows, 'Running', today);
    expect(running).toMatchObject({ streakWeeks: 2, streakKm: 9.25, streakAverageKm: 4.625 });
    expect(running.month.flat().find(cell => cell?.day === '2026-11-24')).toMatchObject({ active: true, km: 6.25 });
    expect(running.month.flat().find(cell => cell?.day === '2026-11-29')).toMatchObject({ future: true, active: false, km: 0 });
    expect(progress(rows, 'Hiking', today)).toMatchObject({ streakWeeks: 1, streakKm: 8.6 });
    expect(progress(rows, 'all', today)).toMatchObject({ streakWeeks: 2, streakKm: 17.85 });
  });

  it('marks active days of this month on a Monday-first grid', () => {
    const { month } = progress(workouts, 'all', today);
    expect(month[0][0]).toBeNull(); // 11-01 is a Sunday, so the first row starts with six blanks
    expect(month[0][6]).toEqual({ day: '2026-11-01', active: false, today: false, future: false, km: 0, sport: null });
    const cells = month.flat().filter(Boolean);
    expect(cells.filter(c => c!.active).map(c => c!.day)).toEqual(['2026-11-03', '2026-11-17', '2026-11-24', '2026-11-25']);
    expect(cells.find(c => c!.today)!.day).toBe(today);
    expect(cells.find(c => c!.day === '2026-11-30')!.future).toBe(true);
  });

  it('names the sport of each active day (the longest outing wins) so the calendar can show its icon', () => {
    const { month } = progress([w('Running', '2026-11-24', 5, 1800), w('Hiking', '2026-11-24', 8.6, 3840), w('Cycling', '2026-11-26', 20, 3600)], 'all', today);
    const sportOf = (day: string) => month.flat().find(c => c?.day === day)!.sport;
    expect(sportOf('2026-11-24')).toBe('Hiking');
    expect(sportOf('2026-11-26')).toBe('Cycling');
    expect(sportOf('2026-11-27')).toBeNull();
  });

  it('marks, per calendar row, whether that week had activity of the chosen sport (the flame column)', () => {
    // November 2026 rows: 11-01 | 11-02..08 | 11-09..15 | 11-16..22 | 11-23..29 | 11-30
    expect(progress(workouts, 'all', today).monthWeeks).toEqual([false, true, false, true, true, false]);
    expect(progress(workouts, 'Hiking', today).monthWeeks).toEqual([false, false, false, false, true, false]);
  });

  it('counts the activities inside the streak weeks', () => {
    expect(progress(workouts, 'all', today).streakActivities).toBe(3); // 11-24, 11-25 and 11-17; 11-03 is past the gap
    expect(progress([], 'all', today).streakActivities).toBe(0);
  });

  it('offers only the sports that appear, in a fixed order', () => {
    expect(sportsIn(workouts)).toEqual(['all', 'Running', 'Hiking', 'Walking']);
  });

  it('formats time like 1小時 34分', () => {
    expect(formatDuration(5640, 'zh')).toBe('1小時 34分');
    expect(formatDuration(1800, 'zh')).toBe('30分');
    expect(formatDuration(5640, 'en')).toBe('1h 34m');
  });
});

import { initHealthRecord } from '../../src/scripts/home/healthRecord';
describe('progress panel on the page', () => {
  it('draws chips, this week, the 12-week line and the streak, and filters by sport', async () => {
    const root = document.createElement('div');
    root.innerHTML = '<details open><section data-health-record hidden><p data-health-status hidden></p><div data-health-body></div></section></details>';
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' });
    const data = { running: { runs: 1, totalKm: 5, peakDay: null, fastest: null, thisWeekKm: 5, peakWeek: null, weeks: [], lastRun: today },
      workouts: [w('Running', today, 5, 1800, 10), w('Hiking', today, 8.6, 3840, 22)] };
    const fetcher = async () => new Response(JSON.stringify({ data }));
    initHealthRecord(root, { fetch: fetcher as any, lang: () => 'zh', onLang: () => {} }, 'https://x/tymb');
    await new Promise(r => setTimeout(r, 0));
    const body = root.querySelector('[data-health-body]')!;
    expect([...body.querySelectorAll('.hp-chip')].map(c => c.textContent)).toEqual(['◎ 所有運動', '👟 跑步', '🥾 健行']);
    expect([...body.querySelectorAll('.hp-stats dd')].map(d => d.textContent)).toEqual(['13.60 公里', '1小時 34分', '32 公尺']);
    expect(body.querySelectorAll('.hp-dot')).toHaveLength(12);
    // the Strava-style month sheet: stats, one icon per active day, one flame per achieved week
    expect(body.querySelector('.hp-cal-title')!.textContent).toBe(today.slice(0, 4) + ' 年 ' + Number(today.slice(5, 7)) + ' 月');
    expect([...body.querySelectorAll('.hp-cal-stat dd')].map(d => d.textContent)).toEqual(['1 週', '2', '13.60 公里', '13.60 公里']);
    expect(body.querySelectorAll('.hp-cal-day.is-active')).toHaveLength(1);
    expect(body.querySelector('.hp-cal-day.is-active')!.textContent).toBe('🥾');
    expect(body.querySelector('.hp-cal-day.is-today')).not.toBeNull();
    expect(body.querySelectorAll('.hp-cal-week.is-done')).toHaveLength(1);
    (body.querySelectorAll<HTMLButtonElement>('.hp-chip')[1]).click();
    expect(root.querySelector('.hp-stat dd')!.textContent).toBe('5.00 公里');
    root.querySelector<HTMLButtonElement>('button.hp-cal-day.is-active')!.click();
    expect(root.querySelector('.hp-day-readout')!.textContent).toBe(`${today} · 5.00 公里`);
    // any point can be picked (hover, tap or keyboard): the line moves there and the numbers show that week
    const hits = root.querySelectorAll<SVGRectElement>('.hp-hit');
    expect(hits).toHaveLength(12);
    hits[0].dispatchEvent(new Event('mouseenter'));
    expect(root.querySelector('.hp-stat dd')!.textContent).toBe('0.00 公里');
    expect(root.querySelector('.hp-title')!.textContent).not.toBe('本週');
    expect(root.querySelectorAll('.hp-dot.is-selected')).toHaveLength(1);
    hits[11].dispatchEvent(new Event('click'));
    expect(root.querySelector('.hp-title')!.textContent).toBe('本週');
  });
});

describe('latest run detail on the page', () => {
  const paces = [578, 571, 370, 383, 398, 407, 465, 455, 424, 426];
  const detail = (day: string) => ({ day, km: 10, seconds: 4400, avgHr: 149, maxHr: 178, ascentM: 12,
    profile: { paceS: Array.from({ length: 100 }, (_, i) => 400 + (i % 7) * 10), hr: Array.from({ length: 100 }, (_, i) => 120 + i / 3),
      altM: Array.from({ length: 100 }, (_, i) => 20 + Math.sin(i / 9) * 4),
      splits: paces.map((paceS, i) => ({ km: 1, paceS, altDeltaM: i % 3 - 1, hr: 104 + i * 6 })) } });
  const mount = async (lang: 'zh' | 'en') => {
    const root = document.createElement('div');
    root.innerHTML = '<details open><section data-health-record hidden><p data-health-status hidden></p><div data-health-body></div></section></details>';
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' });
    const data = { running: { runs: 1, totalKm: 5, peakDay: null, fastest: null, thisWeekKm: 5, peakWeek: null, weeks: [], lastRun: today },
      workouts: [w('Running', today, 10, 4400, 12)], runDetails: [detail(today), detail('2026-11-01')] };
    initHealthRecord(root, { fetch: (async () => new Response(JSON.stringify({ data }))) as any, lang: () => lang, onLang: () => {} }, 'https://x/tymb');
    await new Promise(r => setTimeout(r, 0));
    return root.querySelector('[data-health-body]')!;
  };

  it('shows kilometre splits, the pace chart, and the heart rate chart with average and maximum', async () => {
    const body = await mount('zh');
    expect(body.querySelector('[data-module="runs"] .health-block-title')!.textContent).toBe('最近的跑步');
    expect(body.querySelectorAll('.hr-split:not(.hr-split-head)')).toHaveLength(10);
    expect([...body.querySelectorAll('.hr-split:not(.hr-split-head)')[2].children].map(c => c.textContent)).toEqual(['3', '6:10', '', '+1', '116']);
    expect(body.querySelectorAll('.hr-chart svg')).toHaveLength(2);
    expect([...body.querySelectorAll('.hr-hr-stat dd')].map(d => d.textContent)).toEqual(['149 每分鐘心跳', '178 每分鐘心跳']);
  });

  it('picks another run, and has an English mode', async () => {
    const body = await mount('en');
    expect(body.querySelector('[data-module="runs"] .health-block-title')!.textContent).toBe('Recent runs');
    expect([...body.querySelectorAll('.hr-hr-stat dt')].map(d => d.textContent)).toEqual(['Average heart rate', 'Maximum heart rate']);
    const chips = body.querySelectorAll<HTMLButtonElement>('.hr-chip');
    expect(chips).toHaveLength(2);
    chips[1].click();
    expect(body.querySelector('.hr-chip.is-active')!.textContent).toContain('2026-11-01');
  });
});
