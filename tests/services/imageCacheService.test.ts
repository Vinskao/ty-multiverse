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
