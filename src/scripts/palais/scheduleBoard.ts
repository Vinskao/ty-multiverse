// "排程總表" in the Palais (docs/PALAIS_SYSTEMS.md): did every schedule run? The list and the verdict come from maya-sawa.
import { momentText } from '../format/dates';

type Words = { zh: string; en: string };
export type ScheduleState = 'failed' | 'late' | 'ok' | 'waiting' | 'off' | 'unseen';
export type ScheduleRow = { id: string; place: string; name: Words; when: Words; model: string; state: ScheduleState; lastAt: string | null };
export type ScheduleView = { at: string; schedules: ScheduleRow[]; unregistered: { name: string; lastAt: string }[] };

const PLACE: Record<string, Words> = { claude: { zh: 'Claude', en: 'Claude' }, chatgpt: { zh: 'ChatGPT', en: 'ChatGPT' }, codex: { zh: 'Codex（電腦）', en: 'Codex (computer)' },
  muse: { zh: 'Muse', en: 'Muse' }, github: { zh: 'GitHub', en: 'GitHub' }, server: { zh: '伺服器', en: 'Server' } };
const STATE: Record<ScheduleState, Words> = { failed: { zh: '失敗', en: 'Failed' }, late: { zh: '沒按時跑', en: 'Did not run' }, ok: { zh: '正常', en: 'Fine' },
  waiting: { zh: '等第一次', en: 'First run to come' }, off: { zh: '沒有啟用', en: 'Not in use' }, unseen: { zh: '看不到', en: 'Not visible' } };
const ORDER = Object.keys(STATE);
const make = <T extends keyof HTMLElementTagNameMap>(tag: T, text = '', className = '') => { const node = document.createElement(tag); if (className) node.className = className; node.textContent = text; return node; };
export const isTrouble = (row: ScheduleRow) => row.state === 'failed' || row.state === 'late';

function line(row: ScheduleRow, lang: 'zh' | 'en', withPlace = false): HTMLElement {
  const item = make('li');
  item.dataset.state = row.state;
  const place = PLACE[row.place]?.[lang] ?? row.place;
  const model = row.model === 'conversation' ? (lang === 'zh' ? '沿用對話的模型' : 'Model of the conversation') : row.model;
  const last = row.lastAt ? `${lang === 'zh' ? '最近' : 'Last'} ${momentText(row.lastAt, lang)}` : '';
  item.append(make('strong', row.name[lang]), make('span', STATE[row.state][lang], 'schedule-state'),
    make('span', [withPlace ? place : '', row.when[lang], model].filter(Boolean).join(lang === 'zh' ? '｜' : ' · '), 'schedule-when'), make('span', last, 'schedule-last'));
  return item;
}
const list = (rows: ScheduleRow[], lang: 'zh' | 'en', withPlace = false) => {
  const found = make('ul', '', 'schedule-list');
  found.append(...[...rows].sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state)).map(row => line(row, lang, withPlace)));
  return found;
};

/** What went wrong is always open; each place is one line that says how it is doing. A place the reader opened stays open. */
export function renderSchedules(box: HTMLElement, view: ScheduleView, lang: 'zh' | 'en'): void {
  const zh = lang === 'zh';
  const opened = new Set([...box.querySelectorAll<HTMLDetailsElement>('details[open]')].map(one => one.dataset.place));
  const trouble = view.schedules.filter(isTrouble);
  const seen = view.schedules.filter(row => row.state === 'ok').length;
  const summary = make('p', trouble.length ? (zh ? `${trouble.length} 個沒跑好，${seen} 個正常` : `${trouble.length} need a look, ${seen} fine`)
    : (zh ? `${seen} 個正常，沒有遲到或失敗` : `${seen} fine, none late or failed`), 'schedule-summary');
  summary.dataset.trouble = String(trouble.length > 0);
  const parts: HTMLElement[] = [summary];
  if (trouble.length) parts.push(list(trouble, lang, true));
  if (view.unregistered.length) parts.push(make('p', `${zh ? '沒有登記的排程：' : 'Schedules nobody registered: '}${view.unregistered.map(one => one.name).join(zh ? '、' : ', ')}`, 'schedule-stranger'));
  for (const place of Object.keys(PLACE)) {
    const rows = view.schedules.filter(row => row.place === place);
    if (!rows.length) continue;
    const bad = rows.filter(isTrouble).length, fine = rows.filter(row => row.state === 'ok').length;
    const fold = make('details'), head = make('summary');
    fold.dataset.place = place;
    fold.open = opened.has(place);
    head.append(make('span', PLACE[place][lang]), make('b', bad ? (zh ? `${bad} 個沒跑好` : `${bad} need a look`) : fine ? (zh ? `${fine}／${rows.length} 正常` : `${fine} of ${rows.length} fine`) : (zh ? `${rows.length} 個，看不到有沒有跑` : `${rows.length}, runs not visible`)));
    head.dataset.trouble = String(bad > 0);
    fold.append(head, list(rows, lang));
    parts.push(fold);
  }
  box.replaceChildren(...parts);
}
