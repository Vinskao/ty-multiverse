import { describe, expect, it } from 'vitest';
import { buildOperationsTimeline } from '../../src/scripts/aiUsage/operationsTimeline';
import { summarizeCommitDays } from '../../scripts/generate-commit-counts.mjs';

describe('operations timeline', () => {
  it('counts Git committer timestamps by UTC date and records the snapshot cutoff', () => {
    const seconds = (date: string) => Date.parse(date) / 1000;
    expect(summarizeCommitDays([
      seconds('2026-12-06T23:59:59Z'), seconds('2026-12-07T00:00:00Z'),
      seconds('2026-12-07T11:00:00Z'),
    ], '2026-12-08')).toEqual({
      from: '2026-12-06', through: '2026-12-08', counts: { '2026-12-06': 1, '2026-12-07': 2 },
    });
  });

  it('uses consecutive shared dates, sums model costs and keeps data beyond the Git cutoff unknown', () => {
    expect(buildOperationsTimeline([
      { period: '2026-12-06', totalEstimatedCostUsd: 1.25 },
      { period: '2026-12-06', totalEstimatedCostUsd: 2.5 },
      { period: '2026-12-08', totalEstimatedCostUsd: 1 },
    ], { from: '2026-12-06', through: '2026-12-07', counts: { '2026-12-06': 2 } },
    '2026-12-08', 4)).toEqual([
      { day: '2026-12-05', commits: null, costUsd: null },
      { day: '2026-12-06', commits: 2, costUsd: 3.75 },
      { day: '2026-12-07', commits: 0, costUsd: 0 },
      { day: '2026-12-08', commits: null, costUsd: 1 },
    ]);
  });

  it('shows the full available history by default instead of trimming it to 90 days', () => {
    const timeline = buildOperationsTimeline([
      { period: '2025-01-02', totalEstimatedCostUsd: 1 },
      { period: '2026-12-08', totalEstimatedCostUsd: 2 },
    ], { from: '2024-12-31', through: '2026-12-07', counts: { '2024-12-31': 1 } }, '2026-12-08');

    expect(timeline[0]).toEqual({ day: '2024-12-31', commits: 1, costUsd: null });
    expect(timeline).toHaveLength(708);
    expect(timeline.at(-1)).toEqual({ day: '2026-12-08', commits: null, costUsd: 2 });
  });
});
