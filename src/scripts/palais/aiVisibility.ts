// Text for the AI-search visibility panel at the top of /palais (docs/AI_VISIBILITY.md); tests/palais/aiVisibility.test.ts.
import { dayText } from '../format/dates';
export type Totals = { id: string; at: string; checked: number; appeared: number; unavailable: number; bestRank: number | null };
export type Cell = { keyword: string; platform: string; status: string; appeared: boolean; rank: number | null; cited: boolean; snippet: string; competitors: string[]; change: string };
export type PlatformTotals = { checked: number; appeared: number; bestRank: number | null };
export type SocialItem = { platform: string; metric: string; label: string; value: number; asOf: string; weekChange: number | null; comparedWith: string | null; sinceFirst: number | null; firstDay: string };
export type SocialView = { items: SocialItem[]; unavailable: { platform: string; reason: string }[]; today: string };

/** "+3（較 11/09）", "持平（較 11/09）", or since when it is recorded. Never shows 0 when there is nothing to compare with. */
export function socialChange(item: SocialItem): string {
  if (item.weekChange === null || !item.comparedWith) {
    return item.sinceFirst === null ? `自 ${dayText(item.firstDay, 'zh')} 起記錄`
      : `${item.sinceFirst > 0 ? '+' : ''}${item.sinceFirst}（自 ${dayText(item.firstDay, 'zh')} 起）`;
  }
  const since = `較 ${dayText(item.comparedWith, 'zh')}`;
  if (item.weekChange === 0) return `持平（${since}）`;
  return `${item.weekChange > 0 ? '+' : ''}${item.weekChange}（${since}）`;
}

export function socialTrend(item: SocialItem): 'up' | 'down' | 'flat' {
  const change = item.weekChange ?? item.sinceFirst ?? 0;
  return change > 0 ? 'up' : change < 0 ? 'down' : 'flat';
}

export type VisibilityView = {
  latest: Totals | null; previous: Totals | null; byPlatform: Record<string, PlatformTotals>; cells: Cell[];
  trend: Totals[]; pending: number; pendingByPlatform?: Record<string, PlatformTotals & { unavailable: number; week: string }>; social?: SocialView | null; week?: string; thisWeek?: string[]; fixes: { runId: string; at: string | null; items: string[] }[];
};

export const PLATFORM_NAMES: Record<string, string> = { chatgpt: 'ChatGPT', grok: 'Grok', gemini: 'Gemini', claude: 'Claude', codex: 'Codex' };

const LIVE_PLATFORMS = ['gemini', 'claude', 'codex'];

/** Cards and columns in a fixed order. Gemini, Claude and Codex always show; ChatGPT (needs API credit) and Grok (retired)
 *  only when the latest accepted run actually has cells for them. */
export function visiblePlatforms(cells: Cell[]): string[] {
  return Object.keys(PLATFORM_NAMES).filter((platform) => LIVE_PLATFORMS.includes(platform) || cells.some((cell) => cell.platform === platform));
}

export type PendingTotals = PlatformTotals & { unavailable: number; week: string };

/** What one platform card says: accepted counts, a not-yet-counted Codex run, or why nothing could be checked. */
export function platformCard(platform: string, totals: PlatformTotals | undefined, pending: PendingTotals | undefined, cells: Cell[]): { num: string; note: string; off: boolean; detail: string } {
  if (platform === 'grok') return { num: '已棄用', note: '', off: true, detail: '' };
  if (!isPlatformLive(platform, totals)) return { num: '暫停', note: '需 API 額度', off: true, detail: '' };
  if (totals?.checked) return { num: `${totals.appeared}/${totals.checked}`, note: totals.bestRank ? `最佳 #${totals.bestRank}` : '格出現', off: false, detail: '' };
  if (pending && (pending.checked || pending.unavailable)) {
    return { num: pending.checked ? `待審 ${pending.appeared}/${pending.checked}` : '待審', note: '已送出，審核通過後才計入', off: false, detail: '' };
  }
  const reason = cells.find((cell) => cell.platform === platform && cell.status !== 'checked' && cell.snippet)?.snippet.trim();
  if (reason) return { num: '—', note: `本週無法檢視：${reason.length > 40 ? `${reason.slice(0, 40)}…` : reason}`, off: false, detail: reason };
  return { num: '—', note: platform === 'codex' ? '本週尚未送件' : '本週無法檢視', off: false, detail: '' };
}

export function isPlatformLive(platform: string, totals?: PlatformTotals): boolean {
  return AUTO_PLATFORMS.includes(platform) || platform === 'codex' || !!totals?.checked;
}

export function headline(view: VisibilityView): string {
  if (!view.latest) return `尚無已審核的檢視結果${view.pending ? `（${view.pending} 份待審）` : ''}`;
  const { checked, appeared, unavailable, bestRank } = view.latest;
  const parts = [`出現 ${appeared}/${checked} 格${view.previous ? `（上次 ${view.previous.appeared}/${view.previous.checked}）` : ''}`];
  if (bestRank) parts.push(`最佳名次 #${bestRank}`);
  if (unavailable) parts.push(`${unavailable} 格無法檢視`);
  return parts.join(' · ');
}

const ARROWS: Record<string, string> = { up: ' ▲', down: ' ▼', lost: ' 消失', new: ' 新' };

export function cellLabel(cell: Cell): string {
  if (cell.status !== 'checked') return '無法檢視';
  if (!cell.appeared) return cell.change === 'lost' ? '未出現 消失' : '未出現';
  return `${cell.rank ? `#${cell.rank}` : '出現'}${ARROWS[cell.change] ?? ''}`;
}

export function platformLine(platform: string, totals: PlatformTotals | undefined): string {
  const name = PLATFORM_NAMES[platform] ?? platform;
  if (platform === 'grok') return 'Grok 已棄用';
  if (!isPlatformLive(platform, totals)) return `${name} 暫停（需 API 額度）`;
  if (!totals || !totals.checked) return `${name} 無法檢視`;
  return `${name} ${totals.appeared}/${totals.checked}${totals.bestRank ? ` · #${totals.bestRank}` : ''}`;
}

/** Platforms whose checks go directly into the accepted results. */
export const AUTO_PLATFORMS = ['gemini', 'claude'];
