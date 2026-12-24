import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { dailyPresenter } from '../../src/scripts/home/dailyReading';

const read = (file: string) => readFileSync(file, 'utf8');
// All from the owner's list of 2026-12-23.
it('folds rules and method notes until they are wanted', () => {
  const page = read('src/pages/index.astro');
  expect(page).toMatch(/<details class="ui-rule"><summary>[^<]+<\/summary><p data-i18n="home\.topicRankingNote">/);
  expect(read('src/components/SemiconductorBenchmark.astro')).toMatch(/<details class="ui-rule"><summary>[\s\S]*?<ol class="benchmark-method">[\s\S]*?<\/ol>\s*<\/details>/);
});
it('shows no technical reading for macro topics', () => {
  expect(read('src/pages/index.astro')).toContain("topic.tagId !== 'macro' && <span class=\"home-topic-technical");
  expect(read('src/services/server/topicTechnical.ts')).toContain("topic.tagId === 'macro') continue");
});
it('puts the presenter beside the daily reading title', () => {
  expect(dailyPresenter('2026-12-22')).toEqual({ id: 'uiobbeci', name: 'Uiobbeci', image: '/assets/presenter-uiobbeci.webp' });
  expect(dailyPresenter('2026-12-21')).toEqual({ id: 'chin', name: '陳子晴', image: '/assets/presenter-chin.webp' });
  expect(read('src/pages/index.astro')).toMatch(/home-presenter"><h3 id="home-daily-maya-title"/);
});
it('stacks company events on a phone instead of squeezing four columns', () => {
  const css = read('src/styles/index.css');
  expect(css).toMatch(/@media \(max-width: 768px\) \{[\s\S]*?tr:has\(> \.event-date\) \{ display: grid/);
  expect(css).toMatch(/\.event-date, [^{]*\.event-code \{ white-space: nowrap/);
  expect(read('src/scripts/index.ts')).toContain('event.name !== event.code');
});
it('tells visitors how their own AI can use the site', () => {
  const page = read('src/pages/index.astro');
  for (const target of ['https://tymultiverse.cc/llms.txt', '/api-reference/#research-mcp', '/brief.md']) expect(page).toContain(target);
});

// 2026-12-23: an empty bar reads as 0% or as broken; a topic without a share says so in words and draws no bar.
it('never draws an empty tailwind bar', () => {
  const page = read('src/pages/index.astro');
  expect(page).toContain("{share !== null && <span class=\"home-topic-bar\"");
  expect(page).toContain('尚無近期順逆風主張');
  expect(page).not.toContain('share ?? 0');
});
