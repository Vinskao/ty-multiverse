// Every report, recording and film asks for feedback: nobody has to remember it for the next one (docs/FEEDBACK.md).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { thingOf } from '../../src/scripts/feedback/feedback';
import { peerComparisonHtml, type PeerComparison } from '../../src/scripts/market/peerComparison';
import { reportClaimsDetails } from '../../src/scripts/market/reportClaimsView';

const files = (dir: string): string[] => readdirSync(dir).flatMap(name => { const path = join(dir, name).replaceAll('\\', '/'); return statSync(path).isDirectory() ? files(path) : [path]; });
// Moving pictures and private pages, not something to give an opinion on.
const NOT_ASKED = ['src/pages/palais', 'src/scripts/palais/', 'src/scripts/videoRewind.ts'];
const DECORATION = [/\bmuted\b/];

describe('players', () => {
  it('all have a name in the page', () => {
    const silent: string[] = [];
    for (const file of files('src').filter(path => path.endsWith('.astro') && !NOT_ASKED.some(start => path.startsWith(start)))) {
      for (const [tag] of readFileSync(file, 'utf8').matchAll(/<(?:audio|video)\b[^>]*>/g)) {
        if (!tag.includes('data-feedback=') && !tag.includes('data-podcast-audio') && !DECORATION.some(sign => sign.test(tag))) silent.push(`${file}: ${tag.slice(0, 80)}`);
      }
    }
    expect(silent).toEqual([]);
  });

  it('that are made by a script get one there', () => {
    const makers = files('src').filter(path => /\.(ts|tsx|astro)$/.test(path) && !NOT_ASKED.some(start => path.startsWith(start)))
      .filter(path => /createElement\('audio'\)|createElement\('video'\)/.test(readFileSync(path, 'utf8')) && !/catalogVideo/.test(path));
    expect(makers.length).toBeGreaterThan(0);
    for (const path of makers) expect(readFileSync(path, 'utf8'), path).toContain('dataset.feedback =');
    expect(readFileSync('src/scripts/navigation/podcastPlayer.ts', 'utf8')).toContain('audio.dataset.feedback = `reading:${episode.day}`');
  });
});

describe('texts', () => {
  it.each([['src/scripts/index.ts', ["feedbackEnd('stock'", "feedbackEnd('macro'", "feedbackEnd('research'"]], ['src/pages/index.astro', ["feedbackEnd('reading'"]],
    ['src/pages/work/[...slug].astro', ['data-feedback-end={asked}']], ['src/layouts/ToolLayout.astro', ['data-feedback-end={`tool:${id}`}']], ['src/scripts/cards/shareCards.ts', ['data-feedback-end="card:']]])(
    '%s has its end marks', (file, marks) => { for (const mark of marks) expect(readFileSync(file, 'utf8')).toContain(mark); });

  it('a comparison is asked about once for each version, and not before there is a text', () => {
    const both = (zh: string) => ({ zh, en: zh });
    const data: PeerComparison = { id: 'memory', name: both('記憶體'), figureRows: [], textRows: [], companies: [], analysis: { asOf: '2026-12-23', summary: both('x'), rows: {}, differences: [], sources: [] } };
    const box = document.createElement('div');
    box.innerHTML = peerComparisonHtml(data, true);
    expect(thingOf(box.querySelector<HTMLElement>('[data-feedback-end]')!.dataset.feedbackEnd)).toEqual({ kind: 'peer', target: 'memory.2026-12-23' });
    expect(peerComparisonHtml({ ...data, analysis: null }, true)).not.toContain('data-feedback-end');
  });

  it('the claims of a report end with the question about that report', () => {
    const report = { id: '6b28763e-5896-4a3b-9fbc-c3a09ce1ae4f', claims: [] } as never;
    const details = reportClaimsDetails([report], new Map(), true);
    expect(thingOf((details.lastElementChild as HTMLElement).dataset.feedbackEnd)).toEqual({ kind: 'report', target: '6b28763e-5896-4a3b-9fbc-c3a09ce1ae4f' });
  });
});
