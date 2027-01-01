import type { APIRoute } from 'astro';
import { readBlog } from '../services/server/blog';
import { buildSitemapXml } from '../scripts/seo/siteMetadata';
import { isDailyReading } from '../scripts/seo/articleSeo';
import { peerGroups } from '../services/server/peers';
import { cardPaths } from '../services/server/shareCards';
import { TOOL_IDS, toolPath } from '../scripts/tools/catalog';
import { lessonPaths } from '../scripts/learn/catalog';

export const prerender = false;

const publicPaths = ['/', '/about', '/contact', '/privacy', '/reports/', '/macro/', '/stocks/', '/work', '/learn', '/vitality', '/my-assets', '/api-reference', ...TOOL_IDS.map(toolPath), ...lessonPaths];
// Last article list that loaded: a slow or restarting Maya must not drop every article from the sitemap (2026-11-14).
let lastArticlePaths: string[] = [];
let lastPeerPaths: string[] = [];
let lastCardPaths: string[] = [];

export const GET: APIRoute = async () => {
  const paths = [...publicPaths];
  try {
    const articles = await readBlog();
    if (Array.isArray(articles)) {
      lastArticlePaths = articles
        .filter(article => typeof article?.id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.id) && !isDailyReading(article))
        .map(article => `/work/${article.id}`);
    }
  } catch {
    // Article service unavailable: fall back to the last list that loaded.
  }
  try { lastPeerPaths = (await peerGroups()).filter(group => group.revision > 0).map(group => `/tools/peers/${group.id}`); } catch { /* the last list */ }
  try { lastCardPaths = await cardPaths(); } catch { /* the last list */ }
  paths.push(...lastArticlePaths, ...lastPeerPaths, ...lastCardPaths);

  return new Response(buildSitemapXml(paths), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
