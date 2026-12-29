// Palais Levels: the power table (editable), the totals per faction and the characters by level (docs/PALAIS_SYSTEMS.md).
import type { Person } from '../../services/api/peopleService';
import { showThumb, type MediaUrls } from './media';
import { setPersonName } from './personName';
import { writeStatus, writeWait } from '../loading/loading';

export interface PowerRow { name: string; person: Partial<Person>; physic: number; magic: number; utility: number; total: number; bonus: number }
export interface Level { name: string; min: number; max: number; color: string }
export interface Powers { physicPower: number; magicPower: number; utilityPower: number }

const FACTIONS = ['Lily Palais', 'Libertad', 'Jardin des Dieux'];
const number = (value: unknown) => Number.parseInt(String(value ?? 0), 10) || 0;

/** A total that could not be read falls back to the plain abilities. */
export function toRow(person: Partial<Person>, total: number | undefined): PowerRow {
  const physic = number(person.physicPower), magic = number(person.magicPower), utility = number(person.utilityPower);
  const base = physic + magic + utility;
  const full = total && total > 0 ? total : base;
  return { name: person.name ?? '', person, physic, magic, utility, total: full, bonus: Math.max(0, full - base) };
}
export const ranked = (rows: PowerRow[]) => [...rows].sort((a, b) => b.total - a.total);

/** F to S are fixed; above that each level is 20 % wider than the one below, up to the strongest character. */
export function levelsUpTo(strongest: number): Level[] {
  const levels: Level[] = [
    { name: 'Level F', min: 0, max: 49, color: '#808080' }, { name: 'Level D', min: 50, max: 399, color: '#800080' },
    { name: 'Level C', min: 400, max: 899, color: '#0000FF' }, { name: 'Level B', min: 900, max: 1599, color: '#00FFFF' },
    { name: 'Level A', min: 1600, max: 2599, color: '#00FF00' }, { name: 'Level S', min: 2600, max: 3599, color: '#FFD700' },
  ];
  for (let min = 3600, index = 1, factor = 1.2; min <= strongest; index++, factor *= 1.2) {
    const max = min + Math.floor(1000 * factor) - 1;
    // Reds nine points of lightness apart, so neighbours can be told apart.
    levels.push({ name: `Level ${'S'.repeat(index + 1)}`, min, max, color: `hsl(0, 92%, ${Math.max(22, 78 - index * 9)}%)` });
    min = max + 1;
  }
  return levels;
}

export const factionTotals = (rows: PowerRow[]) => FACTIONS.map((faction) => {
  const members = rows.filter((row) => row.person.faction?.includes(faction));
  return { faction, count: members.length, total: members.reduce((sum, row) => sum + row.total, 0) };
});

/** The upper half of a column, in eight steps from light orange to dark red; the lower half keeps the normal colour. */
export function heat(value: number, values: number[]): string {
  const min = Math.min(...values), max = Math.max(...values);
  const share = max === min ? 0 : (value - min) / (max - min);
  if (share <= 0.5) return '';
  return ['#FFD9A0', '#FFB347', '#FF8C42', '#FF6B4A', '#FF4D4D', '#E62E2E', '#B81414', '#800000'][Math.min(7, Math.floor((share - 0.5) * 16))];
}

export function rankColor(index: number): string {
  if (index < 3) return '#FF4500';
  return ['#FF8C00', '#FFD700', '#32CD32', '#1E90FF', '#9370DB', '#FF69B4', '#20B2AA', '#FF6347', '#7B68EE'][Math.floor(index / 10)] ?? '#A0522D';
}

type Cells = (string | number)[][];
export function exportSheets(rows: PowerRow[], headers: string[], label: (row: PowerRow) => string, now = new Date()): { name: string; cells: Cells }[] {
  const totals = rows.map((row) => row.total);
  const ranges: [string, number, number][] = [['0-999', 0, 999], ['1000-1999', 1000, 1999], ['2000-2999', 2000, 2999], ['3000-3999', 3000, 3999], ['4000+', 4000, Infinity]];
  const armies = new Map<string, number>();
  for (const row of rows) armies.set(row.person.armyName || '未知', (armies.get(row.person.armyName || '未知') ?? 0) + 1);
  return [
    { name: '力表數據', cells: [headers, ...rows.map((row, index) => [index + 1, label(row), row.physic, row.magic, row.utility, row.bonus, row.total])] },
    { name: '統計信息', cells: [['戰力範圍', '角色數量'], ...ranges.map(([range, min, max]) => [range, totals.filter((total) => total >= min && total <= max).length])] },
    { name: '摘要報告', cells: [
      ['力表匯出報告'], [''], ['匯出時間', now.toLocaleString('zh-TW')], ['總角色數', rows.length], [''], ['戰力統計'],
      ['最高戰力', Math.max(0, ...totals)], ['最低戰力', totals.length ? Math.min(...totals) : 0], ['平均戰力', totals.length ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length) : 0],
      [''], ['軍隊分布'], ...[...armies].sort((a, b) => b[1] - a[1]),
    ] },
  ];
}

