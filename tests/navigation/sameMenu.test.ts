// The desktop bar and the phone menu hold the same links in the same order (owner, 2026-12-25).
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { currentPageKey } from '../../src/scripts/navigation/menu';

const nav = readFileSync('src/components/Nav.astro', 'utf8');
it('comes from one list, with nothing that only one of them shows', () => {
  const keys = [...nav.split('const textLinks')[1].split('const iconLinks')[0].matchAll(/i18nKey: "(nav\.\w+)"/g)].map(match => match[1]);
  expect(keys).toEqual(['nav.reports', 'nav.macro', 'nav.stocks', 'nav.work', 'nav.about', 'nav.api', 'nav.learn', 'nav.run', 'nav.myAssets', 'nav.palais']);
  for (const list of nav.split('<ul class="nav-items">').slice(1)) expect(list.split('</ul>')[0].match(/<li/g)).toHaveLength(1);
  expect(nav + readFileSync('src/styles/nav.css', 'utf8')).not.toContain('nav-item-phone');
});
it('names these pages beside the brand like every other page in the menu', () => {
  expect(currentPageKey('/vitality/')).toBe('nav.run');
  expect(currentPageKey('/my-assets')).toBe('nav.myAssets');
});
