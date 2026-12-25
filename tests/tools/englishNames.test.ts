// The pages the server writes in English (/tools/…) have no translation layer in the browser. 2026-12-26: the daily language check
// found Chinese company names on them. Made-up companies.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const both = (zh: string, en = zh) => ({ zh, en });
const NAMES = { 甲公司: 'ALPHA', '乙公司-KY': 'BETA-KY' };
let names: () => Response;

beforeEach(() => {
  vi.resetModules();
  names = () => Response.json({ names: NAMES });
  vi.stubGlobal('fetch', vi.fn(async (address: string) => {
    if (address.endsWith('/market/dashboard/company-names')) return names();
    if (address.includes('/market/share-cards/')) return Response.json({ kind: 'revenue', issue: '2026-11', rows: [[both('甲公司 1111'), both('年增 5%', 'up 5%')], [both('乙公司-KY 2222'), both('—')], [both('沒登記 3333'), both('甲公司說，需求很強')]] });
    return Response.json({ companies: [{ recordCode: '1111', name: '甲公司' }, { recordCode: '4444', name: '丁公司', nameEn: 'DELTA' }, { recordCode: 'LITE-US', name: 'Lumentum' }] });
  }));
});
afterEach(() => vi.unstubAllGlobals());

it('a kept table names its companies in English and leaves the Chinese side and the sentences alone', async () => {
  const { inEnglish, shareCard } = await import('../../src/services/server/shareCards');
  const { rows } = await inEnglish(await shareCard('revenue', '2026-11'));
  expect(rows.map(row => row[0].en)).toEqual(['ALPHA 1111', 'BETA-KY 2222', '沒登記 3333']);
  expect(rows[0]).toEqual([both('甲公司 1111', 'ALPHA 1111'), both('年增 5%', 'up 5%')]);
  expect(rows[2][1].en).toBe('甲公司說，需求很強');
});

it('a comparison that came without English names gets them, and keeps the ones it has', async () => {
  const { peerTable } = await import('../../src/services/server/peers');
  expect((await peerTable('optics')).companies.map(company => company.nameEn ?? company.name)).toEqual(['ALPHA', 'DELTA', 'Lumentum']);
});

it('shows the Chinese name while the list cannot be read', async () => {
  names = () => new Response('', { status: 502 });
  const { inEnglish, shareCard } = await import('../../src/services/server/shareCards');
  expect((await inEnglish(await shareCard('revenue', '2026-11'))).rows[0][0].en).toBe('甲公司 1111');
});
