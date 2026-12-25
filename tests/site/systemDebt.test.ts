import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import debt from '../../src/storages/systemDebt.json';

// How many ways there are to do the same thing. The numbers may only go down: use what exists (docs/PAGE_SYSTEM.md, skill ui-consistency).
// After cleaning up, lower the number in src/storages/systemDebt.json; the board on /palais shows it.
const files = (readdirSync('src', { recursive: true }) as string[]).map(name => `src/${name.replace(/\\/g, '/')}`).filter(name => /\.(css|astro|tsx?)$/.test(name));
const text = new Map(files.map(name => [name, readFileSync(name, 'utf8')]));
const styles = [...text].filter(([name]) => /\.(css|astro)$/.test(name)).map(([, body]) => body).join('\n');
const distinct = (pattern: RegExp) => new Set([...styles.matchAll(pattern)].map(match => match[1].trim())).size;

export const measured: Record<keyof typeof debt, number> = {
  fontSizes: distinct(/font-size:\s*([^;}!]+)/g),
  radii: distinct(/border-radius:\s*([^;}!]+)/g),
  spinners: [...styles.matchAll(/@keyframes [\w-]*spin/g)].length,
  buttons: distinct(/(\.[a-z][\w-]*(?:primary|button|btn))(?=[\s,{:])/g),
  dateFiles: [...text.values()].filter(body => /toLocale(Date|Time)String\(|\)\.toLocaleString\(|Intl\.DateTimeFormat/.test(body)).length,
  ownerPanels: files.filter(name => /src\/components\/.*Panel\.astro$/.test(name)).length,
  documents: readdirSync('docs').filter(name => name.endsWith('.md')).length,
};

describe('the same thing is not made in one more way', () => {
  for (const key of Object.keys(debt) as (keyof typeof debt)[]) {
    if (key === 'documents' || key === 'ownerPanels') continue; // counted for the board; a new document or panel is not a mistake
    it(`${key}: at most ${debt[key]}`, () => {
      expect(measured[key], `A new variant of ${key} was added. Use an existing value, or .page-action for buttons.`).toBeLessThanOrEqual(debt[key]);
    });
  }
  it('the board counts what is there', () => {
    expect(Math.abs(measured.ownerPanels - debt.ownerPanels)).toBeLessThanOrEqual(3);
    expect(Math.abs(measured.documents - debt.documents)).toBeLessThanOrEqual(10);
  });
});
