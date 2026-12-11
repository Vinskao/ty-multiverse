import { isSafeAvatarName } from './avatarImage';

const FOLDER_ID = '1GgSBrRyYQ-ggI7R4KZ6cA-KkH4rnCD7R';
const DRIVE = 'https://www.googleapis.com';
const PNG = [137, 80, 78, 71, 13, 10, 26, 10];

type Dependencies = {
  authUrl?: string;
  imageBaseUrl: string;
  credentials: { client_id?: string; client_secret?: string; refresh_token?: string };
  fetcher?: typeof fetch;
};

const pending = new Map<string, Promise<Response>>();
const failure = (error: string, status: number) => Response.json({ error }, { status });

export async function assignAssistant(request: Request, deps: Dependencies): Promise<Response> {
  const authorization = request.headers.get('authorization');
  if (!authorization?.match(/^Bearer \S+$/i)) return failure('Login required', 401);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return failure('Expected JSON', 415);

  const input = await request.json().catch(() => null);
  const name = input?.name;
  if (typeof name !== 'string' || !isSafeAvatarName(name)) return failure('Invalid character name', 400);

  const { client_id, client_secret, refresh_token } = deps.credentials;
  if (!deps.authUrl || !deps.imageBaseUrl || !client_id || !client_secret || !refresh_token) {
    return failure('Drive assignment unavailable', 503);
  }

  const fetcher = deps.fetcher ?? fetch;
  try {
    const auth = await fetcher(deps.authUrl, {
      headers: { Authorization: authorization }, redirect: 'error', signal: AbortSignal.timeout(5000),
    });
    if (!auth.ok) {
      if (auth.status === 401 || auth.status === 403) return failure('Permission required', auth.status);
      return failure('Authorization service unavailable', 502);
    }

    let upload = pending.get(name);
    if (!upload) {
      upload = uploadPortrait(name, deps.imageBaseUrl, fetcher, { client_id, client_secret, refresh_token })
        .catch(() => failure('Drive upload failed', 502))
        .finally(() => pending.delete(name));
      pending.set(name, upload);
    }
    return (await upload).clone();
  } catch {
    return failure('Authorization service unavailable', 502);
  }
}

async function uploadPortrait(
  name: string,
  imageBaseUrl: string,
  fetcher: typeof fetch,
  credentials: Record<string, string>,
): Promise<Response> {
  const signal = AbortSignal.timeout(30000);
  const tokenResponse = await fetcher('https://oauth2.googleapis.com/token', {
    method: 'POST', redirect: 'error', signal,
    body: new URLSearchParams({ ...credentials, grant_type: 'refresh_token' }),
  });
  if (!tokenResponse.ok) return failure('Drive authorization failed', 502);
  const { access_token } = await tokenResponse.json();
  if (typeof access_token !== 'string' || !access_token) return failure('Drive authorization failed', 502);
  const headers = { Authorization: 'Bearer ' + access_token };
  const fileName = name + '.png';
  const escapedName = fileName.replace(/'/g, "\\'");
  const query = new URLSearchParams({
    q: "'" + FOLDER_ID + "' in parents and trashed = false and mimeType = 'image/png' and name = '" + escapedName + "'",
    fields: 'files(id)',
    pageSize: '1',
  });
  const existing = await fetcher(DRIVE + '/drive/v3/files?' + query, { headers, redirect: 'error', signal });
  if (!existing.ok) return failure('Drive folder lookup failed', 502);
  const { files } = await existing.json();
  if (!Array.isArray(files)) return failure('Drive folder lookup failed', 502);
  if (files[0]?.id) return Response.json({ id: files[0].id });

  const imageUrl = imageBaseUrl.replace(/\/+$/, '') + '/' + encodeURIComponent(fileName);
  const image = await fetcher(imageUrl, { redirect: 'error', signal });
  if (image.status === 404) return failure('Character image not found', 404);
  if (!image.ok) return failure('Character image unavailable', 502);
  const bytes = await image.arrayBuffer();
  const signature = new Uint8Array(bytes, 0, Math.min(PNG.length, bytes.byteLength));
  if (!PNG.every((byte, index) => signature[index] === byte)) return failure('Invalid PNG', 502);

  const init = await fetcher(DRIVE + '/upload/drive/v3/files?uploadType=resumable&fields=id', {
    method: 'POST', redirect: 'error', signal,
    headers: {
      ...headers, 'Content-Type': 'application/json', 'X-Upload-Content-Type': 'image/png',
      'X-Upload-Content-Length': String(bytes.byteLength),
    },
    body: JSON.stringify({ name: fileName, parents: [FOLDER_ID] }),
  });
  const session = init.headers.get('location');
  if (!init.ok || !session || new URL(session).origin !== DRIVE) return failure('Drive upload initialization failed', 502);

  const upload = await fetcher(session, {
    method: 'PUT', redirect: 'error', signal,
    headers: { ...headers, 'Content-Type': 'image/png' },
    body: bytes,
  });
  if (!upload.ok) return failure('Drive upload failed', 502);
  const { id } = await upload.json();
  if (typeof id !== 'string' || !id) return failure('Drive upload not confirmed', 502);
  return Response.json({ id });
}
