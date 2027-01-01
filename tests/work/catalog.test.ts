import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { blogCatalog, filterArticles, sortArticles } from '../../src/scripts/work/catalog';

const old = { id: 'java', data: { title: 'Java', description: '基礎筆記', category: 'Java', tags: ['JVM'], publishDate: new Date('2024-01-01') } };
const recent = { id: 'engineering', data: { title: '工程紀錄', description: 'SSR 與驗證', category: 'Engineering', tags: ['Astro'], publishDate: new Date('2026-10-27') } };
describe('knowledge catalog', () => {
  it('sorts newest first without mutating the source', () => {
    const source = [old, recent];
    expect(sortArticles(source)).toEqual([recent, old]);
    expect(source).toEqual([old, recent]);
  });
  it('searches title, description, tags and category case insensitively', () => {
    for (const query of ['工程', ' ssr ', 'ASTRO', 'engineering']) {
      expect(filterArticles([old, recent], query, '')).toEqual([recent]);
    }
  });
  it('combines category and search and supports empty results/reset', () => {
    expect(filterArticles([old, recent], 'Astro', 'Java')).toEqual([]);
    expect(filterArticles([old, recent], '', '')).toHaveLength(2);
    expect(filterArticles([], '', '')).toEqual([]);
  });
});

// 2027-01-01: a reading comes out every day, and in plain date order they filled the first screen of the blog and of every article's sidebar.
describe('written articles come before the daily readings', () => {
  const row = (id: string, publishDate: string, tags: string[] = []) => ({ id, title: id, description: '', tags, publishDate });
  const rows = [row('daily-reading-2026-12-31', '2026-12-31', ['Daily Reading']), row('redis', '2026-10-01', ['Redis']), row('daily-reading-2026-12-30', '2026-12-30'), row('astro-ssr', '2026-12-01', ['Astro'])];
  it('keeps each kind newest first and loses none', () => {
    const { all, articles, readings } = blogCatalog(rows);
    expect(all.map(({ id }) => id)).toEqual(['astro-ssr', 'redis', 'daily-reading-2026-12-31', 'daily-reading-2026-12-30']);
    expect([articles.length, readings[0].id]).toEqual([2, 'daily-reading-2026-12-31']);
  });
  it('files a reading under market research everywhere, never under software engineering', () => {
    expect(blogCatalog(rows).readings.map(({ data }) => data.category)).toEqual(['市場研究', '市場研究']);
  });
  it('is the order of the list, the sidebar and the home page', () => {
    expect(readFileSync('src/pages/work.astro', 'utf8')).toContain('blogCatalog(await readBlog())');
    expect(readFileSync('src/pages/work/[...slug].astro', 'utf8')).toContain('blogCatalog(await readBlog()).all');
    expect(readFileSync('src/services/server/homePublicReads.ts', 'utf8')).toMatch(/homeArticles[\s\S]{0,160}!isDailyReading\(row\)/);
  });
  it('says who runs the site under every article and keeps the editor link for the admin', () => {
    const article = readFileSync('src/pages/work/[...slug].astro', 'utf8');
    expect(article).toMatch(/class="knowledge-owner"[\s\S]*href="\/about\/"[\s\S]*href="\/contact\/"/);
    expect(readFileSync('src/pages/work.astro', 'utf8')).toMatch(/data-palais-admin hidden href="\/work\/manage"/);
  });
});

// 2026-10-27: the article page keeps the search and category chosen in the list.
import { loadFilter, saveFilter } from '../../src/scripts/work/catalog';

describe('remembered list filter', () => {
  const memory = () => { const data = new Map<string, string>(); return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }; };
  it('round-trips the query and category', () => {
    const storage = memory();
    saveFilter(storage, { query: 'java', category: 'Concurrency' });
    expect(loadFilter(storage)).toEqual({ query: 'java', category: 'Concurrency' });
  });
  it('falls back to an empty filter for missing, corrupt or unavailable storage', () => {
    const empty = { query: '', category: '' };
    expect(loadFilter(memory())).toEqual(empty);
    expect(loadFilter({ getItem: () => '{bad json', setItem: () => {} })).toEqual(empty);
    expect(loadFilter({ getItem: () => JSON.stringify({ query: 5, category: null }), setItem: () => {} })).toEqual(empty);
    expect(loadFilter(null)).toEqual(empty);
    expect(() => saveFilter({ getItem: () => null, setItem: () => { throw new Error('quota'); } }, { query: 'x', category: '' })).not.toThrow();
    expect(() => saveFilter(null, { query: 'x', category: '' })).not.toThrow();
  });
});
