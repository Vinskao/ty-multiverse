import { shareInFlight } from './shareInFlight';

/** `fetch` for idempotent GETs that several widgets request while the page loads: callers within `ttlMs` share one
 *  network call and each gets its own readable Response (a Response body can only be read once). An answer that depends on
 *  who asks is shared only between callers with the same sign-in. */
export function createSharedFetch(ttlMs = 2000, request: typeof fetch = (...args) => fetch(...args)) {
  const share = shareInFlight(ttlMs);
  return async function sharedFetch(url: string, headers?: Record<string, string>): Promise<Response> {
    const signedIn = headers?.Authorization;
    const snapshot = await share(signedIn ? `${url} ${signedIn}` : url, async () => {
      const response = await (signedIn ? request(url, { headers }) : request(url));
      return { status: response.status, statusText: response.statusText, headers: [...response.headers], body: await response.arrayBuffer() };
    });
    return new Response(snapshot.body.slice(0), { status: snapshot.status, statusText: snapshot.statusText, headers: snapshot.headers });
  };
}

export const sharedFetch = createSharedFetch();
