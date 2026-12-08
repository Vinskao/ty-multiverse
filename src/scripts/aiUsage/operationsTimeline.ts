import { utcDay } from 'd3';
import type { AiTokenUsageSummary } from '../../services/api/aiUsageService';

export interface CommitSnapshot {
  from: string | null;
  through: string;
  counts: Record<string, number>;
}

export function buildOperationsTimeline(
  usage: ReadonlyArray<Pick<AiTokenUsageSummary, 'period' | 'totalEstimatedCostUsd'>>,
  snapshot: CommitSnapshot | null,
  through: string,
  days = 90,
) {
  const costByDay = new Map<string, number>();
  for (const { period, totalEstimatedCostUsd } of usage) {
    costByDay.set(period, (costByDay.get(period) ?? 0) + totalEstimatedCostUsd);
  }
  const costDates = [...costByDay.keys()].sort();
  const costFrom = costDates[0];
  const costThrough = costDates.at(-1);
  const end = utcDay.offset(new Date(through), 1);
  return utcDay.range(utcDay.offset(end, -days), end).map((date) => {
    const day = date.toISOString().slice(0, 10);
    return {
      day,
      commits: snapshot?.from && day >= snapshot.from && day <= snapshot.through
        ? snapshot.counts[day] ?? 0 : null,
      costUsd: costFrom && costThrough && day >= costFrom && day <= costThrough
        ? costByDay.get(day) ?? 0 : null,
    };
  });
}
