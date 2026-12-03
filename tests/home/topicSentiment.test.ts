import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('home topic sentiment', () => {
  it('shows only the weighted report-claim share and explains its scope in both languages', () => {
    const page = readFileSync('src/pages/index.astro', 'utf8');
    const section = page.split('<section class="home-topic-ranking"')[1].split('</section>')[0];
    const translations = JSON.parse(readFileSync('src/storages/i18n.json', 'utf8'));
    expect(section).not.toContain('原始順風');
    expect(section).not.toContain('rawShare');
    expect(section).toContain('加權順風');
    expect(translations.home.topicRankingNote.zh).toContain('不含技術面');
    expect(translations.home.topicRankingNote.en).toContain('technical indicators');
  });
});
