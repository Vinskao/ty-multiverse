import { formatNumber } from '../format/numbers';
import { TOOLS, type ToolId } from '../tools/catalog';

export type NorthStarWeek = { weekStart: string; weekEnd: string; activeReaders: number; returningReaders: number; events: Record<string, number> };

/** Owner readout: weekly returning research readers, newest week first (docs/NORTH_STAR.md). */
export function northStarLine(weeks: readonly NorthStarWeek[], lang: 'zh' | 'en'): string {
  if (!weeks.length) return lang === 'zh' ? '尚無讀者資料' : 'No reader data yet';
  const count = (value: number) => formatNumber(value, 'count');
  const [current, previous] = weeks;
  if (lang === 'zh') {
    const now = `本週回訪研究讀者 ${count(current.returningReaders)} 人（活躍 ${count(current.activeReaders)} 人）`;
    return previous ? `${now}· 上週 ${count(previous.returningReaders)} 人（活躍 ${count(previous.activeReaders)} 人）` : now;
  }
  const now = `Returning research readers this week: ${count(current.returningReaders)} (${count(current.activeReaders)} active)`;
  return previous ? `${now} · last week: ${count(previous.returningReaders)} (${count(previous.activeReaders)} active)` : now;
}

export type ToolVisits = { tool: string; visitors: number; users: number; sources: Record<string, number> };

/** Owner readout: people on the standalone entries in the last seven days, and where they came from (docs/STANDALONE_TOOLS.md). */
export function toolVisitLines(rows: readonly ToolVisits[], lang: 'zh' | 'en'): string[] {
  const count = (value: number) => formatNumber(value, 'count');
  const zh = lang === 'zh';
  if (!rows.length) return [zh ? '獨立入口近 7 天還沒有訪客' : 'No visitors on the standalone entries in the last 7 days'];
  return rows.map(row => {
    const name = TOOLS[row.tool as ToolId]?.[lang].question ?? row.tool;
    const from = Object.entries(row.sources).sort((a, b) => b[1] - a[1]).map(([source, people]) => `${source} ${count(people)}`).join(zh ? '、' : ', ');
    return zh ? `${name}　近 7 天 ${count(row.visitors)} 人，${count(row.users)} 人有操作（${from}）` : `${name} ${count(row.visitors)} people in 7 days, ${count(row.users)} used it (${from})`;
  });
}
