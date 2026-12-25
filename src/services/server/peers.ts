import { englishNames } from './englishNames';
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

/** One comparison; only ask for ids from peerGroups(), so the cache stays as small as the list. Right after a release of the
 *  market server the answer can come without English names, so they are filled in here. */
export async function peerTable(id: string): Promise<PeerComparison> {
  if (!tables.has(id)) tables.set(id, publicJsonSnapshot<PeerComparison>(`/market/dashboard/peers/${id}`, 300_000, 3_600_000, 8_000));
  const table = await tables.get(id)!();
  if (table.companies.every(company => company.nameEn || !/[\u4e00-\u9fff]/.test(company.name))) return table;
  const name = await englishNames();
  return { ...table, companies: table.companies.map(company => ({ ...company, nameEn: company.nameEn ?? name(company.name) })) };
}
