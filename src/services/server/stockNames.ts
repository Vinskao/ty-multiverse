let cached: { at: number; names: Map<string, string> } | null = null;

// Research records often repeat the code or add a note: 「台達電 2308（電源與散熱）」 -> 「台達電」 (same rule as maya-sawa company_names.py).
const plainName = (name: string | null, code: string) =>
  (name ?? '').split(/[（(]/)[0].replace(new RegExp(`\\s*\\b${code.split('-')[0]}\\b.*$`), '').trim();

/** Company names by record code: industry groups first, research records for the rest. Kept ten minutes once both answered. */
export async function stockNames(fetcher: typeof fetch = fetch): Promise<Map<string, string>> {
  if (cached && Date.now() - cached.at < 600_000) return cached.names;
  const base = (process.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa').replace(/\/$/, '');
  const read = async (path: string) => {
    const response = await fetcher(`${base}/market/dashboard/${path}`, { signal: AbortSignal.timeout(3000) });
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  };
  const [research, industries] = await Promise.allSettled([
    read('research').then(({ records }: { records: { code: string; name: string | null }[] }) =>
      records.map((row) => [row.code, plainName(row.name, row.code)] as const).filter(([, name]) => name)),
    read('industries').then(({ groups }: { groups: { members: { recordCode: string; name: string }[] }[] }) =>
      groups.flatMap((group) => group.members.map((member) => [member.recordCode, member.name] as const))),
  ]);
  // Later entries win; a list that failed leaves codes in place of names, and the article still shows.
  const names = new Map([...(cached?.names ?? []), ...[research, industries].flatMap((list) => (list.status === 'fulfilled' ? list.value : []))]);
  if (research.status === 'fulfilled' && industries.status === 'fulfilled') cached = { at: Date.now(), names };
  return names;
}
