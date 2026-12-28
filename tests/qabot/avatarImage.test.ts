import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { TEAM } from '../../src/scripts/qabot/specialists';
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

  it('recognizes a PNG when the image server incorrectly labels it as text/plain', async () => {
    const pngSignature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const fetcher = vi.fn().mockResolvedValueOnce(new Response('', { status: 200 }))
      .mockResolvedValueOnce(new Response(pngSignature, { headers: { 'Content-Type': 'text/plain' } }));
    const response = await createAvatarImageResponse('Maya', 'Bearer t', { imageBaseUrl: 'http://images', authUrl: 'http://backend/auth/admin', fetcher });
    expect(response.headers.get('content-type')).toBe('image/png');
  });

  it('gives visitors and members the initials of the team and never reads a photo (2026-12-28)', async () => {
    const authUrl = 'http://backend/auth/admin';
    for (const name of TEAM) {
      const visitor = vi.fn();
      const response = await createAvatarImageResponse(name, null, { imageBaseUrl: 'http://images', authUrl, fetcher: visitor });
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toBe('image/svg+xml');
      expect(response.headers.get('cache-control')).toContain('no-store');
      expect(visitor).not.toHaveBeenCalled();
    }
    const member = vi.fn().mockResolvedValue(new Response('', { status: 403 }));
    const text = async (name: string, english: boolean) => (await createAvatarImageResponse(name, 'Bearer member', { imageBaseUrl: '', authUrl, fetcher: member, english })).text();
    expect(await text('Maya', false)).toContain('>MA<');
    expect(await text('陳子晴', false)).toContain('>子晴<');
    expect(await text('陳子晴', true)).toContain('>CT<');
    expect(member).toHaveBeenCalledTimes(3); // only the question who is asking
    const down = vi.fn().mockRejectedValue(new Error('down'));
    expect((await createAvatarImageResponse('Yui', 'Bearer t', { imageBaseUrl: 'http://images', authUrl, fetcher: down })).headers.get('content-type')).toBe('image/svg+xml');
  });

  it('returns the original bytes only to an administrator', async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response('', { status: 200 }))
      .mockResolvedValueOnce(new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/png' } }));
    const response = await createAvatarImageResponse('Maya', 'Bearer valid-token', {
      imageBaseUrl: 'http://image-server-service/images/people', authUrl: 'http://backend/auth/admin', fetcher,
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([1, 2, 3]);
    expect(fetcher.mock.calls[0][1]?.headers).toEqual({ Authorization: 'Bearer valid-token' });
  });

  it('gives nobody but an administrator the picture of another character', async () => {
    const png = () => new Response(new Uint8Array([1]), { headers: { 'Content-Type': 'image/png' } });
    const deps = { imageBaseUrl: 'http://images', authUrl: 'http://backend/auth/admin' };
    const visitor = vi.fn();
    expect((await createAvatarImageResponse('Somebody', null, { ...deps, fetcher: visitor })).status).toBe(404);
    expect(visitor).not.toHaveBeenCalled();
    const member = vi.fn().mockResolvedValueOnce(new Response('', { status: 403 }));
    expect((await createAvatarImageResponse('Somebody', 'Bearer member-token', { ...deps, fetcher: member })).status).toBe(404);
    const admin = vi.fn().mockResolvedValueOnce(new Response('', { status: 200 })).mockResolvedValueOnce(png());
    expect((await createAvatarImageResponse('Somebody', 'Bearer admin-token', { ...deps, fetcher: admin })).status).toBe(200);
  });

  it('rejects unsafe names without requesting the image server', async () => {
    const fetcher = vi.fn();
    const response = await createAvatarImageResponse('../secrets', null, {
      imageBaseUrl: 'http://image-server-service/images/people', authUrl: 'http://backend/auth/admin', fetcher,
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

it('lets only the signed-in browser reuse the original avatar for an hour, and never caches the initials', async () => {
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response('', { status: 200 }))
    .mockResolvedValueOnce(new Response(new Uint8Array([1]), { headers: { 'Content-Type': 'image/png' } }));
  const deps = { imageBaseUrl: 'http://image-server-service/images/people', authUrl: 'http://backend/auth/admin' };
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
  expect(component).toContain('JSON.stringify([name, token, language])');
  expect(component).toContain('this.requestAvatarUrl(name, token, language)');
});
