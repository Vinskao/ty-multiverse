import { publicJsonSnapshot } from './homePublicReads';
import { comparableGroups, type PeerComparison, type PeerGroup } from '../../scripts/market/peerComparison';

export const PEER_GROUP_ID = /^[a-z0-9][a-z0-9-]{1,47}$/;
type Listed = PeerGroup & { revision: number };
const list = publicJsonSnapshot<{ groups: Listed[] }>('/market/dashboard/peers', 60_000, 3_600_000, 8_000);
const tables = new Map<string, () => Promise<PeerComparison>>();

/** The groups in the order of the page. Throws while the market server is away. */
export async function peerGroups(): Promise<Listed[]> {
  const { groups } = await list();
  const written = new Set(groups.filter(group => group.revision > 0).map(group => group.id));
  return comparableGroups(groups, id => written.has(id)) as Listed[];
}

/** One comparison; only ask for ids from peerGroups(), so the cache stays as small as the list. */
export function peerTable(id: string): Promise<PeerComparison> {
  if (!tables.has(id)) tables.set(id, publicJsonSnapshot<PeerComparison>(`/market/dashboard/peers/${id}`, 300_000, 3_600_000, 8_000));
  return tables.get(id)!();
}
