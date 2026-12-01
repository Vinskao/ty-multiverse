const SINCE_KEY = 'tym:notifications:since';

/** When this browser started using the site, as an ISO time; the bell shows routine messages from then on and nothing older.
 *  A browser that already used the bell before this rule existed (it has read receipts) keeps its whole history (null). */
export function notificationsSince(storage: Storage, now = new Date()): string | null {
  try {
    const saved = storage.getItem(SINCE_KEY);
    if (saved) return saved === 'all' ? null : saved;
    let used = false;
    for (let i = 0; i < storage.length; i++) if (storage.key(i)?.startsWith('tym:notifications:read:') || storage.key(i)?.startsWith('tym:receipt-cache:')) used = true;
    const value = used ? 'all' : now.toISOString();
    storage.setItem(SINCE_KEY, value);
    return used ? null : value;
  } catch { return null; }
}
