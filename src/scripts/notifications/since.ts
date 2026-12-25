const KEY = 'tym:notifications:visit';
const LONGEST = 24 * 3_600_000;      // the same as VISIT in maya-sawa api/market.py, which enforces it

/** When this visit (this browser tab) began, as an ISO time. The bell shows a visitor only what was published after it, whether they
 *  came before or not; only the owner reads the history, and that is decided by the server (2026-12-25). */
export function visitStart(session: Storage = sessionStorage, now = new Date()): string {
  try {
    localStorage.removeItem('tym:notifications:since');      // until 1.34 the first visit ever, so a returning visitor collected weeks of messages
    const saved = Date.parse(session.getItem(KEY) ?? '');
    if (saved <= now.getTime() && now.getTime() - saved < LONGEST) return new Date(saved).toISOString();
    session.setItem(KEY, now.toISOString());
  } catch { /* no storage: this page is the visit */ }
  return now.toISOString();
}
