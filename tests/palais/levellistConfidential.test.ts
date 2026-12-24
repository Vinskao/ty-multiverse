import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('never sends an empty email or birthday back when an ability is saved', () => {
  const page = readFileSync('src/components/Levellist.astro', 'utf8');
  const saved = page.slice(page.indexOf('const currentData = {', page.indexOf('更新按鈕點擊事件')), page.indexOf('peopleService.updatePerson(currentData)'));
  expect(saved).toContain('email: character.email || undefined');
  expect(saved).toContain('dob: character.dob || undefined');
});
