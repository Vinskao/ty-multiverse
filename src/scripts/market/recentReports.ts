import { groupReportDocuments, reportDocumentGroupMeta, reportHasAnalyzableText, type MarketReport } from './reports';

type Direction = MarketReport['claims'][number]['direction'];
export type RecentReport = { id: string; title: string; meta: string; source: string | null; claims: { page: number; direction: Direction; claim: string }[] };

/** What the report list of /reports shows first, in the same order as the list the browser draws (renderMarketReports), with the
 *  first claims of each. Only public reports with two claims or more: one line alone says too little to read. */
export function recentReports(reports: readonly MarketReport[], limit = 12, claimsEach = 3, atLeast = 2): RecentReport[] {
  return groupReportDocuments(reports.filter(report => report.visibility === 'public' && reportHasAnalyzableText(report)))
    .map(group => ({ group, claims: group.reports.flatMap(report => report.claims ?? []) }))
    .filter(({ claims }) => claims.length >= atLeast)
    .slice(0, limit)
    .map(({ group, claims }) => ({
      id: group.reports[0].id,
      title: group.title,
      meta: reportDocumentGroupMeta(group),
      source: group.reports.find(({ source_url }) => source_url?.startsWith('https://'))?.source_url ?? null,
      claims: claims.slice(0, claimsEach).map(({ page, direction, claim }) => ({ page, direction, claim })),
    }));
}
