export const signInToken = () => { try { return localStorage.getItem('token') || localStorage.getItem('accessToken'); } catch { return null; } };
/** For a request that everybody may make, and that answers more to a signed-in reader. */
export const signInHeaders = (): Record<string, string> => { const token = signInToken(); return token ? { Authorization: `Bearer ${token}` } : {}; };
const pause = (ms: number) => new Promise(done => setTimeout(done, ms));

export class SignedOut extends Error {}

/** A sign-in renewed just after opening the page arrives a moment later, so a refused call waits for it once. */
export async function callWithSignIn(url: string, init: RequestInit = {}, waitMs = 8000): Promise<Response> {
  const send = (now: string) => fetch(url, { ...init, cache: 'no-store', headers: { Accept: 'application/json', ...init.headers, Authorization: `Bearer ${now}` } });
  const first = signInToken();
  if (!first) throw new SignedOut();
  const answer = await send(first);
  if (answer.status !== 401) return answer;
  for (let waited = 0; waited < waitMs; waited += 500) {
    await pause(500);
    const next = signInToken();
    if (!next) break;
    if (next !== first) {
      const again = await send(next);
      if (again.status === 401) break;
      return again;
    }
  }
  throw new SignedOut();
}