export interface LevelsDeps {
  people: () => Promise<Partial<Person>[]>;
  totals: (names: string[]) => Promise<Map<string, number>>;
  urls: () => Promise<MediaUrls>;
  /** Saves only the three figures; the backend keeps every field that is not sent. */
  save: (name: string, powers: Powers) => Promise<unknown>;
  /** The total after a change, not a remembered one. */
  freshTotal: (name: string) => Promise<number>;
  syncAll: () => Promise<number>;
  download: (sheets: ReturnType<typeof exportSheets>, file: string) => Promise<unknown>;
}

export async function mountLevels(root: HTMLElement, signal: AbortSignal, deps: LevelsDeps) {
  const $ = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
  const status = $('[data-status]'), table = $('[data-table]'), cards = $('[data-levels]');
  const syncButton = $<HTMLButtonElement>('[data-sync]'), exportButton = $<HTMLButtonElement>('[data-export]');
  let rows: PowerRow[] = [];
  let urls: MediaUrls | null = null;
  const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));
  const say = (text: string, kind: 'busy' | 'ok' | 'error' | '' = '') => { writeStatus(status, text, kind === 'busy'); status.dataset.kind = kind; status.hidden = !text; };

  function drawTotals() {
    for (const { faction, count, total } of factionTotals(rows)) {
      const box = $(`[data-faction="${faction}"]`);
      box.querySelector('[data-total]')!.textContent = total.toLocaleString();
      box.querySelector('[data-count]')!.textContent = `角色數：${count}`;
    }
  }

  function drawTable() {
    const body = table.querySelector('tbody')!;
    const columns = { physic: rows.map((r) => r.physic), magic: rows.map((r) => r.magic), utility: rows.map((r) => r.utility), bonus: rows.map((r) => r.bonus) };
    const unsaved = new Map([...body.querySelectorAll<HTMLTableRowElement>('tr[data-unsaved]')].map((line) => [line.dataset.name, line]));
    body.replaceChildren(...rows.map((row, index) => {
      const kept = unsaved.get(row.name); // somebody is still typing there
      const line = kept ?? make('tr');
      if (kept) { line.cells[0].textContent = String(index + 1); line.cells[0].style.color = rankColor(index); return line; }
      line.dataset.name = row.name;
      line.dataset.factionRow = FACTIONS.find((faction) => row.person.faction?.includes(faction)) ?? '';
      const rank = make('td', 'rank', String(index + 1));
      rank.style.color = rankColor(index);
      const name = make('td', 'who');
      setPersonName(name, { ...row.person, name: row.name || 'Unknown' });
      const input = (key: 'physic' | 'magic' | 'utility', label: string) => {
        const cell = make('td'), field = make('input');
        Object.assign(field, { type: 'number', min: '0', value: String(row[key]) });
        field.dataset.power = key;
        field.setAttribute('aria-label', label);
        field.style.color = heat(row[key], columns[key]);
        cell.append(field);
        return cell;
      };
      const bonus = make('td', 'bonus', String(row.bonus));
      bonus.style.color = heat(row.bonus, columns.bonus);
      const action = make('td'), button = make('button', 'btn is-outline', '更新');
      button.type = 'button';
      action.append(button);
      line.append(rank, name, input('physic', '物理戰力'), input('magic', '魔法戰力'), input('utility', '武器戰力'), bonus, make('td', 'total', String(row.total)), action);
      return line;
    }));
    table.hidden = false;
  }

  function drawLevels() {
    if (!urls) return;
    const found = urls;
    const shown = rows.filter((row) => row.total > 0 && found.has(row.name));
    cards.replaceChildren(...levelsUpTo(shown[0]?.total ?? 0).flatMap((level) => {
      const members = shown.filter((row) => row.total >= level.min && row.total <= level.max);
      if (!members.length) return [];
      const section = make('section', 'level-container');
      section.style.setProperty('--level', level.color);
      const grid = make('div', 'box-container');
      grid.append(...members.map((row) => {
        const card = make('figure', 'character-card'), pictures = make('div', 'pictures'), caption = make('figcaption');
        found.variants(row.name).forEach((file, index) => {
          const img = Object.assign(make('img'), { loading: 'lazy', decoding: 'async' } as const);
          if (index === 0) setPersonName(img, row.person); else img.alt = '';
          img.classList.toggle('shown', index === 0);
          showThumb(img, found, file);
          pictures.append(img);
        });
        const name = make('strong');
        setPersonName(name, row.person);
        caption.append(name, make('span', '', `屬性：${row.person.attributes || '—'}`), make('span', 'power', `總戰力：${row.total}`));
        card.append(pictures, caption);
        return card;
      }));
      section.append(make('h2', 'level-title', level.name), make('p', 'level-badge', `戰力：${level.min} - ${level.max}`), grid);
      return [section];
    }));
  }

  const draw = () => { rows = ranked(rows); drawTotals(); drawTable(); drawLevels(); };

  async function load() {
    say('正在讀取角色與戰力…', 'busy');
    root.setAttribute('aria-busy', 'true');
    try {
      const pictures = deps.urls().then((found) => { urls = found; }, () => { urls = null; });
      const people = (await deps.people()).filter((person) => person.name);
      if (!people.length) throw new Error('角色名單是空的');
      const totals = await deps.totals(people.map((person) => person.name!));
      if (signal.aborted) return;
      rows = people.map((person) => toRow(person, totals.get(person.name!)));
      draw();
      const missing = rows.filter((row) => !totals.has(row.name)).length;
      say(missing ? `有 ${missing} 位角色讀不到總戰力，先用能力值相加。` : '正在讀取角色圖片…', missing ? 'error' : 'busy');
      await pictures;
      if (signal.aborted) return;
      drawLevels();
      if (!urls) say('角色圖片清單讀取失敗，請重新整理頁面。', 'error'); else if (!missing) say('');
    } catch (error) {
      if (!signal.aborted) say(`載入失敗：${reason(error)}`, 'error');
    } finally {
      root.removeAttribute('aria-busy');
    }
  }

  const typed = (line: HTMLTableRowElement): Powers => {
    const read = (key: string) => Math.max(0, number(line.querySelector<HTMLInputElement>(`[data-power="${key}"]`)!.value));
    return { physicPower: read('physic'), magicPower: read('magic'), utilityPower: read('utility') };
  };

  table.addEventListener('input', (event) => {
    const line = (event.target as HTMLElement).closest('tr') as HTMLTableRowElement | null;
    const row = rows.find((item) => item.name === line?.dataset.name);
    if (!line || !row) return;
    const powers = typed(line);
    const changed = powers.physicPower !== row.physic || powers.magicPower !== row.magic || powers.utilityPower !== row.utility;
    line.toggleAttribute('data-unsaved', changed);
    // Whether the weapon suits the new figures is only known after saving, so this is an estimate.
    line.querySelector('.total')!.textContent = changed ? `≈ ${powers.physicPower + powers.magicPower + powers.utilityPower + row.bonus}` : String(row.total);
  }, { signal });

  table.addEventListener('click', async (event) => {
    const button = (event.target as HTMLElement).closest('button');
    const line = button?.closest('tr') as HTMLTableRowElement | null;
    const index = rows.findIndex((item) => item.name === line?.dataset.name);
    if (!button || !line || index < 0 || button.disabled) return;
    const name = rows[index].name, powers = typed(line);
    button.disabled = true;
    writeWait(button, '更新中…');
    try {
      await deps.save(name, powers);
      const total = await deps.freshTotal(name).catch(() => undefined);
      if (signal.aborted) return;
      const at = rows.findIndex((item) => item.name === name);
      rows[at] = toRow({ ...rows[at].person, ...powers }, total);
      line.removeAttribute('data-unsaved');
      draw();
      table.querySelector(`tr[data-name="${CSS.escape(name)}"]`)?.classList.add('save-success');
      say(`已更新 ${name}`, 'ok');
    } catch (error) {
      button.disabled = false;
      button.textContent = '更新';
      say(`更新失敗：${reason(error)}`, 'error');
    }
  }, { signal });

  async function during(button: HTMLButtonElement, label: string, failed: string, work: () => Promise<void>) {
    const normal = button.textContent;
    button.disabled = true;
    writeWait(button, label);
    try { await work(); } catch (error) { say(`${failed}：${reason(error)}`, 'error'); } finally { button.disabled = false; button.textContent = normal; }
  }
  syncButton.addEventListener('click', () => void during(syncButton, '同步中…', '同步全部失敗', async () => {
    const count = await deps.syncAll();
    await load();
    say(`已同步 ${count} 位角色`, 'ok');
  }), { signal });
  exportButton.addEventListener('click', () => void during(exportButton, '匯出中…', '匯出表格失敗', async () => {
    if (!rows.length) throw new Error('力表還沒載入完成');
    const headers = [...table.querySelectorAll('thead th')].slice(0, 7).map((cell) => cell.textContent?.trim() ?? '');
    const shownName = (row: PowerRow) => table.querySelector(`tr[data-name="${CSS.escape(row.name)}"] .who`)?.textContent || row.name;
    await deps.download(exportSheets(rows, headers, shownName), `力表_${new Date().toISOString().slice(0, 10)}.xlsx`);
    say('表格已匯出', 'ok');
  }), { signal });

  // One clock for every card that also has a fighting or ruined picture.
  const clock = setInterval(() => cards.querySelectorAll('.pictures').forEach((box) => {
    if (box.childElementCount < 2) return;
    const now = box.querySelector('.shown');
    now?.classList.remove('shown');
    (now?.nextElementSibling ?? box.firstElementChild)!.classList.add('shown');
  }), 2000);
  signal.addEventListener('abort', () => clearInterval(clock), { once: true });

  await load();
}
