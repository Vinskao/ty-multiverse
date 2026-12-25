// The page system (docs/PAGE_SYSTEM.md): every page gets its heading and its ending from the station list.
// A page that is not on the list, or that draws its own title, fails here before it can be released.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROUTE, STATIONS, station, stationFor } from '../../src/scripts/site/stations';
import dict from '../../src/storages/literalEn.json';

const read = (file: string) => readFileSync(file, 'utf8');
const pages = (readdirSync('src/pages', { recursive: true }) as string[]).map(name => name.replace(/\\/g, '/')).filter(name => name.endsWith('.astro'));
const address = (file: string) => `/${file.replace(/(^|\/)index\.astro$/, '').replace(/\.astro$/, '').replace(/\[[^\]]+\]/g, 'x')}`;
const drawn = pages.filter(file => read(`src/pages/${file}`).includes('<BaseLayout'));
// The home page has its own heading block with the same title size. The name on the résumé is part of what gets printed.
const OWN_HEADING = ['index.astro', 'about.astro'];

describe('the page system', () => {
  it('knows every page of the site', () => {
    expect(drawn.length).toBeGreaterThan(20);
    const unknown = drawn.filter(file => {
      const found = stationFor(address(file));
      return !found || (found.path === '/' && file !== 'index.astro');
    });
    expect(unknown, 'Add the page to src/scripts/site/stations.ts').toEqual([]);
  });

  it('has a page for every station', () => {
    const missing = STATIONS.filter(({ path }) => path !== '/' && !['', '.astro', '/index.astro', '/[...slug].astro', '/[id].astro', '/[channel]/[item].astro'].some(end => existsSync(`src/pages${path}${end}`)) && !['/reports', '/macro', '/stocks'].includes(path));
    expect(missing.map(one => one.path)).toEqual([]);
  });

  it('draws the title itself; no page writes or styles its own', () => {
    const own = drawn.filter(file => !OWN_HEADING.includes(file) && /<h1[\s>]|[\s,}]h1[^{}<>()]*\{[^}]*font/.test(read(`src/pages/${file}`)));
    expect(own, 'Remove the <h1>; BaseLayout draws it. Pass heading={{ title }} when the page shows one thing out of many.').toEqual([]);
  });

  it('uses one title size', () => {
    expect(read('src/styles/global.css')).toContain('--page-title:');
    expect(read('src/styles/page-system.css')).toMatch(/\.page-head h1 \{[^}]*font-size: var\(--page-title\)/);
    expect(read('src/styles/index.css')).not.toMatch(/\.home-product-title[^}]*font-size:(?!\s*var\(--page-title\))/);
  });

  it('gives every page one next step, and every next step exists', () => {
    for (const one of STATIONS) {
      if (one.zone === 'desk') { expect(one.next, one.id).toBeUndefined(); continue; }
      expect(one.next, one.id).toBeTruthy();
      expect(station(one.next!), one.id).toBeTruthy();
      expect(one.next).not.toBe(one.id);
    }
    // the route is walked in its own order
    ROUTE.slice(0, -1).forEach((id, at) => expect(station(id).next).toBe(ROUTE[at + 1]));
  });

  it('says in one sentence what a page answers, in both languages', () => {
    for (const { id, name, title, lead } of STATIONS) {
      expect(lead.length, id).toBeGreaterThan(5);
      expect(lead.length, `${id}: one short sentence or two`).toBeLessThan(90);
      for (const text of [name, title, lead]) if (/[\u4e00-\u9fff]/.test(text)) expect((dict as Record<string, string>)[text], `${id}: ${text}`).toBeTruthy();
    }
  });
});
