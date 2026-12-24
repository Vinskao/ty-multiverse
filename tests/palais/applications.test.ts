import { expect, it } from 'vitest';
import { renderApplications, type ApplicationView } from '../../src/scripts/palais/applications';

const view: ApplicationView = {
  applications: [
    { applied: '2026-12-20', company: 'A <b>Co</b>', role: 'Engineer', channel: '104', status: 'waiting', note: '等回覆', letter: 'saved', resume: false, updated: null },
    { applied: '2026-12-01', company: 'B', role: 'Lead', channel: 'Workday', status: 'progress', note: '', letter: 'none', resume: true, updated: '2026-12-10' },
  ],
  analysis: {
    total: 2, byStatus: { waiting: 1, progress: 1 }, channels: [{ channel: '104', sent: 1, answered: 0 }, { channel: 'Workday', sent: 1, answered: 1 }],
    withLetter: { sent: 1, answered: 0 }, withoutLetter: { sent: 1, answered: 1 }, waitingLong: [{ company: 'C', role: 'Dev', days: 21 }], letterLost: 0, resumeMissing: 1,
  },
};

it('shows the totals, the channels, what waits too long and every application', () => {
  const root = document.createElement('div');
  renderApplications(root, view);
  expect(root.querySelector('[data-app-total]')!.textContent).toBe('已投遞 2 筆：等回覆 1、有進展 1');
  expect([...root.querySelectorAll('tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([['104', '1', '0'], ['Workday', '1', '1']]);
  expect(root.textContent).toContain('C · Dev（21 天）');
  expect(root.textContent).toContain('1 筆沒有附上履歷');
  expect(root.querySelectorAll('[data-app-list] li')).toHaveLength(2);
  expect(root.querySelector('b')).toBeNull(); // company names are text, never markup
});

it('an empty ledger says so', () => {
  const root = document.createElement('div');
  renderApplications(root, { applications: [], analysis: { ...view.analysis, total: 0 } });
  expect(root.textContent).toBe('還沒有投遞紀錄。');
});
