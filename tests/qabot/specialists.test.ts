import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { chatSpecialists, RESEARCHERS } from '../../src/scripts/qabot/specialists';

it('offers everybody but administrators the three researchers, without asking for the list', async () => {
  const everybody = vi.fn();
  expect(await chatSpecialists(false, everybody)).toEqual(['Maya', '陳子晴', 'Uiobbeci']);
  expect(everybody).not.toHaveBeenCalled();
});
it('offers an administrator everybody, Maya included', async () => {
  expect(await chatSpecialists(true, async () => ['A', 'B'])).toEqual(['Maya', 'A', 'B']);
});
it('falls back to the researchers when the list does not arrive', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  expect(await chatSpecialists(true, async () => { throw new Error('down'); })).toEqual(RESEARCHERS);
});
it('lets the backend decide who is an administrator', () => {
  const page = readFileSync('src/components/QABot.astro', 'utf8');
  expect(page).toContain('canShowFullPresenter(token');
  expect(page).not.toContain('完整的AI專員列表');
  expect(readFileSync('src/pages/api/people/avatar.ts', 'utf8')).toContain('/auth/admin');
});
