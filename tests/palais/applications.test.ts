import { expect, it } from 'vitest';
import dict from '../../src/storages/literalEn.json';
import { translateLiteral } from '../../src/scripts/lang/literal';
import { bySource, renderApplications, type ApplicationView } from '../../src/scripts/palais/applications';

const view: ApplicationView = {
  applications: [
    { applied: '2026-12-20', company: 'A <b>Co</b>', role: 'Engineer', channel: '104', status: 'waiting', note: '等回覆', letter: 'saved', resume: false, updated: null, pitch: '主打 Gateway', gap: '沒有 EKS', letter_text: 'Dear team,\n\n<i>Hello</i>' },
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
  expect(root.querySelector('[data-app-total]')!.textContent).toBe('已投遞 2 筆等回覆 1有進展 1');
  expect([...root.querySelectorAll('tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([['104', '1', '0'], ['公司徵才網站', '1', '1']]);
  expect(root.textContent).toContain('C · Dev（21 天）');
  expect(root.textContent).toContain('1 筆沒有附上履歷');
  expect(root.querySelectorAll('[data-app-list] li')).toHaveLength(2);
  expect(root.querySelector('b')).toBeNull(); // company names are text, never markup
});

it('opens what was said to each company, and says so when nothing was kept', () => {
  const root = document.createElement('div');
  renderApplications(root, { ...view, applications: [...view.applications, { ...view.applications[1], company: 'C', letter: 'lost' }] });
  const [kept, none, lost] = [...root.querySelectorAll<HTMLDetailsElement>('.job-letter')];
  expect(kept.open).toBe(false);
  expect(kept.querySelector('summary')!.textContent).toBe('推薦信寫了什麼');
  expect(kept.querySelector('blockquote')!.textContent).toBe('Dear team,\n\n<i>Hello</i>');  // text, never markup
  expect(kept.textContent).toContain('主打 Gateway');
  expect(kept.textContent).toContain('沒有 EKS');
  expect(none.querySelector('summary')!.textContent).toBe('這筆沒有推薦信');
  expect(lost.querySelector('summary')!.textContent).toBe('推薦信（原文當時沒有存）');
  expect(lost.querySelector('blockquote')).toBeNull();
});

it('counts the systems behind company sites as one source, most used first', () => {
  const channel = (name: string, sent: number, answered: number) => ({ channel: name, sent, answered });
  expect(bySource([channel('104', 2, 0), channel('Workday', 1, 0), channel('Greenhouse', 1, 1), channel('Oracle HCM', 1, 1), channel('Michael Page', 2, 1), channel('LinkedIn', 1, 0)])).toEqual([
    { source: '公司徵才網站', sent: 3, answered: 2 }, { source: '104', sent: 2, answered: 0 }, { source: '獵頭 Michael Page', sent: 2, answered: 1 }, { source: 'LinkedIn', sent: 1, answered: 0 },
  ]);
});

it('an empty ledger says so', () => {
  const root = document.createElement('div');
  renderApplications(root, { applications: [], analysis: { ...view.analysis, total: 0 } });
  expect(root.textContent).toBe('還沒有投遞紀錄。');
});

it('every line of it has English, whatever the counts are', () => {
  const root = document.createElement('div');
  const statuses = { waiting: 8, progress: 3, withdrawn: 2, closed: 1, unknown: 1 };
  renderApplications(root, { applications: view.applications.flatMap((item) => [{ ...item, note: '', pitch: 'a', gap: 'b' }, { ...item, note: '', letter: 'lost' as const, pitch: '', gap: '', letter_text: '' }]), analysis: { ...view.analysis, byStatus: statuses } });
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const left: string[] = [];
  while (walker.nextNode()) { const text = translateLiteral(walker.currentNode.textContent!, dict); if (/[\u4e00-\u9fff]/.test(text)) left.push(text); }
  expect(left).toEqual([]);
});
