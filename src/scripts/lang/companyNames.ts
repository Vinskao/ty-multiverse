// Official English short names of Taiwan companies (maya-sawa /market/dashboard/company-names). Kept in the browser for a
// day: about two thousand names that change a few times a year.
const KEY = 'company_names_en', DAY = 86_400_000;

export async function companyNames(now = Date.now()): Promise<Record<string, string> | null> {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (kept && now - kept.at < DAY) return kept.names;
  } catch { /* unreadable or blocked storage: ask */ }
  try {
    const answer = await fetch('/api/market/dashboard/company-names', { signal: AbortSignal.timeout(20_000) });
    if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
    const { names } = await answer.json() as { names: Record<string, string> };
    if (!names || !Object.keys(names).length) return null;
    try { localStorage.setItem(KEY, JSON.stringify({ at: now, names })); } catch { /* full: ask again next time */ }
    return names;
  } catch (error) { console.warn('English company names unavailable', error); return null; }
}
