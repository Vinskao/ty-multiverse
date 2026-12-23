import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { afterAnswer, choiceRow, exits, instrumentChoices, mainMenu, MESSENGER_URL, submenu } from '../../src/scripts/qabot/guide';

afterEach(() => { document.body.innerHTML = ''; });
const labels = (list: { label: string }[]) => list.map((item) => item.label);

describe('guided chat menu', () => {
    it('has six entries, at most two levels, and always a way back', () => {
        const menu = mainMenu(true);
        expect(labels(menu)).toEqual(['看市場', '查個股', '找報告', '創辦人', '使用說明', '聯絡真人']);
        for (const zh of [true, false]) for (const entry of mainMenu(zh)) {
            const { text, choices } = submenu(entry.menu!, zh);
            expect(text).toBeTruthy();
            expect(choices.length).toBeGreaterThan(1);
            expect(choices.at(-1)!.menu).toBe('main');
            expect(choices.slice(0, -1).every((choice) => !choice.menu)).toBe(true);
            if (!zh) expect(labels(choices).join() + text + choices.map((choice) => choice.answer ?? '').join()).not.toMatch(/[\u4e00-\u9fff]/);
        }
    });
    it('only points at pages and sections that exist', () => {
        const home = readFileSync('src/pages/index.astro', 'utf8') + readFileSync('src/components/SemiconductorBenchmark.astro', 'utf8');
        for (const entry of mainMenu(true)) for (const { href } of submenu(entry.menu!, true).choices) {
            if (!href || href.startsWith('https://')) continue;
            const [path, id] = href.split('#');
            expect(() => readFileSync(`src/pages${path === '/' ? '/index' : path.replace(/\/$/, '')}.astro`)).not.toThrow();
            if (id) expect(home).toContain(`id="${id}"`);
        }
    });
    it('lists the instruments with a link that opens each one, and still works when they cannot be read', async () => {
        const ok = async () => ({ ok: true, json: async () => ({ automatic: { positions: [{ code: '3081', name: '聯亞' }, { code: 'A&B', name: '<b>x</b>' }] } }) });
        const list = await instrumentChoices(ok as any, true);
        expect(list[0]).toEqual({ label: '3081 聯亞', href: '/stocks/?stock=3081&name=%E8%81%AF%E4%BA%9E' });
        expect(list[1].href).toContain('stock=A%26B');
        expect(await instrumentChoices((async () => { throw new Error('down'); }) as any, true)).toEqual([]);
    });
    it('offers follow-ups, the page the answer is about, and the menu', () => {
        const list = afterAnswer('/', true, '目前利率偏高，對總經不利。', true);
        expect(list.filter((item) => item.question).length).toBeGreaterThanOrEqual(2);
        expect(list.find((item) => item.href)!.href).toBe('/macro/');
        expect(list.at(-1)!.menu).toBe('main');
        expect(afterAnswer('/macro/', true, '目前利率偏高', true).some((item) => item.href === '/macro/')).toBe(false);
    });
    it('gives every dead end a way out', () => {
        const login = exits('login', true, '/stocks/?stock=3081');
        expect(login[0].href).toBe('/login?redirect=%2Fstocks%2F%3Fstock%3D3081');
        for (const kind of ['busy', 'error'] as const) {
            const out = exits(kind, true, '/');
            expect(out.some((item) => item.href === MESSENGER_URL)).toBe(true);
            expect(out.some((item) => item.menu === 'help')).toBe(true);
            expect(out.some((item) => item.retry)).toBe(kind === 'error');
        }
    });
    it('draws links as links and names as text', () => {
        const pick = vi.fn();
        const row = choiceRow([{ label: '<b>x</b>', href: '/macro/' }, { label: '真人', href: MESSENGER_URL }, { label: '選單', menu: 'main' }], pick);
        expect(row.querySelector('b')).toBeNull();
        const [inside, outside] = row.querySelectorAll('a');
        expect(inside.target).toBe('');
        expect([outside.target, outside.rel]).toEqual(['_blank', 'noopener noreferrer']);
        row.querySelector('button')!.click();
        expect(pick).toHaveBeenCalledWith(expect.objectContaining({ menu: 'main' }));
    });
    it('is wired into the chat: menu, buttons after answers, exits and the last two turns', () => {
        const widget = readFileSync('src/components/QABot.astro', 'utf8');
        expect(widget).toContain('mainMenu(');
        expect(widget).toContain('afterAnswer(');
        // a long message opens at its first line, not at its last button
        expect(widget).toMatch(/private showFromTop\(/);
        expect(widget).toMatch(/exits\("login"/);
        expect(widget).toMatch(/history: this\.turns/);
        // answers are model text built from page content: escaped before any markup is added
        expect(widget).toMatch(/let formattedAnswer = this\.escapeHtml\(answer\)/);
    });
});
