/** One server-process snapshot of a public read. A failed refresh cannot overwrite a good value. */
export function createServerSnapshot<T>(
  load: () => Promise<T>,
  { freshMs, maxAgeMs }: { freshMs: number; maxAgeMs: number },
  now = Date.now,
): () => Promise<T> {
  let saved: { value: T; at: number } | undefined;
  let pending: Promise<T> | undefined;
  let retryAt = 0;

  return async () => {
    const age = saved ? now() - saved.at : Infinity;
    if (saved && age < freshMs) return saved.value;

    if (!pending && (now() >= retryAt || age >= maxAgeMs)) {
      pending = Promise.resolve().then(load).then(value => {
        saved = { value, at: now() };
        return value;
      }).catch(error => {
        retryAt = now() + Math.min(freshMs, 5_000);
        throw error;
      }).finally(() => { pending = undefined; });
    }
    if (saved && age < maxAgeMs) {
      void pending?.catch(() => undefined);
      return saved.value;
    }
    return pending!;
  };
}
