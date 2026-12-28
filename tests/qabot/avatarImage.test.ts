import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createAvatarImageResponse, resolveAvatarImageBaseUrl } from '../../src/services/server/avatarImage';

it('keeps the QABot browser away from the public image origin', () => {
  const component = readFileSync(resolve(process.cwd(), 'src/components/QABot.astro'), 'utf8');
  expect(component).toContain("'/api/people/avatar'");
  expect(component).not.toContain('PUBLIC_PEOPLE_IMAGE_URL');
  expect(component).not.toContain('thumbnailService');
});

describe('QABot avatar image access', () => {
  it('uses the in-cluster image service for server-side retrieval when running in Kubernetes', () => {
    expect(resolveAvatarImageBaseUrl({ inCluster: true, publicUrl: 'https://public.example/images/people' }))
      .toBe('http://image-server-service/images/people');
    expect(resolveAvatarImageBaseUrl({ inCluster: false, publicUrl: 'https://public.example/images/people' }))
      .toBe('https://public.example/images/people');
    expect(resolveAvatarImageBaseUrl({ inCluster: true, privateUrl: 'http://private-images/custom', publicUrl: 'https://public.example' }))
      .toBe('http://private-images/custom');
  });

  it('returns a blurred rendition when no bearer token is provided', async () => {
    const fetcher = vi.fn(async () => new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/png' } }));
    const blur = vi.fn(async () => new Uint8Array([9, 8, 7]));
    const response = await createAvatarImageResponse('Maya', null, {
      imageBaseUrl: 'http://image-server-service/images/people', authUrl: 'http://backend/auth/admin', fetcher, blur,
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/webp');
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([9, 8, 7]);
    expect(blur).toHaveBeenCalledOnce();
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it('recognizes a PNG when the image server incorrectly labels it as text/plain', async () => {
    const pngSignature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const fetcher = vi.fn(async () => new Response(pngSignature, { headers: { 'Content-Type': 'text/plain' } }));
    const blur = vi.fn(async () => new Uint8Array([9, 8, 7]));
    const response = await createAvatarImageResponse('Maya', null, {
      imageBaseUrl: 'http://image-server-service/images/people', authUrl: 'http://backend/auth/admin', fetcher, blur,
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/webp');
    expect(blur).toHaveBeenCalledOnce();
  });

  it('returns the original bytes only to an administrator', async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response('', { status: 200 }))
      .mockResolvedValueOnce(new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/png' } }));
    const blur = vi.fn(async () => new Uint8Array([9, 8, 7]));
    const response = await createAvatarImageResponse('Maya', 'Bearer valid-token', {
      imageBaseUrl: 'http://image-server-service/images/people', authUrl: 'http://backend/auth/admin', fetcher, blur,
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([1, 2, 3]);
    expect(fetcher.mock.calls[0][1]?.headers).toEqual({ Authorization: 'Bearer valid-token' });
    expect(blur).not.toHaveBeenCalled();
  });

  it('fails closed to a blurred image for a member who is no administrator', async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response('', { status: 403 }))
      .mockResolvedValueOnce(new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/png' } }));
    const blur = vi.fn(async () => new Uint8Array([9, 8, 7]));
    const response = await createAvatarImageResponse('Maya', 'Bearer member-token', {
      imageBaseUrl: 'http://image-server-service/images/people', authUrl: 'http://backend/auth/admin', fetcher, blur,
    });

    expect(response.headers.get('content-type')).toBe('image/webp');
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([9, 8, 7]);
  });

  it('gives nobody but an administrator the picture of another character', async () => {
    const png = () => new Response(new Uint8Array([1]), { headers: { 'Content-Type': 'image/png' } });
    const deps = { imageBaseUrl: 'http://images', authUrl: 'http://backend/auth/admin', blur: async () => new Uint8Array([2]) };
    const visitor = vi.fn();
    expect((await createAvatarImageResponse('Somebody', null, { ...deps, fetcher: visitor })).status).toBe(404);
    expect(visitor).not.toHaveBeenCalled();
    const member = vi.fn().mockResolvedValueOnce(new Response('', { status: 403 }));
    expect((await createAvatarImageResponse('Somebody', 'Bearer member-token', { ...deps, fetcher: member })).status).toBe(404);
    const admin = vi.fn().mockResolvedValueOnce(new Response('', { status: 200 })).mockResolvedValueOnce(png());
    expect((await createAvatarImageResponse('Somebody', 'Bearer admin-token', { ...deps, fetcher: admin })).status).toBe(200);
  });

  it('shows visitors only the head of a research assistant and never reads the full picture (2026-12-28)', async () => {
    const fetcher = vi.fn();
    const blur = vi.fn(async () => new Uint8Array([2]));
    const deps = { imageBaseUrl: 'http://images', fetcher, blur };
    const headshot = vi.fn(async () => new Uint8Array([5]));
    for (const [name, id] of [['Kagura', 'kagura'], ['Shuan', 'shuan'], ['Yui', 'yui'], ['Doire', 'doire']]) {
      expect((await createAvatarImageResponse(name, null, { ...deps, headshot })).status).toBe(200);
      expect(headshot).toHaveBeenLastCalledWith(id);
      expect(blur).toHaveBeenLastCalledWith(new Uint8Array([5]));
    }
    expect((await createAvatarImageResponse('Yui', null, { ...deps, headshot: async () => { throw new Error('gone'); } })).status).toBe(404);
    expect((await createAvatarImageResponse('Yui', null, deps)).status).toBe(404);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('rejects unsafe names without requesting the image server', async () => {
    const fetcher = vi.fn();
    const response = await createAvatarImageResponse('../secrets', null, {
      imageBaseUrl: 'http://image-server-service/images/people', authUrl: 'http://backend/auth/admin', fetcher, blur: vi.fn(),
    });

    expect(response.status).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
  });
});

it('turns the avatar into a blob URL instead of a byte-by-byte base64 string', () => {
  const component = readFileSync(resolve(process.cwd(), 'src/components/QABot.astro'), 'utf8');
  expect(component).toContain('URL.createObjectURL');
  expect(component).not.toContain('String.fromCharCode(byte)');
});

it('lets only the signed-in browser reuse the original avatar for an hour, and never caches the blurred one', async () => {
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response('', { status: 200 }))
    .mockResolvedValueOnce(new Response(new Uint8Array([1]), { headers: { 'Content-Type': 'image/png' } }));
  const deps = { imageBaseUrl: 'http://image-server-service/images/people', authUrl: 'http://backend/auth/admin', blur: async () => new Uint8Array([2]) };
  const signedIn = await createAvatarImageResponse('Maya', 'Bearer valid-token', { ...deps, fetcher });
  expect(signedIn.headers.get('cache-control')).toBe('private, max-age=3600');
  expect(signedIn.headers.get('vary')).toBe('Authorization');
  const anonymous = await createAvatarImageResponse('Maya', null, { ...deps, fetcher: vi.fn().mockResolvedValue(new Response(new Uint8Array([1]), { headers: { 'Content-Type': 'image/png' } })) });
  expect(anonymous.headers.get('cache-control')).toContain('no-store');
});

it('renders a reserved avatar skeleton before the avatar request finishes', () => {
  const platform = readFileSync('src/components/QAPlatform.astro', 'utf8');
  const component = readFileSync('src/components/QABot.astro', 'utf8');
  const styles = readFileSync('src/styles/qabot.css', 'utf8');
  expect(platform).toMatch(/<img alt="" class="toggle-image avatar-pending"/);
  expect(platform).toMatch(/<img alt="" class="header-avatar avatar-pending"/);
  expect(styles).toContain('.avatar-pending');
  expect(component).toContain('await image.decode()');
  expect(component).toContain('signal: AbortSignal.timeout(');
});

it('isolates in-memory avatar requests by exact credential', () => {
  const component = readFileSync('src/components/QABot.astro', 'utf8');
  expect(component).toContain('JSON.stringify([name, token])');
  expect(component).toContain('this.requestAvatarUrl(name, token)');
});

describe('blurred avatar cache', () => {
  const png = (etag: string) => new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/png', ETag: etag } });
  const setup = (fetcher: ReturnType<typeof vi.fn>) => {
    const blur = vi.fn(async () => new Uint8Array([9, 8, 7]));
    const blurCache = new Map();
    const get = () => createAvatarImageResponse('Maya', null, { imageBaseUrl: 'http://images', fetcher: fetcher as typeof fetch, blur, blurCache });
    return { blur, get };
  };

  it('reuses the blurred picture while the source is unchanged', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(png('"v1"')).mockResolvedValueOnce(new Response(null, { status: 304 }));
    const { blur, get } = setup(fetcher);
    await get();
    const second = await get();

    expect(second.status).toBe(200);
    expect([...new Uint8Array(await second.arrayBuffer())]).toEqual([9, 8, 7]);
    expect(blur).toHaveBeenCalledOnce();
    expect(fetcher.mock.calls[1][1].headers['If-None-Match']).toBe('"v1"');
  });

  it('blurs again when the source picture is replaced', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(png('"v1"')).mockResolvedValueOnce(png('"v2"'));
    const { blur, get } = setup(fetcher);
    await get();
    await get();

    expect(blur).toHaveBeenCalledTimes(2);
  });
});
