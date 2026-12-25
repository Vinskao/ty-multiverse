import '../format/today';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { developmentOf, type ResearcherRecord } from '../../src/scripts/about/researcherExperience';
import { byline } from '../../src/scripts/market/researcherByline';
import { peerComparisonHtml } from '../../src/scripts/market/peerComparison';

const read = (path: string) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
const lesson = (day: string, title: string) => ({ id: day + title, skill: 'accounts', day, subject: { zh: '3081 聯亞', en: '3081 LandMark' }, source: 'stock:3081:7',
  title: { zh: title, en: `${title} en` }, lesson: { zh: '內容', en: 'text' } });
const record: ResearcherRecord = {
  id: 'uiobbeci', name: 'Uiobbeci', role: '產業研究員', work: { analyses: 12, subjects: 5, readings: 1 },
  skills: [{ id: 'accounts', zh: '公司財報', en: 'Company accounts', count: 3, latest: '2026-12-24' }, { id: 'peers', zh: '同業比較', en: 'Peer comparison', count: 0, latest: null }],
  experience: [lesson('2026-12-24', 'a'), lesson('2026-12-17', 'b'), lesson('2026-11-19', 'c')],
};

describe('what each researcher has learned', () => {
  it('shows the count per skill, never a score, and the newest lessons first', () => {
    const zh = developmentOf(record, 'zh')!;
    expect(zh.skills).toEqual([{ name: '公司財報', note: '3 筆經驗 · 最近 12/24' }, { name: '同業比較', note: '還沒有紀錄' }]);
    expect(zh.recent.map(row => row.title)).toEqual(['a', 'b']);
    expect(zh.older.map(row => row.title)).toEqual(['c']);
    expect(zh.recent[0].when).toBe('12/24 · 3081 聯亞');
    expect(zh.work).toBe('寫過 12 份分析、5 個標的，精讀出場 1 集');
    const en = developmentOf(record, 'en')!;
    expect(en.skills[0]).toEqual({ name: 'Company accounts', note: '3 lessons · latest Dec 24' });
    expect(developmentOf({ ...record, skills: [{ ...record.skills[0], count: 1 }] }, 'en')!.skills[0].note).toBe('1 lesson · latest Dec 24');
    expect(en.recent[0].when).toBe('Dec 24 · 3081 LandMark');
    expect(en.work).toBe('12 analyses on 5 subjects, 1 daily reading');
  });
  it('leaves out what does not exist yet', () => {
    expect(developmentOf(undefined, 'zh')).toBeNull();
    expect(developmentOf({ ...record, work: { analyses: 0, subjects: 0, readings: 1 } }, 'zh')!.work).toBe('精讀出場 1 集');
    expect(developmentOf({ ...record, work: { analyses: 0, subjects: 0, readings: 0 } }, 'zh')!.work).toBe('');
  });
});

describe('who wrote an analysis', () => {
  it('puts the researcher before the model, in the language of the reader', () => {
    expect(byline({ id: 'chin', name: '陳子晴', role: '總經研究員' }, 'Claude Opus', true)).toBe('陳子晴 · Claude Opus');
    expect(byline({ id: 'chin', name: '陳子晴', role: '總經研究員' }, 'Claude Opus', false)).toBe('Chen Tzu-ching · Claude Opus');
    expect(byline(null, 'Claude Opus', true)).toBe('Claude Opus');
  });
  it('uses the same English names as the cards on /about', () => {
    for (const person of JSON.parse(read('src/storages/researchers.json')).people) {
      expect(byline({ id: person.id, name: person.name.zh, role: '' }, '', false)).toBe(person.name.en);
    }
  });
  it('names the researcher under a peer comparison, and only when the server does', () => {
    const table = (researcher: unknown) => peerComparisonHtml({ id: 'x', name: { zh: '組', en: 'Group' }, figureRows: [], textRows: [], companies: [],
      analysis: { asOf: '2026-12-25', summary: { zh: '', en: '' }, rows: {}, differences: [], sources: [], researcher } } as never, true);
    expect(table({ id: 'uiobbeci', name: 'Uiobbeci', role: '' })).toContain('AI 研究員 Uiobbeci 於 2026-12-25 整理');
    expect(table(null)).toContain('AI 於 2026-12-25 整理');
  });
  it('is on every place an analysis is shown', () => {
    const home = read('src/scripts/index.ts');
    expect(home.match(/byline\(/g)?.length).toBeGreaterThanOrEqual(3);
    expect(read('src/scripts/market/macroChainView.ts')).toContain('byline(analysis.researcher, analysis.model');
  });
});

it('calls the researchers by name, never by a pronoun (owner, 2026-12-25)', () => {
  for (const file of ['src/storages/researchers.json', 'src/scripts/tools/catalog.ts', 'src/components/ResearchTeam.astro', 'src/scripts/about/researcherExperience.ts']) {
    expect(read(file), file).not.toMatch(/她|\b(she|her|hers|herself)\b/i);
  }
  expect(read('src/scripts/tools/catalog.ts')).not.toContain('Maya 看美股');
});
