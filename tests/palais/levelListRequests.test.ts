import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// 137 requests at once made 「同步全部」 time out right after the page had opened (2026-12-24).
it('reads all characters in one request, for the table and for a full sync', () => {
  const source = readFileSync('src/components/Levellist.astro', 'utf8');
  expect(source).toContain('people: () => characters.refreshCharacters()');
  expect(source).toContain('syncCharactersToGoogleAppsScript(await characters.refreshCharacters())');
  expect(source + readFileSync('src/scripts/palais/levels.ts', 'utf8')).not.toMatch(/getPersonByName/);
});
