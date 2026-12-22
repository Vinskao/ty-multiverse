import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// About is read as a résumé: describe the work, not the internal product or repository code names.
const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')
    .replace(/https?:\/\/\S+/g, '').replace(/import\.meta\.env\.PUBLIC_\w+|PUBLIC_TYM\w+/g, '');

describe('résumé wording', () => {
    it.each(['src/pages/about.astro', 'src/components/AboutMermaidDiagram.astro', 'src/storages/skills.json'])(
        '%s names no internal product code', (path) => {
            expect(read(path).match(/\btym[bg]-[\w-]+|\/tym[bg]\b|\bTYM[BG]\w*/g) ?? []).toEqual([]);
        });
});
