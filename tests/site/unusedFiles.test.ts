import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Every file under src must be reachable from a page. A component nobody shows any more is deleted, not kept (git remembers it).
const files = (dir: string): string[] => readdirSync(dir).flatMap(name => { const path = join(dir, name).replaceAll('\\', '/'); return statSync(path).isDirectory() ? files(path) : [path]; });
const CODE = /\.(astro|tsx?|m?js|css)$/;
const resolve = (from: string, target: string): string | null => {
  const path = target.replace(/\?.*$/, '');
  const base = path.startsWith('.') ? join(dirname(from), path) : path.startsWith('/src/') ? path.slice(1) : /^@\//.test(path) ? `src/${path.slice(2)}` : null;
  if (!base) return null;
  const clean = base.replaceAll('\\', '/');
  return [clean, ...['.ts', '.tsx', '.astro', '.js', '.mjs', '/index.ts', '/index.tsx'].map(end => clean + end)].find(file => existsSync(file) && statSync(file).isFile()) ?? null;
};
const without = (text: string) => text.replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, '');
const links = (file: string) => [...without(readFileSync(file, 'utf8')).matchAll(/(?:from\s*|import\s*\(?\s*|new URL\(\s*|@import\s+(?:url\()?|src=\{?)["'`]([^"'`]+)["'`]/g)].map(found => resolve(file, found[1])).filter((path): path is string => Boolean(path));

export function unreachable(): string[] {
  const all = files('src').filter(file => CODE.test(file) && !file.endsWith('.d.ts'));
  // Scripts run on a schedule or by hand use a few site files too (film queue, race calibration).
  const byScripts = files('scripts').filter(file => CODE.test(file)).flatMap(links);
  const open = all.filter(file => byScripts.includes(file) || file.startsWith('src/pages/') || ['src/middleware.ts', 'src/content.config.ts', 'src/env.ts'].includes(file));
  const seen = new Set(open);
  while (open.length) for (const next of links(open.pop()!)) if (!seen.has(next)) { seen.add(next); open.push(next); }
  return all.filter(file => !seen.has(file));
}

describe('files of the site', () => {
  it('are all used by some page', () => expect(unreachable()).toEqual([]));
});
