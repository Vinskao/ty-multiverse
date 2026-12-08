import { useEffect, useRef, useState } from 'react';
import { line, max, scaleLinear, scaleUtc, utcDay, utcFormat } from 'd3';
import { buildOperationsTimeline, type CommitSnapshot } from '../scripts/aiUsage/operationsTimeline';
import type { AiTokenUsageSummary } from '../services/api/aiUsageService';

const commitColor = '#458be0';
const costColor = '#c86a24';
const dateTick = utcFormat('%m/%d');

type UsageCost = Pick<AiTokenUsageSummary, 'period' | 'totalEstimatedCostUsd'>;

export default function OperationsTimelineChart({ usage, usageLoading }: { usage: ReadonlyArray<UsageCost>; usageLoading: boolean }) {
  const [lang, setLang] = useState<'zh' | 'en'>('en');
  const [snapshot, setSnapshot] = useState<CommitSnapshot | null | undefined>(undefined);
  const [width, setWidth] = useState(400);
  const plot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const appLang = (window as Window & { AppLang?: {
      get: () => string;
      onChange: (callback: () => void) => () => void;
    } }).AppLang;
    if (!appLang) return;
    const update = () => setLang(appLang.get() === 'zh' ? 'zh' : 'en');
    update();
    return appLang.onChange(update);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    fetch('/operations-commit-counts.json', { signal: controller.signal, cache: 'no-cache' })
      .then(response => response.ok ? response.json() : null)
      .then(setSnapshot)
      .catch(() => setSnapshot(null))
      .finally(() => window.clearTimeout(timeout));
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!plot.current || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(Math.floor(entry.contentRect.width));
    });
    observer.observe(plot.current);
    return () => observer.disconnect();
  }, []);

  const zh = lang === 'zh';
  const title = zh ? 'Git Commit 數量與 AI Token 費用' : 'Git commits and AI token cost';
  const commitLabel = zh ? 'Git Commit 數量（左軸）' : 'Git commits (left)';
  const costLabel = zh ? 'AI Token 估算費用（右軸，USD）' : 'Estimated AI token cost (right, USD)';
  const today = new Date().toISOString().slice(0, 10);
  const data = buildOperationsTimeline(usage, snapshot ?? null, today);
  const hasCommits = data.some(point => point.commits !== null);
  const hasCost = data.some(point => point.costUsd !== null);
  const chartHeight = 238;
  const bottom = 207;
  const top = 10;
  const left = 34;
  const right = Math.max(width - 49, left + 10);
  const x = scaleUtc().domain([new Date(data[0].day), utcDay.offset(new Date(today), 1)]).range([left, right]);
  const slot = (right - left) / data.length;
  const cx = (day: string) => x(new Date(day)) + slot / 2;
  const commitY = scaleLinear().domain([0, Math.max(1, max(data, point => point.commits ?? 0) ?? 0)]).nice(4).range([bottom, top]);
  const costY = scaleLinear().domain([0, Math.max(0.01, max(data, point => point.costUsd ?? 0) ?? 0)]).nice(4).range([bottom, top]);
  const costLine = line<(typeof data)[number]>()
    .defined(point => point.costUsd !== null)
    .x(point => cx(point.day))
    .y(point => costY(point.costUsd ?? 0))(data);
  const dollars = new Intl.NumberFormat(lang, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });

  return (
    <section style={{ maxWidth: 1000, margin: '1rem auto', minWidth: 0, padding: '.85rem', border: '1px solid var(--gray-800)', borderRadius: '.85rem' }}>
      <h3 style={{ margin: '0 0 .5rem', fontSize: '1rem' }}>{title}</h3>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.25rem 1rem', fontSize: '.8rem' }}>
        <span><span style={{ color: commitColor }} aria-hidden="true">■</span> {commitLabel}</span>
        <span><span style={{ color: costColor }} aria-hidden="true">━</span> {costLabel}</span>
      </div>
      <div style={{ color: 'var(--gray-300)', fontSize: '.75rem', marginTop: '.35rem' }}>
        {zh ? '完整可取得期間 · UTC · Git 僅計前端部署分支' : 'Full available history · UTC · Git covers the deployed frontend branch'}
        {data.length > 0 && <> · {data[0].day} – {data[data.length - 1].day}</>}
        {snapshot?.from && <> · {zh ? 'Git 截至' : 'Git through'} {snapshot.through}</>}
      </div>
      {snapshot === undefined && <p role="status" aria-busy="true">{zh ? '載入 Git 紀錄…' : 'Loading Git history…'}</p>}
      {snapshot === null && <p role="status">{zh ? 'Git 紀錄暫無資料' : 'Git history is unavailable'}</p>}
      {usageLoading && <p role="status" aria-busy="true">{zh ? '載入 AI 費用…' : 'Loading AI cost…'}</p>}
      {!usageLoading && usage.length === 0 && <p role="status">{zh ? 'AI 費用暫無資料' : 'AI cost data is unavailable'}</p>}
      <div ref={plot}>
        {(hasCommits || hasCost) && <svg role="img" aria-label={title} width="100%" height={chartHeight} viewBox={`0 0 ${width} ${chartHeight}`} style={{ display: 'block', color: 'var(--gray-200)' }}>
          {[0, 0.25, 0.5, 0.75, 1].map(fraction => {
            const y = bottom - fraction * (bottom - top);
            return <g key={fraction} fontSize="10" fill="currentColor">
              <line x1={left} x2={right} y1={y} y2={y} stroke="var(--gray-800)" />
              {hasCost && <text x={right + 5} y={y} dy=".32em">{dollars.format(costY.invert(y))}</text>}
            </g>;
          })}
          {hasCommits && commitY.ticks(4).filter(Number.isInteger).map(tick => (
            <text key={tick} x={left - 5} y={commitY(tick)} dy=".32em" textAnchor="end" fill="currentColor" fontSize="10">{tick}</text>
          ))}
          {x.ticks(width < 480 ? 3 : 6).map(date => (
            <text key={date.toISOString()} x={x(date)} y={bottom + 18} textAnchor="middle" fill="currentColor" fontSize="10">{dateTick(date)}</text>
          ))}
          {data.map(({ day, commits }) => commits === null ? null : (
            <rect key={day} x={cx(day) - slot * .35} y={commitY(commits)} width={slot * .7} height={bottom - commitY(commits)} fill={commitColor} />
          ))}
          <path d={costLine ?? undefined} fill="none" stroke={costColor} strokeWidth={2} />
          {data.map(({ day, costUsd }) => costUsd === null ? null : (
            <circle key={day} cx={cx(day)} cy={costY(costUsd)} r={1.5} fill={costColor} />
          ))}
          {data.map(({ day, commits, costUsd }) => (
            <rect key={day} x={x(new Date(day))} y={top} width={slot} height={bottom - top} fill="transparent">
              <title>{day} · {commitLabel} {commits ?? '—'} · {costLabel} {costUsd === null ? '—' : dollars.format(costUsd)}</title>
            </rect>
          ))}
        </svg>}
      </div>
    </section>
  );
}
