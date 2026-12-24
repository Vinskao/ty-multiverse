import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// The list is redacted: email and birthday arrive empty. Sending them back would overwrite the stored ones, so a save
// carries the name and the three figures only (levels.test.ts checks what the page passes on).
it('never sends an empty email or birthday back when an ability is saved', () => {
  const page = readFileSync('src/components/Levellist.astro', 'utf8');
  expect(page).toContain('save: async (name, powers) => { await peopleService.updatePerson({ name, ...powers } as Person)');
  expect(page.match(/updatePerson\(/g)).toHaveLength(1);
  expect(page + readFileSync('src/scripts/palais/levels.ts', 'utf8')).not.toMatch(/email|\bdob\b/);
});
