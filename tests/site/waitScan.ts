// Every place in the browser code that waits: a read, a part of the site that is loaded later, an island. Read from the disk with the
// TypeScript parser, so a new one is found on its first push (tests/site/loadingSystem.test.ts, docs/LOADING.md).
import { readFileSync, readdirSync } from 'node:fs';
import ts from 'typescript';

export interface Wait { file: string; where: string; call: string; shown: boolean }

const SKIP = /^src\/(pages\/api|services\/server|middleware|types|storages|content)|\.d\.ts$|^src\/pages\/[^/]*\.(xml|txt|json|webmanifest)\.ts$/;
// The loading system itself, and the two that stand around `fetch` and are not a read of their own.
const OWN = /^src\/scripts\/(loading\/loading|notice\/notice)\.ts$/;
// `fetch` itself and the names it is handed on under in this repository.
const READS = new Set(['fetch', 'fetcher', 'request', 'client', 'sharedFetch', 'callWithSignIn']);
const SHOWS = /\b(writeWait|writeStatus|waitLine|waitHtml|loadInto|whileBusy|showDrawing)\(|aria-busy|class(Name)?="wait\b|AppLang\??\.busy/;

export const browserFiles = (): string[] => (readdirSync('src', { recursive: true }) as string[]).map(name => `src/${name.replace(/\\/g, '/')}`)
  .filter(name => /\.(ts|tsx|astro)$/.test(name) && !SKIP.test(name) && !OWN.test(name)).sort();

/** The scripts of an .astro file; its frontmatter runs on the server, where the whole page waits together. */
const scripts = (file: string, text: string): string[] => file.endsWith('.astro')
  ? [...text.replace(/^---[\s\S]*?\n---/, '').matchAll(/<script(?![^>]*\b(?:src|type="application\/ld\+json")\s*=?)[^>]*>([\s\S]*?)<\/script>/g)].map(match => match[1])
  : [text];

const nameOf = (node: ts.Node): string | null => {
  if ((ts.isFunctionDeclaration(node) || ts.isMethodDeclaration(node)) && node.name) return node.name.getText();
  if ((ts.isArrowFunction(node) || ts.isFunctionExpression(node))) {
    const parent = node.parent;
    if (ts.isVariableDeclaration(parent) || ts.isPropertyAssignment(parent) || ts.isPropertyDeclaration(parent)) return parent.name.getText();
    if (ts.isCallExpression(parent) && ts.isVariableDeclaration(parent.parent)) return parent.parent.name.getText();
  }
  return null;
};

export function waitsIn(file: string, text = readFileSync(file, 'utf8')): Wait[] {
  const found: Wait[] = [];
  for (const code of scripts(file, text)) {
    const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node)) {
        const target = node.expression;
        const name = target.kind === ts.SyntaxKind.ImportKeyword ? 'import' : ts.isIdentifier(target) ? target.text
          : ts.isPropertyAccessExpression(target) && target.name.text === 'fetch' ? 'fetch'
          : ts.isPropertyAccessExpression(target) && target.name.text === 'createElement' && /^['"]script['"]$/.test(node.arguments[0]?.getText() ?? '') ? 'script' : '';
        if (name === 'import' || name === 'script' || READS.has(name)) {
          // The nearest function with a name; an unnamed one (a listener) belongs to it but is looked at by itself first.
          let shown = false, where = '', at: ts.Node | undefined = node;
          while (at && !where) {
            at = at.parent;
            if (at && ts.isFunctionLike(at)) { shown ||= SHOWS.test(at.getText()); where = nameOf(at) ?? ''; }
          }
          found.push({ file, where: where || 'page', call: name, shown: shown || (!where && SHOWS.test(code)) });
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return found;
}
