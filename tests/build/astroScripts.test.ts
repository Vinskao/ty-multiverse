// Source-string tests stayed green while a component script could not compile and every deploy failed (2026-12-14).
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
  entry.isDirectory() ? files(join(dir, entry.name)) : entry.name.endsWith('.astro') ? [join(dir, entry.name)] : []);

describe('component scripts', () => {
  it('all parse as TypeScript', () => {
    const broken: string[] = [];
    for (const file of files(resolve(process.cwd(), 'src'))) {
      // Only bare <script> blocks are compiled by Astro; ones with attributes may hold JSON or plain JS.
      for (const [, code] of readFileSync(file, 'utf8').matchAll(/^[ \t]*<script>\r?\n([\s\S]*?)^[ \t]*<\/script>/gm)) {
        const { diagnostics = [] } = ts.transpileModule(code, { reportDiagnostics: true, compilerOptions: { target: ts.ScriptTarget.ESNext } });
        if (diagnostics.length) broken.push(`${file}: ${ts.flattenDiagnosticMessageText(diagnostics[0].messageText, ' ')}`);
      }
    }
    expect(broken).toEqual([]);
  }, 30_000);
});
