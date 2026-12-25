import { expect, it } from 'vitest';
import skillsData from '../../src/storages/skills.json';
import { skillBubbles } from '../../src/scripts/skillBubbles';

// The D3 bubble chart was dropped from the homepage in f254ee1; it comes back inside the
// "查看完整技術能力與工具" section with the same scores (shade1 = 5 … shade5 = 1, summed per category).
it('scores each category by summing its skills, with or without subcategories', () => {
    expect(skillBubbles([
        { name: 'A', subcategories: [{ name: 'x', skills: [{ name: 'a', level: 'shade1' }] }, { name: 'y', skills: [{ name: 'b', level: 'shade5' }] }] },
        { name: 'B', skills: [{ name: 'c', level: 'shade3' }, { name: 'd', level: 'unknown' }] },
        { name: 'C' },
    ])).toEqual([
        { id: 'A', name: 'A', value: 6, category: 'A' },
        { id: 'B', name: 'B', value: 3, category: 'B' },
        { id: 'C', name: 'C', value: 0, category: 'C' },
    ]);
});

it('matches the scores of the current skills.json', () => {
    const scores = Object.fromEntries(skillBubbles(skillsData.categories as any).map((b) => [b.name, b.value]));
    expect(scores['Backend Development']).toBe(226);
    expect(scores['AI']).toBe(88);
    expect(scores['CI/CD']).toBe(8);
});

it('includes a game modding category in the homepage skill catalog and chart', () => {
    const category = skillsData.categories.find((item) => item.name === 'Game Modding');
    expect(category).toBeDefined();
    const skills = category?.subcategories?.flatMap((group) => group.skills.map((skill) => skill.name)) ?? [];
    expect(skills).toEqual(expect.arrayContaining(['Mod Dependency Management', 'Game Save Backup and Recovery', 'Game Mod Troubleshooting']));
    expect(skillBubbles(skillsData.categories as any).find((item) => item.name === 'Game Modding')?.value).toBeGreaterThan(0);
});
