import { beforeEach, expect, it, vi } from 'vitest';

const industries = { groups: [{ members: [{ recordCode: '3081', name: '聯亞' }] }] };
const research = { records: [{ code: 'AVGO-US', name: 'Broadcom' }, { code: '2308', name: '台達電 2308（電源與散熱）' }, { code: '3081', name: '聯亞光電' }] };
const server = (down = '') => (async (url: string) => {
  if (down && url.includes(down)) throw new Error('down');
  return Response.json(url.includes('industries') ? industries : research);
}) as unknown as typeof fetch;
const load = async () => (await import('../../src/services/server/stockNames')).stockNames;
beforeEach(() => vi.resetModules());

// 2026-12-23: AVGO is in no industry group, so its source line showed only the ticker.
it('fills companies outside the industry groups from their research records, without the code or notes', async () => {
  const names = await (await load())(server());
  expect(Object.fromEntries(names)).toEqual({ 'AVGO-US': 'Broadcom', '2308': '台達電', '3081': '聯亞' });
});

it('keeps one list when the other is down, and tries again next time', async () => {
  const stockNames = await load();
  expect((await stockNames(server('research'))).get('3081')).toBe('聯亞');
  expect((await stockNames(server())).get('AVGO-US')).toBe('Broadcom');
});
