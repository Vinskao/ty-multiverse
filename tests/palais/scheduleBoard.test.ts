import '../format/today';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderSchedules, type ScheduleRow, type ScheduleView } from '../../src/scripts/palais/scheduleBoard';

const row = (id: string, place: string, state: ScheduleRow['state'], more: Partial<ScheduleRow> = {}): ScheduleRow =>
  ({ id, place, state, name: { zh: `${id}中`, en: `${id}-en` }, when: { zh: '每天 15:40', en: 'Daily 15:40' }, model: '', lastAt: '2026-12-26T07:50:00+00:00', ...more });
const view = (...schedules: ScheduleRow[]): ScheduleView => ({ at: '2026-12-26T10:00:00+00:00', schedules, unregistered: [] });
const draw = (found: ScheduleView, lang: 'zh' | 'en' = 'zh', box = document.createElement('div')) => { renderSchedules(box, found, lang); return box; };

describe('the schedule board', () => {
  it('begins with what failed or did not run, before the places', () => {
    const box = draw(view(row('a', 'claude', 'ok'), row('b', 'claude', 'late', { model: 'Sonnet' }), row('c', 'github', 'failed')));
    expect(box.children[0].textContent).toBe('2 個沒跑好，1 個正常');
    expect([...box.children[1].querySelectorAll('strong')].map(one => one.textContent)).toEqual(['c中', 'b中']);
    expect(box.children[1].textContent).toContain('Claude｜每天 15:40｜Sonnet');
    expect(box.children[1].textContent).toContain('最近 12/26 15:50');
    expect([...box.querySelectorAll('summary')].map(one => one.textContent)).toEqual(['Claude1 個沒跑好', 'GitHub1 個沒跑好']);
  });

  it('says so when all is well, and does not call a place fine that tells us nothing', () => {
    const box = draw(view(row('a', 'claude', 'ok'), row('b', 'codex', 'unseen', { lastAt: null, model: 'conversation' })));
    expect(box.children[0].textContent).toBe('1 個正常，沒有遲到或失敗');
    expect(box.querySelector('[data-place="codex"] summary')!.textContent).toBe('Codex（電腦）1 個，看不到有沒有跑');
    expect(box.querySelector('[data-place="codex"] li')!.textContent).toContain('沿用對話的模型');
  });

  it('is complete in English and keeps an opened place open when it is drawn again', () => {
    const found = { ...view(row('a', 'server', 'off'), row('b', 'server', 'waiting'), row('c', 'chatgpt', 'late')), unregistered: [{ name: 'new', lastAt: '2026-12-26T07:50:00+00:00' }] };
    const box = draw(found);
    box.querySelector<HTMLDetailsElement>('[data-place="server"]')!.open = true;
    draw(found, 'en', box);
    expect(box.textContent).not.toMatch(/[一-鿿]/);
    expect([...box.querySelectorAll('details')].map(one => one.open)).toEqual([false, true]);
  });

  it('puts nothing about the schedules in the page, which anyone can read', () => {
    const panel = readFileSync('src/components/SchedulePanel.astro', 'utf8');
    expect(panel).toMatch(/id="schedule-board"[^>]*hidden/);
    expect(readFileSync('src/pages/api/market/schedules.ts', 'utf8')).toContain('status: 401');
  });
});

it('every GitHub schedule of this repository is on the board', () => {
  // A new one goes into SCHEDULES in maya-sawa (maya_sawa/services/schedules.py) first, then here.
  const onTheBoard = ['feature-wall-check.yml', 'language-check.yml', 'page-check.yml', 'run-films.yml'];
  const found = readdirSync('.github/workflows').filter(file => /^\s+- cron:/m.test(readFileSync(`.github/workflows/${file}`, 'utf8')));
  expect(found.sort()).toEqual(onTheBoard);
});
