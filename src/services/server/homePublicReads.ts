import type { APIRoute } from 'astro';
import { createServerSnapshot } from './serverSnapshot';
import { readBlog } from './blog';
import { isDailyReading } from '../../scripts/seo/articleSeo';
import type { LineupVersion } from '../../scripts/market/benchmarkChain';
import type { BenchmarkMonitor } from '../../scripts/market/benchmarkMonitor';

const base = process.env.MAYA_SAWA_INTERNAL_URL || import.meta.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa';

async function fetchPublic(path: string, timeoutMs: number) {
  return fetch(base + path, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  });
}

export function publicJsonSnapshot<T>(path: string, freshMs: number, maxAgeMs: number, timeoutMs = 3_000) {
  return createServerSnapshot<T>(async () => {
    const response = await fetchPublic(path, timeoutMs);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }, { freshMs, maxAgeMs });
}

export function publicResponseSnapshot(path: string, freshMs: number, maxAgeMs: number, timeoutMs = 10_000, errorStatus = 502) {
  const read = createServerSnapshot(async () => {
    const response = await fetchPublic(path, timeoutMs);
    const value = {
      body: await response.text(),
      status: response.status,
      type: response.headers.get('Content-Type') || 'application/json',
    };
    if (!response.ok) throw new UpstreamResponse(value);
    return value;
  }, { freshMs, maxAgeMs });

  return async () => {
    try {
      return toResponse(await read());
    } catch (error) {
      if (error instanceof UpstreamResponse) return toResponse(error.value);
      return Response.json({ detail: 'Market data unavailable' }, { status: errorStatus, headers: { 'Cache-Control': 'no-store' } });
    }
  };
}

/** Visitors share one answer (kept as long as `freshMs` and `maxAgeMs` say); a signed-in reader gets their own from
 *  maya-sawa, which is never kept for anybody else. An expired sign-in reads as a visitor until the page has renewed it. */
export function visitorOrSignedIn(path: string, { freshMs = 0, maxAgeMs = 0, timeoutMs = 15_000 } = {}): APIRoute {
  const visitor = publicResponseSnapshot(path, freshMs, maxAgeMs, timeoutMs);
  return async ({ request }) => {
    const authorization = request.headers.get('authorization') ?? '';
    if (!/^bearer \S/i.test(authorization)) return visitor();
    try {
      const response = await fetch(base + path, { headers: { Accept: 'application/json', Authorization: authorization }, signal: AbortSignal.timeout(timeoutMs) });
      if (response.status === 401) return visitor();
      return toResponse({ body: await response.text(), status: response.status, type: response.headers.get('Content-Type') || 'application/json' });
    } catch {
      return Response.json({ detail: 'Market data unavailable' }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
    }
  };
}

type PublicResponse = { body: string; status: number; type: string };
class UpstreamResponse extends Error {
  constructor(readonly value: PublicResponse) {
    super(`HTTP ${value.status}`);
  }
}

function toResponse({ body, status, type }: PublicResponse) {
  return new Response(body || null, { status, headers: { 'Content-Type': type, 'Cache-Control': 'no-store' } });
}

export const homeArticles = createServerSnapshot(
  async () => (await readBlog('articles', 2_500)).filter((row: { id?: string; tags?: string[] }) => !isDailyReading(row)).slice(0, 4),
  { freshMs: 30_000, maxAgeMs: 120_000 },
);

export const homeMarketBrief = publicJsonSnapshot<any>('/market/dashboard/brief?format=json&lang=zh', 30_000, 300_000);

type BenchmarkRow = {
  code: string;
  company_name: string;
  segment: string;
  significance: string;
  report_year: number | null;
  report_url: string;
  financial_year: number | null;
  financial_url: string | null;
};
type BenchmarkOutlook = { analysis?: { content: string; revision: number; updated_at?: string } };

export const benchmarkRows = publicJsonSnapshot<BenchmarkRow[]>('/market/benchmark', 60_000, 600_000);
export const benchmarkVersions = publicJsonSnapshot<LineupVersion[]>('/market/benchmark/versions', 60_000, 600_000);
export const benchmarkOutlook = publicJsonSnapshot<BenchmarkOutlook>('/market/dashboard/analysis/AI?productType=outlook', 60_000, 600_000);
export const benchmarkMonitor = publicJsonSnapshot<BenchmarkMonitor>('/market/benchmark/monitor', 30_000, 300_000);
