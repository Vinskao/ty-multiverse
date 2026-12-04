/** One shared request per key: callers that arrive while it is running (or within `ttlMs` of a success) get the same
 *  result instead of repeating the call. Failures are never kept, so the next caller retries. */
export function shareInFlight(ttlMs = 0, clock: () => number = Date.now) {
  const entries = new Map<string, { promise: Promise<unknown>; settledAt?: number }>();
  return function share<T>(key: string, task: () => Promise<T>): Promise<T> {
    const hit = entries.get(key);
    if (hit && (hit.settledAt === undefined || clock() - hit.settledAt < ttlMs)) return hit.promise as Promise<T>;
    const entry: { promise: Promise<unknown>; settledAt?: number } = { promise: undefined as unknown as Promise<unknown> };
    entry.promise = task().then(
      value => { entry.settledAt = clock(); if (!ttlMs) entries.delete(key); return value; },
      error => { entries.delete(key); throw error; },
    );
    entries.set(key, entry);
    return entry.promise as Promise<T>;
  };
}
