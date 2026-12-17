import { describe, expect, it } from 'vitest';
import { pickSections } from '../../src/scripts/portfolio/resumePrint';

// The live About page wraps the resume sections in a team section whose own heading is not wanted.
const page = () => {
    const root = document.createElement('div');
    root.innerHTML = `
        <section><h2>創辦人的話</h2></section>
        <section class="team-section"><h2>一起打造未來</h2><article>
            <section><h2>背景</h2></section>
            <section id="tech"><h2>技術經驗</h2><pre class="mermaid">graph TD</pre></section>
        </article></section>
        <section><h2>架構圖總覽</h2></section>`;
    return root;
};

describe('Project Briefing sections', () => {
    it('keeps the tech section although it sits inside an unwanted wrapper', () => {
        const picked = pickSections(page(), new Set(['Tech Experience', '技術經驗']));
        expect(picked.map((s) => s.id)).toEqual(['tech']);
        expect(picked[0].querySelector('.mermaid')).not.toBeNull();
    });
});
