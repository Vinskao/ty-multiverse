let cached: { at: number; names: Map<string, string> } | null = null;

/** Company names by record code (from the industry groups), kept ten minutes. An outage gives the last list, or an empty one. */
export async function stockNames(fetcher: typeof fetch = fetch): Promise<Map<string, string>> {
  if (cached && Date.now() - cached.at < 600_000) return cached.names;
  try {
    const base = (process.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa').replace(/\/$/, '');
    const response = await fetcher(`${base}/market/dashboard/industries`, { signal: AbortSignal.timeout(3000) });
    if (!response.ok) throw new Error(String(response.status));
    const { groups } = await response.json() as { groups: { members: { recordCode: string; name: string }[] }[] };
    cached = { at: Date.now(), names: new Map(groups.flatMap((group) => group.members.map((m) => [m.recordCode, m.name] as const))) };
  } catch { /* the article still shows, with codes in place of names */ }
  return cached?.names ?? new Map();
}
