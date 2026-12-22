import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';

// 2026-12-23: every answer ended by calling a method that no longer existed, which put 「網絡錯誤」 under a good answer.
it('the chat widget only calls methods it defines', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/components/QABot.astro'), 'utf8');
    const defined = new Set([...source.matchAll(/^\s+(?:private|public)\s+(?:async\s+)?(\w+)\s*\(/gm)].map((m) => m[1]));
    const called = new Set([...source.matchAll(/\bthis\.(\w+)\(/g)].map((m) => m[1]));
    expect([...called].filter((name) => !defined.has(name))).toEqual([]);
});
