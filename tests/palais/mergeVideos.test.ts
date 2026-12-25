import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mergeVideos } from '../../src/scripts/palais/mergeVideos';

let store: Record<string, string>;
const answer = (status: number, body: unknown) => ({ ok: status < 400, status, json: async () => body });
beforeEach(() => {
  store = { token: 'mine' };
  vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null });
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('merging the videos of the Live page', () => {
  it('sends the sign-in with the upload', async () => {
    const fetcher = vi.fn(async (_url: string, _init: any) => answer(200, { mp4_url: '/videos/download/1/mp4', gif_url: null }));
    vi.stubGlobal('fetch', fetcher);
    const form = new FormData();
    expect((await mergeVideos('/merge', form, 1)).mp4_url).toBe('/videos/download/1/mp4');
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe('/merge');
    expect(init).toMatchObject({ method: 'POST', body: form });
    expect(init.headers.Authorization).toBe('Bearer mine');
    expect(init.headers['Content-Type']).toBeUndefined();   // the browser adds the form's own boundary
  });
  it('asks a signed-out visitor to sign in, without uploading', async () => {
    store = {};
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    await expect(mergeVideos('/merge', new FormData(), 1)).rejects.toThrow('Please sign in again');
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('explains a refusal', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => answer(413, {})));
    await expect(mergeVideos('/merge', new FormData(), 12.34)).rejects.toThrow('Upload too large (12.3 MB)');
    vi.stubGlobal('fetch', vi.fn(async () => answer(400, { message: 'At least one video file is required' })));
    await expect(mergeVideos('/merge', new FormData(), 1)).rejects.toThrow('At least one video file is required');
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 502, json: async () => { throw new Error('html'); } })));
    await expect(mergeVideos('/merge', new FormData(), 1)).rejects.toThrow('HTTP 502');
  });
  it('is what the page uses', () => {
    const page = readFileSync('src/pages/palais/live.astro', 'utf8');
    expect(page).toContain('window.tyMergeVideos(mergeEndpoint, formData, totalMb)');
    expect(page).not.toMatch(/fetch\(/);
  });
});
