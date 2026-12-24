import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exportSheets, factionTotals, heat, levelsUpTo, mountLevels, rankColor, ranked, toRow, type LevelsDeps } from '../../src/scripts/palais/levels';
import { mountWall, splitWall } from '../../src/scripts/palais/wall';
import { mediaUrls } from '../../src/scripts/palais/media';

const person = (name: string, faction = 'Lily Palais', extra = {}) => ({ name, faction, armyName: 'Phénix', attributes: '光', physicPower: 100, magicPower: 200, utilityPower: 300, ...extra });

describe('power rules', () => {
  it('shows the weapon bonus, and the plain abilities when the total is unknown', () => {
    expect(toRow(person('A'), 900)).toMatchObject({ physic: 100, magic: 200, utility: 300, total: 900, bonus: 300 });
    expect(toRow(person('A'), undefined)).toMatchObject({ total: 600, bonus: 0 });
    expect(toRow(person('A'), 0).total).toBe(600);
  });
  it('covers every power with one level and no gaps', () => {
    const levels = levelsUpTo(30000);
    expect(levels[0].min).toBe(0);
    levels.slice(1).forEach((level, index) => expect(level.min).toBe(levels[index].max + 1));
    expect(levels.at(-1)!.max).toBeGreaterThanOrEqual(30000);
    expect(levelsUpTo(3599).at(-1)!.name).toBe('Level S');
    expect(levelsUpTo(3600).at(-1)).toMatchObject({ name: 'Level SS', min: 3600, max: 4799 });
  });
  it('adds up the three factions', () => {
    expect(factionTotals([toRow(person('A'), 900), toRow(person('B', 'Libertad'), 700), toRow(person('C'), 1)])).toEqual([
      { faction: 'Lily Palais', count: 2, total: 901 }, { faction: 'Libertad', count: 1, total: 700 }, { faction: 'Jardin des Dieux', count: 0, total: 0 },
    ]);
  });
  it('colours only the upper half and always has a rank colour', () => {
    expect(heat(5, [5, 5])).toBe('');
    expect(heat(50, [0, 100])).toBe('');
    expect(heat(51, [0, 100])).toBe('#FFD9A0');
    expect(heat(100, [0, 100])).toBe('#800000');
    expect([0, 3, 10, 89, 90, 180].map(rankColor)).toEqual(['#FF4500', '#FF8C00', '#FFD700', '#7B68EE', '#A0522D', '#A0522D']);
  });
  it('exports the armies, not the names', () => {
    const rows = ranked([toRow(person('A'), 900), toRow(person('B', 'x', { armyName: '王' }), 4200), toRow(person('C'), 800)]);
    const [data, ranges, summary] = exportSheets(rows, ['h'], (row) => row.name.toLowerCase(), new Date(0));
    expect(data.cells[1]).toEqual([1, 'b', 100, 200, 300, 3600, 4200]);
    expect(ranges.cells.slice(1).map((line) => line[1])).toEqual([2, 0, 0, 0, 1]);
    expect(summary.cells.slice(-2)).toEqual([['Phénix', 2], ['王', 1]]);
  });
});

const page = `<div id="root"><button data-sync>同步全部</button><button data-export>匯出表格</button><p data-status></p>
${['Lily Palais', 'Libertad', 'Jardin des Dieux'].map((f) => `<div data-faction="${f}"><b data-total></b><i data-count></i></div>`).join('')}
<table data-table hidden><thead><tr>${'排行,角色名稱,物理戰力,魔法戰力,武器戰力,武器加成,總戰力,操作'.split(',').map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody></tbody></table><div data-levels></div></div>`;
const urls = mediaUrls('https://x.test', { images: { Ann: 1, AnnRuined: 1, Bea: 1 }, videos: {}, builtAt: 0 });

