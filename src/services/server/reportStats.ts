// Server-only: homepage numbers for the report library (reports, claims, sources, topic ranking).
// The report list is large and Maya Sawa runs on a small node, so the result is kept for ten minutes and a slow
// or failed request never stalls the page: the homepage shows the last good numbers, or no numbers at all.
import { summarizeReports, type ReportStats } from '../../scripts/market/reportStats';
import { recentReports, type RecentReport } from '../../scripts/market/recentReports';

const MAYA_SAWA_URL = process.env.MAYA_SAWA_INTERNAL_URL || import.meta.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa';
const TIMEOUT_MS = 2_500;
const FRESH_MS = 10 * 60 * 1000;

type Library = { stats: ReportStats; recent: RecentReport[] };
let lastGood: (Library & { at: number }) | null = null;
let inflight: Promise<Library> | null = null;

async function fetchLibrary(): Promise<Library> {
  const response = await fetch(`${MAYA_SAWA_URL}/market/reports`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const payload = await response.json() as { reports?: unknown };
  const reports = Array.isArray(payload.reports) ? payload.reports : [];
  const library = { stats: summarizeReports(reports), recent: recentReports(reports) };
  lastGood = { ...library, at: Date.now() };
  return library;
}

export const getReportStats = async (): Promise<ReportStats | null> => (await getLibrary())?.stats ?? null;
/** The first reports of the library, for the HTML of /reports: readable before any script runs. Empty while the market server is away. */
export const getRecentReports = async (): Promise<RecentReport[]> => (await getLibrary())?.recent ?? [];

async function getLibrary(): Promise<Library | null> {
  if (lastGood && Date.now() - lastGood.at < FRESH_MS) return lastGood;
  if (!inflight) inflight = fetchLibrary().finally(() => { inflight = null; });
  const request = inflight;
  if (lastGood && Date.now() - lastGood.at < 60 * 60_000) {
    void request.catch(() => undefined);
    return lastGood;
  }
  try {
    const value = await Promise.race([request, new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), TIMEOUT_MS))]);
    if (value !== undefined) return value;
  } catch (error) {
    console.error('Report statistics unavailable:', error);
  }
  request.catch(() => undefined); // a late failure after the timeout is already handled by the fallback
  return null;
}
