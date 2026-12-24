// Where a visitor of a standalone entry came from, for the owner's count (docs/STANDALONE_TOOLS.md). Only the name of the site is kept.
const KNOWN: [RegExp, string][] = [[/(^|\.)threads\.(net|com)$/, 'threads'], [/(^|\.)instagram\.com$/, 'instagram'], [/(^|\.)(facebook\.com|fb\.me|messenger\.com)$/, 'facebook'],
  [/(^|\.)(line\.me|line-apps\.com)$/, 'line'], [/(^|\.)(t\.co|x\.com|twitter\.com)$/, 'x'], [/(^|\.)linkedin\.com$/, 'linkedin'], [/(^|\.)google\.[a-z.]+$/, 'google']];

/** Which of our own posts it was: the angle in the link (promos.ts), or nothing. */
export function visitCampaign(address: string): string {
  const campaign = new URL(address).searchParams.get('utm_campaign')?.toLowerCase() ?? '';
  return /^[a-z0-9-]{1,24}$/.test(campaign) ? campaign : '';
}

export function visitSource(address: string, referrer: string): string {
  const from = new URL(address).searchParams.get('utm_source')?.toLowerCase() ?? '';
  if (/^[a-z]{1,12}$/.test(from)) return from;
  let host = '';
  try { host = new URL(referrer).hostname; } catch { return 'direct'; }
  if (host === new URL(address).hostname) return 'site';
  return KNOWN.find(([pattern]) => pattern.test(host))?.[1] ?? 'other';
}
