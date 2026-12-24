import { beforeEach, describe, expect, it, vi } from 'vitest';

const request = vi.fn();
vi.mock('../../src/services/api/apiService', () => ({ apiService: { request: (options: unknown) => request(options) } }));
vi.mock('../../src/services/core/config', () => ({ config: { api: { gatewayUrl: 'https://gw.test', baseUrl: 'https://gw.test' } } }));

let store: Record<string, string>;
async function load() {
  vi.resetModules();
  return (await import('../../src/services/api/damageService')).default.getInstance();
}

describe('total power for many characters at once', () => {
  beforeEach(() => {
    store = {};
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; }, removeItem: (k: string) => { delete store[k]; } });
    request.mockReset();
  });

  it('asks once for everybody, and not at all for what it just learned', async () => {
    request.mockResolvedValue({ data: { damageResults: { Ann: 5, Bea: 7 } } });
    const service = await load();
    expect(await service.getDamageForAll(['Ann', 'Bea', 'Ann'])).toEqual(new Map([['Ann', 5], ['Bea', 7]]));
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][0]).toMatchObject({ url: 'https://gw.test/people/batchDamageWithWeapon', method: 'POST', body: { names: ['Ann', 'Bea'] } });
    expect(await service.getCharacterDamage('Ann')).toBe(5);
    expect((await service.getDamageForAll(['Bea'])).get('Bea')).toBe(7);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('asks one by one for those the batch left out, and leaves out those nobody knows', async () => {
    request.mockImplementation(async ({ url }: { url: string }) => {
      if (url.includes('batch')) return { data: { damageResults: { Ann: 5 } } };
      if (url.includes('Bea')) return { data: 7 };
      throw new Error('404');
    });
    expect(await (await load()).getDamageForAll(['Ann', 'Bea', 'Cat'])).toEqual(new Map([['Ann', 5], ['Bea', 7]]));
  });

  it('still works when the batch call fails', async () => {
    request.mockImplementation(async ({ url }: { url: string }) => { if (url.includes('batch')) throw new Error('503'); return { data: 9 }; });
    expect(await (await load()).getDamageForAll(['Ann'])).toEqual(new Map([['Ann', 9]]));
  });
});
