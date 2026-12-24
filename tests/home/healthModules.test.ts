// @vitest-environment jsdom
// The vitality section keeps the map, this week and the calendar in view; everything else is a module folded to one row
// that already says its most important figure (owner, 2026-12-25).
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initHealthRecord } from '../../src/scripts/home/healthRecord';

const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' });
const profile = { splits: [{ km: 1, seconds: 360, altitude: 0, hr: 140 }], paceS: [360, 350, 340], altM: [1, 2, 3], hr: [130, 140, 150] };
const data = {
  running: { runs: 1, totalKm: 10, peakDay: null, fastest: null, thisWeekKm: 10, peakWeek: null, weeks: [], lastRun: today },
  workouts: [{ activity: 'Running', day: today, km: 10, seconds: 3600, ascentM: 5 }],
  runDetails: [{ day: today, km: 10, seconds: 3600, avgHr: 140, maxHr: 150, profile }, { day: '2026-01-02', km: 5, seconds: 1800, avgHr: 140, maxHr: 150, profile }],
  records: { prs: [{ key: 'fastest5kS', value: 1500, day: today }, { key: 'longestRunKm', value: 21.5, day: today }], weekStreaks: [{ km: 10, current: 3, best: 5 }],
    dayStreak: 0, bestDayStreak: 0, months: [{ month: '2026-11', runKm: 40, hikeKm: 10 }, { month: '2026-12', runKm: 20, hikeKm: 2.5 }] },
  other: { activities: [{ activity: 'CoreTraining', sessions: 2, km: 0, hours: 1.5 }],
    metrics: [{ metric: 'StepCount', unit: 'count', last_day: today, latest: 8000, peak: 30000, peak_day: today, average30: null }],
    series: [{ metric: 'StepCount', day: today, value: 8000 }] },
};

describe('modules of the vitality section', () => {
  let lang: 'zh' | 'en', changed: () => void, root: HTMLElement;
  const modules = () => [...root.querySelectorAll<HTMLDetailsElement>('details.health-module')];
  const module = (id: string) => root.querySelector<HTMLDetailsElement>(`details.health-module[data-module="${id}"]`)!;
  const row = (id: string) => module(id).querySelector('summary')!.textContent!;
  beforeEach(async () => {
    lang = 'zh'; root = document.createElement('div');
    root.innerHTML = '<section data-health-record><p data-health-status hidden></p><div data-health-body></div></section>';
    initHealthRecord(root, { fetch: vi.fn(async () => ({ ok: true, json: async () => ({ data }) })) as any, lang: () => lang, onLang: fn => { changed = fn; } }, 'https://x/tymb');
    await vi.waitFor(() => expect(modules().length).toBeGreaterThan(0));
  });

  it('folds the busy parts and leaves this week and the calendar in view', () => {
    expect(modules().map(one => one.dataset.module)).toEqual(['months', 'runs', 'race', 'training', 'records', 'streaks', 'daily']);
    expect(modules().every(one => !one.open)).toBe(true);
    expect(root.querySelector('.hp-progress')!.closest('details')).toBeNull();
    expect(root.querySelector('.hp-cal')!.closest('details')).toBeNull();
  });
  it('says the main figure of each module on its row', () => {
    expect(row('months')).toContain('12 月 22.50 km');
    expect(row('runs')).toContain(`${today} · 10.00 km`);
    expect(row('race')).toContain('10 公里 1:00:00');
    expect(row('training')).toContain('10.00 km');
    expect(row('records')).toContain('2 項');
    expect(row('streaks')).toContain('3 週');
    expect(row('daily')).toContain('步數 8,000');
  });
  it('keeps what the visitor opened when the section is drawn again', () => {
    module('runs').open = true;
    module('runs').dispatchEvent(new Event('toggle'));
    [...module('runs').querySelectorAll<HTMLButtonElement>('.hr-chip')][1].click();
    expect(module('runs').open).toBe(true);
    expect(module('records').open).toBe(false);
    lang = 'en'; changed();
    expect(module('runs').open).toBe(true);
    expect(row('records')).toContain('2 records');
    expect(row('months')).toContain('Dec 22.50 km');
    expect(modules().map(one => one.querySelector('summary')!.textContent).join('')).not.toMatch(/[\u4e00-\u9fff]/);
  });
});
