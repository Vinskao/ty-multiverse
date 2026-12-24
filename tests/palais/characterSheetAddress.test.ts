import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { syncCharacters } from '../../src/services/server/characterSync';

const read = (path: string) => readFileSync(path, 'utf8');

// 2026-12-24: the address alone lets anyone write to the sheet, and this repository is public.
it('keeps the sheet address out of the repository', () => {
  const files = execFileSync('git', ['ls-files', '--', 'src', 'server', 'scripts', 'docs', 'k8s', 'Jenkinsfile', '.github'], { encoding: 'utf8' }).split('\n')
    .filter(file => /\.(ts|tsx|js|mjs|astro|md|ya?ml|json|py|sh)$|Jenkinsfile$/.test(file));
  expect(files.length).toBeGreaterThan(200);
  expect(files.filter(file => /script\.google\.com\/macros\/s\/[\w-]{20,}/.test(read(file)))).toEqual([]);
}, 30000); // reads about a thousand files

it('reads the address from the running environment', () => {
  expect(read('src/pages/api/sync-characters.ts')).toMatch(/process\.env\.CHARACTER_SHEET_URL/);
});

it('says so, and asks nobody anything, while the address is not set', async () => {
  const fetcher = vi.fn();
  const request = new Request('https://tymultiverse.cc/api/sync-characters', { method: 'POST', body: '[{"name":"Maya"}]', headers: { Authorization: 'Bearer admin' } });
  const answer = await syncCharacters(request, { authUrl: 'http://gateway/tymg/auth/admin', sheetUrl: undefined, fetcher });
  expect(answer.status).toBe(503);
  expect(fetcher).not.toHaveBeenCalled();
});

it('hands the address over from Jenkins without failing the release, or wiping it, when it is missing', () => {
  const jenkins = read('Jenkinsfile');
  const at = jenkins.indexOf("credentialsId: 'CHARACTER_SHEET_URL'");
  expect(at).toBeGreaterThan(0);
  expect(jenkins.slice(at - 400, at)).toContain('try {');
  const step = jenkins.slice(at, at + 1600);
  expect(step).toContain('catch');
  expect(step).toMatch(/if \[ -n "\$\{CHARACTER_SHEET_URL\}" \]/);
  expect(step).not.toMatch(/echo .*\$\{?CHARACTER_SHEET_URL/);
  expect(jenkins).toMatch(/"name":"CHARACTER_SHEET_URL","valueFrom":\{"secretKeyRef":\{"name":"character-sheet","key":"CHARACTER_SHEET_URL","optional":true\}\}/);
  // Groovy eats backslashes in these scripts, so a patch written with \" would reach kubectl as broken JSON.
  const patches = [...jenkins.matchAll(/^\s*'(\{"spec".*\})'$/gm)].map(match => match[1].replace(`'"\${SHEET_VERSION}"'`, '42'));
  expect(patches).toHaveLength(3);
  for (const patch of patches) expect(() => JSON.parse(patch)).not.toThrow();
  expect(patches.join()).toContain('"character-sheet-version":"42"');
});