describe('levels page', () => {
  let root: HTMLElement;
  let deps: LevelsDeps;
  let stop: AbortController;
  const text = (selector: string) => root.querySelector(selector)?.textContent;
  const names = () => [...root.querySelectorAll<HTMLElement>('tbody tr')].map((line) => line.dataset.name);
  const settle = () => vi.advanceTimersByTimeAsync(0);
  const type = (name: string, key: string, value: string) => {
    const field = root.querySelector<HTMLInputElement>(`tr[data-name="${name}"] [data-power="${key}"]`)!;
    field.value = value;
    field.dispatchEvent(new Event('input', { bubbles: true }));
  };
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('CSS', { escape: (value: string) => value });
    document.body.innerHTML = page;
    root = document.getElementById('root')!;
    stop = new AbortController();
    deps = {
      people: async () => [person('Bea', 'Libertad'), person('Ann', 'Lily Palais', { firstName: '安', lastName: '林' }), person('Cat')],
      totals: async () => new Map([['Ann', 2000], ['Bea', 900], ['Cat', 700]]),
      urls: async () => urls,
      save: vi.fn(async () => undefined),
      freshTotal: async () => 5000,
      syncAll: async () => 3,
      download: vi.fn(async () => undefined),
    };
  });

  it('ranks everybody, but shows cards only for those with a picture', async () => {
    await mountLevels(root, stop.signal, deps);
    expect(names()).toEqual(['Ann', 'Bea', 'Cat']);
    expect(root.querySelectorAll('.character-card')).toHaveLength(2);
    expect([...root.querySelectorAll('.level-title')].map((title) => title.textContent)).toEqual(['Level B', 'Level A']);
    expect(text('[data-faction="Libertad"] [data-total]')).toBe('900');
    expect(text('[data-status]')).toBe('');
  });

  it('saves only the three figures, shows the new total and keeps the faction totals right', async () => {
    await mountLevels(root, stop.signal, deps);
    type('Bea', 'physic', '3000');
    expect(text('tr[data-name="Bea"] .total')).toBe('≈ 3800');
    type('Cat', 'magic', '7'); // still being typed while Bea is saved
    root.querySelector<HTMLButtonElement>('tr[data-name="Bea"] button')!.click();
    await settle();
    expect(deps.save).toHaveBeenCalledWith('Bea', { physicPower: 3000, magicPower: 200, utilityPower: 300 });
    expect(names()).toEqual(['Bea', 'Ann', 'Cat']);
    expect(text('tr[data-name="Bea"] .total')).toBe('5000');
    expect(text('[data-faction="Libertad"] [data-total]')).toBe((5000).toLocaleString());
    expect(text('[data-faction="Lily Palais"] [data-total]')).toBe((2700).toLocaleString());
    expect(root.querySelector<HTMLInputElement>('tr[data-name="Cat"] [data-power="magic"]')!.value).toBe('7');
  });

  it('keeps what was typed when saving fails', async () => {
    deps.save = async () => { throw new Error('沒有權限'); };
    await mountLevels(root, stop.signal, deps);
    type('Bea', 'physic', '3000');
    root.querySelector<HTMLButtonElement>('tr[data-name="Bea"] button')!.click();
    await settle();
    expect(text('[data-status]')).toBe('更新失敗：沒有權限');
    expect(root.querySelector<HTMLInputElement>('tr[data-name="Bea"] [data-power="physic"]')!.value).toBe('3000');
    expect(root.querySelector<HTMLButtonElement>('tr[data-name="Bea"] button')!.disabled).toBe(false);
  });

  it('exports with the names on screen, and reports a sync', async () => {
    await mountLevels(root, stop.signal, deps);
    root.querySelector<HTMLButtonElement>('[data-export]')!.click();
    await settle();
    const [sheets, file] = vi.mocked(deps.download).mock.calls[0];
    expect(sheets[0].cells[0]).toEqual(['排行', '角色名稱', '物理戰力', '魔法戰力', '武器戰力', '武器加成', '總戰力']);
    expect(sheets[0].cells[1][1]).toBe(root.querySelector('tr[data-name="Ann"] .who')!.textContent);
    expect(file).toMatch(/^力表_\d{4}-\d\d-\d\d\.xlsx$/);
    root.querySelector<HTMLButtonElement>('[data-sync]')!.click();
    await settle();
    expect(text('[data-status]')).toBe('已同步 3 位角色');
  });

  it('alternates pictures with one clock that stops when leaving', async () => {
    await mountLevels(root, stop.signal, deps);
    const shown = () => [...root.querySelectorAll('.pictures .shown')].map((img) => (img as HTMLImageElement).src.replace(/.*\/|\?.*/g, ''));
    expect(shown()).toEqual(['Bea.webp', 'Ann.webp']);
    vi.advanceTimersByTime(2000);
    expect(shown()).toEqual(['Bea.webp', 'AnnRuined.webp']);
    stop.abort();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('still shows the table without the picture list, and says when nothing can be read', async () => {
    deps.urls = async () => { throw new Error('down'); };
    await mountLevels(root, stop.signal, deps);
    expect(names()).toHaveLength(3);
    expect(text('[data-status]')).toBe('角色圖片清單讀取失敗，請重新整理頁面。');
    deps.people = async () => { throw new Error('HTTP 503'); };
    await mountLevels(root, stop.signal, deps);
    expect(text('[data-status]')).toBe('載入失敗：HTTP 503');
  });
});

describe('character wall', () => {
  it('puts a third in front and reloads on request', async () => {
    vi.useFakeTimers();
    expect(splitWall(['a', 'b', 'c', 'd'])).toEqual({ front: ['a', 'b'], back: ['c', 'd'] });
    document.body.innerHTML = '<div id="wall"><p data-status></p><button data-refresh></button><div data-front></div><div data-back></div></div>';
    const root = document.getElementById('wall')!, stop = new AbortController();
    const files = vi.fn(async (_refresh: boolean) => ({ files: ['Ann', 'AnnRuined', 'Bea'], urls }));
    await mountWall(root, stop.signal, { files });
    expect(root.querySelectorAll('[data-front] img')).toHaveLength(1);
    expect(root.querySelectorAll('[data-back] img')).toHaveLength(2);
    root.querySelector('button')!.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(files.mock.calls.map(([refresh]) => refresh)).toEqual([false, true]);
    files.mockRejectedValueOnce(new Error('down'));
    root.querySelector('button')!.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(root.querySelector('[data-status]')!.textContent).toBe('角色牆載入失敗，請按「刷新牆面」再試一次。');
    stop.abort();
    expect(vi.getTimerCount()).toBe(0);
  });
});
