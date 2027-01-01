import { isDailyReading } from '../seo/articleSeo';
import { articleTopic } from './articleTopic';

export interface Article {
  id: string;
  data: { title: string; description: string; category?: string; tags: string[]; publishDate: Date };
}

export function sortArticles<T extends Article>(articles: T[]): T[] {
  return [...articles].sort((a, b) => b.data.publishDate.valueOf() - a.data.publishDate.valueOf());
}

/** What the list, the sidebar and the home page show: written articles first, then the daily readings, each newest first.
 *  Readings come out every day, so in plain date order they pushed every other article off the first screen (docs/SEO.md). */
export function blogCatalog<T extends { id: string; tags: string[]; category?: string; publishDate: string }>(rows: T[]) {
  const all = sortArticles(rows.map((row) => ({ id: row.id, data: { ...row, category: isDailyReading(row) ? '市場研究' : articleTopic(row), publishDate: new Date(row.publishDate) } as Omit<T, 'category' | 'publishDate'> & { title: string; description: string; category: string; publishDate: Date } })));
  const isReading = ({ id, data }: { id: string; data: { tags: string[] } }) => isDailyReading({ id, tags: data.tags });
  const readings = all.filter(isReading);
  const articles = all.filter((row) => !isReading(row));
  return { articles, readings, all: [...articles, ...readings] };
}

export function filterArticles<T extends Article>(articles: T[], query: string, category: string): T[] {
  const term = query.trim().toLowerCase();
  return articles.filter(({ data }) => (!category || data.category === category) &&
    [data.title, data.description, data.category || '', ...data.tags].join(' ').toLowerCase().includes(term));
}

export type FilterState = { query: string; category: string };
const FILTER_KEY = 'knowledge-filter';
type ReadableStorage = Pick<Storage, 'getItem'> | null;
type WritableStorage = Pick<Storage, 'setItem'> | null;

/** The search and category chosen in the list, kept in sessionStorage so the article page opens with the same results. */
export function loadFilter(storage: ReadableStorage): FilterState {
  const empty = { query: '', category: '' };
  try {
    const saved = JSON.parse(storage?.getItem(FILTER_KEY) ?? 'null');
    return saved && typeof saved.query === 'string' && typeof saved.category === 'string' ? { query: saved.query, category: saved.category } : empty;
  } catch { return empty; }
}

export function saveFilter(storage: WritableStorage, state: FilterState) {
  try { storage?.setItem(FILTER_KEY, JSON.stringify(state)); } catch { /* storage full or blocked: the filter just is not remembered */ }
}
