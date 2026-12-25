// AI researchers are introduced like people, by name and job (owner, 2026-12-25; skill ai-colleagues).
import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? files(`${dir}/${entry.name}`) : /\.(astro|tsx?|json)$/.test(entry.name) ? [`${dir}/${entry.name}`] : []);
const BELITTLING = /旁白是 ?(?:AI|語音)|聲音(?:也)?是(?:語音)?合成|合成語音|AI 語音|不是真人|虛擬研究員|只有一個真人|not a real person|virtual researcher|voices? (?:is|are) (?:synthetic|made by AI)|in an AI voice/i;

it('no page, post or translation adds a remark that makes a researcher less than a colleague', () => {
  expect(files('src').filter(file => BELITTLING.test(readFileSync(file, 'utf8')))).toEqual([]);
});

it('still says plainly that the presenter is an AI researcher', () => {
  for (const file of ['src/components/ProductIntro.astro', 'src/pages/tools/intro.astro', 'src/scripts/tools/catalog.ts']) expect(readFileSync(file, 'utf8'), file).toContain('AI 研究員陳子晴');
});

it('the covers of the introduction film show the site, not the presenter', () => {
  expect(readFileSync('scripts/intro-video/build.py', 'utf8')).toMatch(/cover\.mjs/);
  for (const file of ['scripts/intro-video/cover.mjs', 'scripts/tool-pictures.mjs']) expect(readFileSync(file, 'utf8'), file).not.toMatch(/chin\.jpg|host\.jpg/);
});
