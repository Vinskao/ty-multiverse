// A nav bar search hit links to /stocks/?stock=CODE&name=NAME&tab=research: select that stock and tab once.
// Codes outside the holdings list (benchmark companies such as 2330) open from code and name alone, as Taiwan stocks.
const TABS = ['price', 'institutional', 'margin', 'ownership', 'fundamentals', 'research', 'ai-analysis', 'targets'];

type DeepLink = { code: string; name: string; tab: string | null; market?: string };
export function stockDeepLink(search: string): DeepLink | null {
  const params = new URLSearchParams(search);
  const code = params.get('stock')?.trim();
  if (!code) return null;
  const tab = params.get('tab');
  const market = params.get('market')?.trim().toUpperCase() ?? '';
  return { code, name: params.get('name')?.trim() || code, tab: tab && TABS.includes(tab) ? tab : null, ...(/^[A-Z]{2}$/.test(market) && market !== 'TW' ? { market } : {}) };
}

/** The address behind "share this stock": opens its AI analysis. Futures and crypto have no analysis of their own. */
export function stockSharePath(item: { code: string; name: string; market?: string | null; productType?: string }): string | null {
  const code = item.code.toUpperCase();
  const market = String(item.market || 'TW').toUpperCase();
  if (item.productType !== 'stock' || !/^[A-Z0-9.]{1,12}$/.test(code) || !/^[A-Z]{2}$/.test(market)) return null;
  return `/stocks/?${new URLSearchParams({ stock: code, ...(market === 'TW' ? {} : { market }), ...(item.name && item.name !== code ? { name: item.name } : {}), tab: 'ai-analysis' })}`;
}

/** Title and picture of a shared stock address. The name in the address is not used: anybody could write anything there. */
export function stockPreview(search: string, groups: unknown): { title: string; image: string } | null {
  const link = stockDeepLink(search);
  const record = link && `${link.code.toUpperCase()}${link.market ? `-${link.market}` : ''}`;
  if (!record || !/^[A-Z0-9]{1,12}(-[A-Z]{2})?$/.test(record)) return null;
  const name = nameInGroups(groups, record);
  return { title: `${link.code.toUpperCase()}${name ? ` ${name}` : ''}｜AI 分析與研究｜TY 市場研究室`, image: `/api/share-image/stock/${record}.png` };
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
