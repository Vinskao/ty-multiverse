import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// 137 requests at once made 「同步全部」 time out right after the page had opened (2026-12-24).
it('reads all characters in one request; a single one is asked for only when it is missing there', () => {
  const source = readFileSync('src/components/Levellist.astro', 'utf8');
  const all = source.indexOf('await peopleService.getAllPeopleAndWait()');
  expect(all).toBeGreaterThan(0);
  expect(all).toBeLessThan(source.indexOf('const charactersWithPower = await Promise.all('));
  expect(source).toContain('character = everyone.get(name) ?? await peopleService.getPersonByNameAndWait(name);');
});
