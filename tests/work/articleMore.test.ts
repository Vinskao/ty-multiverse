import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { initArticleFilter } from '../../src/scripts/work/articleFilter';

const rows = Array.from({ length: 30 }, (_, at) => ({ id: `a${at}`, data: { title: at === 29 ? 'needle' : `t${at}`, description: '', tags: [], category: '', publishDate: '2026-12-01' } }));

it('lists twelve articles at a time; a search still covers all of them', () => {
  document.body.innerHTML = `<input id="article-search"><select id="article-category"><option value=""></option></select>
    <ol>${rows.map(({ id }) => `<li data-article-id="${id}"></li>`).join('')}</ol><button id="article-more"></button>
    <script type="application/json" id="article-catalog">${JSON.stringify(rows)}</script>`;
  initArticleFilter();
  const visible = () => document.querySelectorAll('li:not([hidden])').length;
  const more = document.querySelector<HTMLButtonElement>('#article-more')!;
  expect(visible()).toBe(12);
  more.click();
  expect(visible()).toBe(24);
  more.click();
  expect([visible(), more.hidden]).toEqual([30, true]);
  const search = document.querySelector<HTMLInputElement>('#article-search')!;
  search.value = 'needle'; search.dispatchEvent(new Event('input'));
  expect([visible(), more.hidden]).toEqual([1, true]);
  search.value = ''; search.dispatchEvent(new Event('input'));
  expect(visible()).toBe(12);
});

it('panels that mix their own shade are light in the light theme', () => {
  const css = readFileSync('src/styles/global.css', 'utf8');
  expect(css).toMatch(/:root \{\s*--surface-primary: #ffffff/);
  expect(css).toMatch(/:root\.theme-dark \{\s*--surface-primary: #111827/);
});
