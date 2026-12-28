import { ASSISTANTS, TEAM } from '../../scripts/qabot/specialists';

// Blurred renditions by source URL, checked against the source ETag so a replaced picture is picked up at once.
export type BlurCache = Map<string, { etag: string; bytes: Uint8Array }>;
const BLUR_CACHE_LIMIT = 200; // about 10 KB each

type AvatarImageDependencies = {
  blurCache?: BlurCache;
  imageBaseUrl: string;
  authUrl?: string;
  fetcher?: typeof fetch;
  blur: (source: Uint8Array) => Promise<Uint8Array>;
  /** Reads the head-only picture of a research assistant. */
  headshot?: (id: string) => Promise<Uint8Array>;
};

export const isSafeAvatarName = (name: string) =>
  name.length > 0 && name.length <= 120 && /^[\p{L}\p{N} _.'()\-]+$/u.test(name) && name !== '.' && name !== '..';

export function resolveAvatarImageBaseUrl(options: { privateUrl?: string; publicUrl?: string; inCluster: boolean }): string {
  return options.privateUrl?.trim() || (options.inCluster ? 'http://image-server-service/images/people' : options.publicUrl?.trim()) || '';
}

function normalizedImageContentType(declaredType: string, bytes: Uint8Array): string | null {
  if (declaredType.startsWith('image/')) return declaredType;
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return 'image/png';
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes.length >= 6 && String.fromCharCode(...bytes.slice(0, 6)).startsWith('GIF8')) return 'image/gif';
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}

const imageResponse = (bytes: Uint8Array, contentType: string, cacheControl = 'private, no-store, no-cache, max-age=0') => new Response(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
  {
  status: 200,
  headers: {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
    'Vary': 'Authorization',
    'X-Content-Type-Options': 'nosniff',
  },
  },
);

/** An administrator gets the original of any character; everybody else a blurred picture, and only of the research team. */
export async function createAvatarImageResponse(
  name: string,
  authorization: string | null,
  dependencies: AvatarImageDependencies,
): Promise<Response> {
  if (!isSafeAvatarName(name)) return Response.json({ error: 'Invalid avatar name' }, { status: 400 });
  if (!dependencies.imageBaseUrl) return Response.json({ error: 'Avatar source unavailable' }, { status: 503 });

  const fetcher = dependencies.fetcher ?? fetch;
  let admin = false;
  if (authorization?.toLowerCase().startsWith('bearer ') && dependencies.authUrl) {
    try {
      const authResponse = await fetcher(dependencies.authUrl, {
        headers: { Authorization: authorization },
        redirect: 'manual',
        signal: typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(10_000) : undefined,
      });
      admin = authResponse.ok;
    } catch {
      // Fail closed: backend verification trouble must never disclose the original.
    }
  }

  // The same answer as for a name that does not exist: it does not tell who else there is.
  if (!admin && !TEAM.includes(name)) return Response.json({ error: 'Avatar not found' }, { status: 404 });
  // The full pictures of the assistants are not for visitors, not even blurred: only the head, or nothing.
  if (!admin && Object.hasOwn(ASSISTANTS, name)) {
    try {
      return imageResponse(await dependencies.blur(await dependencies.headshot!(ASSISTANTS[name])), 'image/webp');
    } catch {
      return Response.json({ error: 'Avatar not found' }, { status: 404 });
    }
  }

  try {
    const sourceUrl = `${dependencies.imageBaseUrl.replace(/\/+$/, '')}/${encodeURIComponent(name)}.png`;
    const cached = admin ? undefined : dependencies.blurCache?.get(sourceUrl);
    const upstream = await fetcher(sourceUrl, {
      headers: { Accept: 'image/png,image/*;q=0.8', ...(cached && { 'If-None-Match': cached.etag }) },
      redirect: 'error',
      signal: typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(15_000) : undefined,
    });
    if (cached && upstream.status === 304) return imageResponse(cached.bytes, 'image/webp');
    if (!upstream.ok) return Response.json({ error: 'Avatar not found' }, { status: 404 });
    const source = new Uint8Array(await upstream.arrayBuffer());
    const contentType = normalizedImageContentType(upstream.headers.get('content-type')?.split(';')[0] ?? '', source);
    if (!contentType) return Response.json({ error: 'Invalid avatar response' }, { status: 502 });
    if (admin) return imageResponseFromSource(source, contentType);
    const blurred = await dependencies.blur(source);
    const etag = upstream.headers.get('etag');
    const cache = dependencies.blurCache;
    if (cache && etag) {
      if (cache.size >= BLUR_CACHE_LIMIT) cache.delete(cache.keys().next().value!);
      cache.set(sourceUrl, { etag, bytes: blurred });
    }
    return imageResponse(blurred, 'image/webp');
  } catch {
    return Response.json({ error: 'Avatar service unavailable' }, { status: 502 });
  }
}

function imageResponseFromSource(bytes: Uint8Array, contentType: string) {
  // The original only reaches a verified token; let that browser (and only it) keep it so repeat views cost nothing.
  return imageResponse(bytes, contentType, 'private, max-age=3600');
}
