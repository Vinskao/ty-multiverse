import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { prepareBriefingContent, prepareResumeContent } from '../../src/scripts/portfolio/resumePrint';
import { diagramCard } from '../../src/scripts/portfolio/briefingSource';
import about from '../../src/storages/about.json';
import skills from '../../src/storages/skills.json';
import topics from '../../src/storages/diagram-map.json';

// The live About page wraps the resume sections in a team section whose own heading is not wanted.
const page = () => {
    const root = document.createElement('div');
    root.innerHTML = `
        <section><h2>創辦人的話</h2></section>
        <section class="team-section"><h2>一起打造未來</h2><article>
            <section><h2>背景</h2><div class="name-section"><h1>Wavo</h1></div></section>
            <section><h2>工作經歷</h2>
                <details class="experience-item"><summary class="job-header"><h3>Software Engineer</h3>
                    <span class="company">銀行</span><span class="period">2025/12~Present</span></summary>
                    <div class="project-experience">專案內容</div>
                    <div class="job-tech"><h4 class="job-tech-title">技術與架構圖</h4>
                        <div class="mermaid-diagram" data-diagram="authSequence"><pre class="mermaid">graph TD</pre></div></div></details>
                <details class="experience-item"><summary class="job-header"><h3>Auditor</h3></summary>
                    <div class="project-experience">查核</div></details>
            </section>
        </article></section>
        <section><h2>架構圖總覽</h2></section>`;
    return root;
};

describe('One job list, two printouts', () => {
    it('prints projects of every job on the resume, without diagrams or skill tags', () => {
        const text = prepareResumeContent(page()).textContent!;
        for (const wanted of ['工作經歷', '專案內容', 'Auditor', '查核']) expect(text).toContain(wanted);
        expect(text).not.toContain('技術與架構圖');
        expect(text).not.toContain('graph TD');
    });

    it('prints only the jobs with skills and diagrams on the project briefing', () => {
        const root = page();
        prepareBriefingContent(root);
        expect(root.querySelector('h2')!.textContent).toBe('技術經驗');
        expect(root.querySelector('.mermaid')).not.toBeNull();
        expect(root.textContent).toContain('Software Engineer');
        for (const unwanted of ['Auditor', '專案內容', '背景', '創辦人的話']) expect(root.textContent).not.toContain(unwanted);
    });
});

describe('Diagram titles', () => {
    it('come from the diagram name and the job around it, not from the position on the page', () => {
        const diagram = page().querySelector<HTMLElement>('.mermaid-diagram')!;
        expect(diagramCard(diagram, topics, 'zh')).toEqual({
            topic: topics.authSequence.zh, role: 'Software Engineer', company: '銀行', period: '2025/12~Present',
        });
    });

    it('exist in both languages for every diagram on the page', () => {
        const used = [...readFileSync('src/pages/about.astro', 'utf8').matchAll(/AboutMermaidDiagram id="(\w+)"/g)].map(m => m[1]);
        expect(used.length).toBeGreaterThan(15);
        for (const id of used) {
            const topic = (topics as Record<string, { en: string; zh: string }>)[id];
            expect(topic?.en, id).toBeTruthy();
            expect(topic?.zh, id).toBeTruthy();
        }
    });
});

describe('About page source', () => {
    it('lists each job once', () => {
        const source = readFileSync('src/pages/about.astro', 'utf8');
        expect(source.match(/experienceData\.map\(|experienceData\s*\n\s*\.filter\(/g)).toHaveLength(1);
        expect(source).not.toContain('"Tech Experience"');
    });

    it('uses the job titles of the job data, so a renamed job cannot lose its skills and diagrams', () => {
        const source = readFileSync('src/pages/about.astro', 'utf8');
        const titles = about.experience.map((job) => job.title);
        const listed = source.match(/jobsWithTech = \[([^\]]*)\]/)![1];
        const used = [...listed.matchAll(/"([^"]+)"/g), ...source.matchAll(/job\.title === "([^"]+)"/g)].map((m) => m[1]);
        expect(new Set(used).size).toBe(3);
        for (const title of used) expect(titles).toContain(title);
        const described = skills.categories.flatMap((c: any) => (c.subcategories ?? []).flatMap((s: any) => Object.keys(s.descriptions ?? {})));
        for (const key of described) expect([...titles, ...about.experience.map((job) => job.company)]).toContain(key);
    });
});
