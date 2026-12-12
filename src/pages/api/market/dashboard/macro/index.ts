import type { APIRoute } from 'astro';
import { publicResponseSnapshot } from '../../../../../services/server/homePublicReads';

const macroPath = (months: number) => `/market/dashboard/macro?historyMonths=${months}`;
const snapshots = new Map([12, 24, 60].map(months => [
  months, publicResponseSnapshot(macroPath(months), 60_000, 300_000, 25_000),
]));

export const GET: APIRoute = ({ url }) => {
  const historyMonths = Math.min(60, Math.max(12, Number(url.searchParams.get('historyMonths') || 24)));
  const read = snapshots.get(historyMonths) ?? publicResponseSnapshot(macroPath(historyMonths), 0, 0, 25_000);
  return read();
};
