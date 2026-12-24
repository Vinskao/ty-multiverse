import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const URL_A = 'https://images.example/people/a.png';

async function load() {
  vi.resetModules();
  return (await import('../../src/services/imageCacheService')).imageCacheService;
}

describe('imageCacheService when the device cache fails (phones)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn(async () => new Response('png-bytes', { status: 200 })));
    URL.createObjectURL = vi.fn(() => 'blob:picture');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('still shows a downloaded picture when storing it fails (quota full)', async () => {
    vi.stubGlobal('caches', {
      open: async () => ({
        match: async () => undefined,
        put: async () => { throw new DOMException('full', 'QuotaExceededError'); },
      }),
    });
    const service = await load();

    expect(await service.getImageObjectUrl(URL_A)).toBe('blob:picture');
  });
});

describe('imageCacheService and pictures that were missing', () => {
  const key = 'img_404_' + btoa(URL_A);
  let saved: Map<string, string>;
  beforeEach(() => {
    saved = new Map();
    vi.stubGlobal('localStorage', {
      get length() { return saved.size; }, key: (i: number) => [...saved.keys()][i] ?? null, getItem: (k: string) => saved.get(k) ?? null,
      setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k),
    });
    vi.stubGlobal('caches', { open: async () => ({ match: async () => undefined, put: async () => undefined }) });
    URL.createObjectURL = vi.fn(() => 'blob:picture');
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

  it('asks again after a day, so a picture uploaded later appears', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-24T00:00:00Z'), toFake: ['Date'] });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })));
    expect(await (await load()).getImageObjectUrl(URL_A)).toBeNull();
    const asked = vi.fn(async () => new Response('png', { status: 200 }));
    vi.stubGlobal('fetch', asked);
    expect(await (await load()).getImageObjectUrl(URL_A)).toBeNull();
    expect(asked).not.toHaveBeenCalled();
    vi.setSystemTime(new Date('2026-12-25T01:00:00Z'));
    expect(await (await load()).getImageObjectUrl(URL_A)).toBe('blob:picture');
  });

  it('forgets the marks without a date that older versions left forever', async () => {
    saved.set(key, '1');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('png', { status: 200 })));
    expect(await (await load()).getImageObjectUrl(URL_A)).toBe('blob:picture');
    expect(saved.has(key)).toBe(false);
  });
});
