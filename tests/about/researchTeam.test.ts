import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { latestEpisodeOf } from '../../src/scripts/about/researchTeam';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const daily = (day: string, presenter: string, voice: string) => ({ productType: 'daily', day, title: `t${day}`, presenter, voice });

describe('the three researchers on /about', () => {
  it('has one card per researcher, in both languages, and never calls them hosts', () => {
    const card = read('src/storages/researchers.json');
    for (const text of ['基金經理人', '由上而下分析', '總經研究員', '產業研究員', 'Top-down view', 'Macro researcher', 'Industry researcher']) expect(card).toContain(text);
    expect(card).not.toContain('主播');
    expect(read('src/pages/about.astro')).toContain('<ResearchTeam lang={lang} />');
  });
  it('puts two assistants, one per market, under the macro and the industry researcher (2026-12-28)', () => {
    const { people } = JSON.parse(read('src/storages/researchers.json'));
    const under = (id: string) => (people.find((one: { id: string }) => one.id === id).assistants ?? []).map((one: { name: string; role: { zh: string } }) => [one.name, one.role.zh]);
    expect(under('chin')).toEqual([['Kagura', '台股總經研究助理'], ['Shuan', '美股總經研究助理']]);
    expect(under('uiobbeci')).toEqual([['Yui', '美股產業研究助理'], ['Doire', '台股產業研究助理']]);
    expect(under('maya')).toEqual([]);
    for (const id of ['kagura', 'shuan', 'yui', 'doire']) expect(readFileSync(resolve(process.cwd(), `public/assets/researcher-${id}.webp`)).length).toBeLessThan(20_000);
  });
  it('finds the newest episode each one spoke in', () => {
    const items = [
      daily('2026-12-21', 'chin', 'zh-CN-Xiaoqi:DragonHDFlashLatestNeural'),
      daily('2026-12-22', 'duo', 'duo:uiobbeci:maya-pending'),
      daily('2026-12-24', 'cast', 'cast:maya@0.0,chin@30.0'),
    ];
    expect(['maya', 'chin', 'uiobbeci'].map(id => latestEpisodeOf(items, id)?.day)).toEqual(['2026-12-24', '2026-12-24', '2026-12-22']);
    expect(latestEpisodeOf([], 'maya')).toBeNull();
  });
  it('keeps the @ with the company name on the diagram cards', () => {
    const page = read('src/components/ResumePreview.astro');
    expect(page).toContain("'@\\u00a0' + meta.company");
    expect(page).not.toContain("createTextNode(' @ ')");
  });
});
