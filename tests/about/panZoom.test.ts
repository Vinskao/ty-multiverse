import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { initPanZoom } from '../../src/scripts/panZoom';

const fire = (type: string, target: Element, init: MouseEventInit & { pointerId?: number; deltaY?: number; pointerType?: string } = {}) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, ...init });
    Object.assign(event, { pointerId: init.pointerId ?? 1, deltaY: init.deltaY ?? 0, pointerType: init.pointerType ?? 'mouse' });
    target.dispatchEvent(event);
    return event;
};
const view = () => document.querySelector('.mermaid-diagram') as HTMLElement;
const chart = () => document.querySelector('.mermaid') as HTMLElement;
const scale = () => Number(/scale\(([\d.]+)\)/.exec(chart().style.transform)?.[1] ?? 1);

describe('diagram pan and zoom', () => {
    beforeAll(() => initPanZoom());
    beforeEach(async () => {
        document.body.innerHTML = '<div class="mermaid-diagram"><pre class="mermaid"><svg></svg></pre></div>';
        await new Promise((r) => setTimeout(r, 0));
    });
    it('gives every diagram zoom in, zoom out and reset buttons', () => {
        const buttons = [...view().querySelectorAll<HTMLButtonElement>('.pz-controls button')];
        expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(['放大 / Zoom in', '縮小 / Zoom out', '重置 / Reset']);
        buttons[0].click();
        expect(scale()).toBeCloseTo(1.25);
        buttons[1].click();
        buttons[1].click();
        expect(scale()).toBeCloseTo(0.8);
        buttons[2].click();
        expect(chart().style.transform).toBe('');
    });
    it('zooms with Ctrl + wheel and leaves plain scrolling to the page', () => {
        expect(fire('wheel', chart(), { deltaY: -100 }).defaultPrevented).toBe(false);
        expect(chart().style.transform).toBe('');
        expect(fire('wheel', chart(), { ctrlKey: true, deltaY: -100 }).defaultPrevented).toBe(true);
        expect(scale()).toBeGreaterThan(1);
    });
    it('moves the view while the pointer is held down', () => {
        fire('pointerdown', chart(), { clientX: 10, clientY: 10 });
        fire('pointermove', chart(), { clientX: 60, clientY: 30 });
        fire('pointerup', chart(), { clientX: 60, clientY: 30 });
        expect(chart().style.transform).toContain('translate(50px, 20px)');
        fire('pointermove', chart(), { clientX: 200, clientY: 200 });
        expect(chart().style.transform).toContain('translate(50px, 20px)');
    });
    it('pinches to zoom with two fingers', () => {
        fire('pointerdown', chart(), { pointerId: 1, clientX: 100, clientY: 100 });
        fire('pointerdown', chart(), { pointerId: 2, clientX: 200, clientY: 100 });
        fire('pointermove', chart(), { pointerId: 2, clientX: 300, clientY: 100 });
        expect(scale()).toBeCloseTo(2);
        fire('pointerup', chart(), { pointerId: 1 });
        fire('pointerup', chart(), { pointerId: 2 });
    });
    // 2026-12-24, on the owner's phone: tap once to focus (the border lights up), two fingers resize, tap again to let go.
    const touch = (type: string, target: Element, x: number, y: number, pointerId = 1) => fire(type, target, { pointerId, pointerType: 'touch', clientX: x, clientY: y });
    const tapOn = (target: Element) => { touch('pointerdown', target, 50, 50); touch('pointerup', target, 51, 52); };
    const pinch = () => {
        touch('pointerdown', chart(), 100, 100, 1); touch('pointerdown', chart(), 200, 100, 2);
        touch('pointermove', chart(), 300, 100, 2);
        touch('pointerup', chart(), 100, 100, 1); touch('pointerup', chart(), 300, 100, 2);
    };
    it('ignores fingers until a tap focuses the diagram, and a second tap lets go', () => {
        pinch();
        expect(chart().style.transform).toBe('');
        expect(view().classList.contains('pz-focused')).toBe(false);
        tapOn(chart());
        expect(view().classList.contains('pz-focused')).toBe(true);
        pinch();
        expect(scale()).toBeCloseTo(2);
        expect(view().classList.contains('pz-focused')).toBe(true);
        tapOn(chart());
        expect(view().classList.contains('pz-focused')).toBe(false);
        const before = chart().style.transform;
        pinch();
        expect(chart().style.transform).toBe(before);
    });
    it('keeps the page still only while a diagram is focused', () => {
        const move = () => { const event = new Event('touchmove', { bubbles: true, cancelable: true }); chart().dispatchEvent(event); return event.defaultPrevented; };
        expect(move()).toBe(false);
        tapOn(chart());
        expect(move()).toBe(true);
        tapOn(chart());
        expect(move()).toBe(false);
    });
    it('does not focus when the finger was scrolling, and a tap elsewhere lets go', () => {
        touch('pointerdown', chart(), 50, 50); touch('pointermove', chart(), 50, 90); touch('pointercancel', chart(), 50, 90);
        expect(view().classList.contains('pz-focused')).toBe(false);
        tapOn(chart());
        expect(view().classList.contains('pz-focused')).toBe(true);
        tapOn(document.body);
        expect(view().classList.contains('pz-focused')).toBe(false);
    });
    it('is loaded by the diagram component', () => {
        expect(readFileSync(resolve(process.cwd(), 'src/components/MermaidDiagram.astro'), 'utf8')).toContain('initPanZoom()');
    });
});
