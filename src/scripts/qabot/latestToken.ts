// The site may refresh or clear the token on the same page while a picture loads; load again for the new one instead of giving up.
export async function loadForLatestToken<T>(load: () => Promise<T>, getToken: () => string | null): Promise<T> {
  for (;;) {
    const token = getToken();
    const result = await load();
    if (token === getToken()) return result;
  }
}
