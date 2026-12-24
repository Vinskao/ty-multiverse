// A nav bar search hit links to /stocks/?stock=CODE&name=NAME&tab=research: select that stock and tab once.
// Codes outside the holdings list (benchmark companies such as 2330) open from code and name alone, as Taiwan stocks.
const TABS = ['price', 'institutional', 'margin', 'ownership', 'fundamentals', 'research', 'ai-analysis', 'targets'];

export function stockDeepLink(search: string): { code: string; name: string; tab: string | null } | null {
  const params = new URLSearchParams(search);
  const code = params.get('stock')?.trim();
  if (!code) return null;
  const tab = params.get('tab');
  return { code, name: params.get('name')?.trim() || code, tab: tab && TABS.includes(tab) ? tab : null };
}

/** A short link such as /stocks/?stock=2330 (LINE replies) carries no name; the industry groups know it. */
export function nameInGroups(payload: unknown, code: string): string | null {
  const groups = (payload as { groups?: { members?: { recordCode?: string; name?: string }[] }[] } | null)?.groups;
  if (!Array.isArray(groups)) return null;
  return groups.flatMap(group => group.members ?? []).find(member => member.recordCode === code)?.name?.trim() || null;
}

let taken = '';
/** The link in the address, once per address: the list is drawn again every few minutes. */
export function takeStockDeepLink(search: string) {
  if (search === taken) return null;
  taken = search;
  return stockDeepLink(search);
}
