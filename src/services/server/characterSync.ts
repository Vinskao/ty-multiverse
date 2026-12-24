type Dependencies = { authUrl?: string; sheetUrl?: string; fetcher?: typeof fetch };

const MAX_BYTES = 8 * 1024 * 1024;
const refuse = (status: number, message: string) => Response.json({ success: false, message }, { status, headers: { 'Cache-Control': 'no-store' } });

/** 「同步全部」 on /palais/levels: writes every character to the founder's sheet, so only an administrator may ask for it. */
export async function syncCharacters(request: Request, { authUrl, sheetUrl, fetcher = fetch }: Dependencies): Promise<Response> {
  const authorization = request.headers.get('authorization');
  if (!authorization?.match(/^Bearer \S+$/i)) return refuse(401, 'Login required');
  if (!authUrl) return refuse(503, 'Authorization service not configured');
  if (!sheetUrl) return refuse(503, 'Sheet address not configured');
  try {
    const auth = await fetcher(authUrl, { headers: { Authorization: authorization }, redirect: 'error', signal: AbortSignal.timeout(8000) });
    if (auth.status === 401 || auth.status === 403) return refuse(auth.status, 'Permission required');
    if (!auth.ok) return refuse(502, 'Authorization service unavailable');
  } catch {
    return refuse(502, 'Authorization service unavailable');
  }

  if (Number(request.headers.get('content-length')) > MAX_BYTES) return refuse(413, 'Too large');
  const characters: unknown = await request.json().catch(() => null);
  if (!Array.isArray(characters) || !characters.length || characters.some(one => !one || typeof one !== 'object')) return refuse(400, 'Expected a list of characters');

  try {
    const sheet = await fetcher(sheetUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(characters), signal: AbortSignal.timeout(55000) });
    if (!sheet.ok) throw new Error(`status ${sheet.status}`);
    return Response.json({ success: true, characterCount: characters.length }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.warn('Character sync did not reach the sheet:', (error as Error)?.message?.replace(/https?:\S+/g, '(address)'));
    return refuse(502, 'The sheet did not answer');
  }
}
