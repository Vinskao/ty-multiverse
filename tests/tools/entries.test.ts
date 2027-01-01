import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { TOOL_IDS, TOOLS, toolPath } from '../../src/scripts/tools/catalog';
import { PROMOS, promoList, WAITING } from '../../src/scripts/tools/promos';
import { showsPublisherAds } from '../../src/scripts/ads/placement';

const layout = readFileSync('src/layouts/ToolLayout.astro', 'utf8');
/** The comparisons are one component used by /tools/peers and /tools/peers/<group>. */
const page = (id: string) => readFileSync(id === 'peers' ? 'src/components/tools/PeerTool.astro' : `src/pages/tools/${id}.astro`, 'utf8');
/** Width and height written in a PNG's header. */
const size = (path: string) => { const head = readFileSync(path).subarray(16, 24); return [head.readUInt32BE(0), head.readUInt32BE(4)]; };

it.each(TOOL_IDS)('%s has a page of its own that explains itself in both languages', id => {
  expect(page(id)).toMatch(new RegExp(`<ToolLayout id="${id}"`));
  for (const [words, least] of [[TOOLS[id].zh, 350], [TOOLS[id].en, 900]] as const) {
    expect(words.sections.length).toBeGreaterThanOrEqual(3);
    expect(words.sections.flatMap(section => section.body).join('').length).toBeGreaterThan(least);
    expect(words.description.length).toBeLessThan(230);
  }
  expect(TOOLS[id].sources.length).toBeGreaterThan(0);
  expect(TOOLS[id].sources.every(source => source.url.startsWith('https://'))).toBe(true);
});

it('shows the one service only: no site menu, chat, market bar, sign-in or second ad network', () => {
  for (const source of [layout, ...TOOL_IDS.map(page)]) expect(source).not.toMatch(/import (Nav|BaseLayout|QABot|MarketTape|\w*Monetag|\w*Login)\w* /);
  expect(showsPublisherAds('/tools/fear')).toBe(false);
  expect(showsPublisherAds('/tools')).toBe(false);
});

it.each(TOOL_IDS)('%s is listed for search engines and has a preview and a post picture', id => {
  expect(readFileSync('src/pages/sitemap.xml.ts', 'utf8')).toContain('toolPath');
  expect(size(`public/assets/tools/${id}.png`)).toEqual([1200, 630]);
  expect(size(`public/assets/tools/${id}-post.png`)).toEqual([1080, 1350]);
});

it('keeps the list of entries away from search engines and out of the menu', () => {
  expect(page('index')).toContain('indexable={false}');
  expect(readFileSync('src/components/Nav.astro', 'utf8')).not.toContain('/tools');
});

// 2026-12-24, standing rule: every service is promoted through the same system, so a service without posts is not finished.
it.each(TOOL_IDS)('%s has at least three posts that open with a hook and never go stale', id => {
  const posts = PROMOS[id];
  expect(posts.length).toBeGreaterThanOrEqual(3);
  expect(new Set(posts.map(post => post.id)).size).toBe(posts.length);
  for (const { id: angle, text } of posts) {
    expect(angle).toMatch(/^[a-z0-9-]{1,24}$/);
    expect(text.length).toBeLessThanOrEqual(300);
    expect(text.split('\n')[0].length).toBeLessThanOrEqual(32);
    expect(text.endsWith('：')).toBe(true); // the address follows
    expect(text).not.toMatch(/https?:|今天(漲|跌|收)|保證|必賺|穩賺|主播/);
  }
});

it('hands the posts over with the address, the picture and, for market pages, the note that it is not advice', () => {
  const { services } = promoList();
  expect(services.map(service => service.id)).toEqual(TOOL_IDS.filter(id => !WAITING.includes(id)));
  for (const service of services) {
    expect(service.path).toBe(toolPath(service.id));
    expect(existsSync(`public${service.image}`)).toBe(true);
    expect(service.note !== '').toBe(!['race', 'run-video'].includes(service.id));
  }
});
