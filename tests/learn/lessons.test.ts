import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { learnCatalog, lessonPaths, lessonPlace } from '../../src/scripts/learn/catalog';
import dict from '../../src/storages/literalEn.json';
import { LESSONS, lesson } from '../../src/scripts/learn/lessons';
import { LESSON_DEPTH } from '../../src/scripts/learn/lessonDepth';
import { bindCheck, finishLesson, finishedLessons, showProgress } from '../../src/scripts/learn/progress';

const CJK = /[\u4e00-\u9fff]/;
const inOrder = learnCatalog.flatMap(subject => subject.courses).filter(course => course.kind === 'lesson').map(course => course.id);

describe('every lesson has the same three steps', () => {
  it('has a page for every course in the catalog, and no lesson without a course', () => {
    expect(LESSONS.map(one => one.id).sort()).toEqual([...inOrder].sort());
    expect(lessonPaths).toHaveLength(LESSONS.length);
  });

  it.each(LESSONS.map(one => [one.id, one] as const))('%s: points, a mistake, a place to look, one question and a source', (_id, one) => {
    expect(one.points.length).toBeGreaterThanOrEqual(3);
    expect(one.check.answers).toHaveLength(3);
    expect(one.check.answers.filter(answer => answer.ok)).toHaveLength(1);
    expect(one.see.href).toMatch(/^\//);
    expect(one.source.url).toMatch(/^https:\/\//);
  });

  it('has every text in both languages', () => {
    const texts: { zh: string; en: string }[] = [];
    const walk = (value: unknown): void => {
      if (!value || typeof value !== 'object') return;
      const pair = value as { zh?: unknown; en?: unknown };
      if (typeof pair.zh === 'string' || typeof pair.en === 'string') texts.push(value as { zh: string; en: string });
      Object.values(value).forEach(walk);
    };
    walk(LESSONS);
    expect(texts.length).toBeGreaterThan(200);
    expect(texts.filter(({ zh, en }) => !zh || !en || CJK.test(en)).map(({ zh }) => zh)).toEqual([]);
  });

  // 2027-01-01: the lessons alone were a few hundred characters each, which AdSense reads as thin pages.
  it.each(LESSONS.map(one => one.id))('%s: is worked through with examples in both languages', (id) => {
    const parts = LESSON_DEPTH[id], said = parts.flatMap(part => [part.title, ...part.body]);
    expect(parts.length).toBeGreaterThanOrEqual(4);
    expect(said.map(({ zh }) => zh).join('').length).toBeGreaterThan(400);
    expect(said.filter(({ zh, en }) => !zh || !en || CJK.test(en))).toEqual([]);
  });

  it('shows the question in the browser tab in both languages', () => {
    for (const { id, question } of LESSONS) expect((dict as Record<string, string>)[question.zh], id).toBe(question.en);
  });

  it('does not always put the right answer in the same place', () => {
    expect(new Set(LESSONS.map(one => one.check.answers.findIndex(answer => answer.ok))).size).toBe(3);
  });
});

describe('the order of the lessons', () => {
  it('leads from one lesson to the next, over the end of a subject, and stops after the last', () => {
    expect(lessonPlace('trade')?.next?.id).toBe('semiconductor');
    expect(lessonPlace(inOrder.at(-1)!)?.next).toBeNull();
    expect(lessonPlace('toeic')).toBeNull();
    expect(lesson('nothing')).toBeUndefined();
  });
});

describe('progress', () => {
  // tests/setup.ts replaces localStorage with an empty mock; these need one that remembers
  const kept = new Map<string, string>();
  beforeEach(() => {
    kept.clear(); document.body.innerHTML = '';
    vi.spyOn(localStorage, 'getItem').mockImplementation(key => kept.get(key) ?? null);
    vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => { kept.set(key, value); });
  });

  it('is kept in this browser and survives a broken value', () => {
    finishLesson('rates'); finishLesson('rates'); finishLesson('trade');
    expect([...finishedLessons()]).toEqual(['rates', 'trade']);
    localStorage.setItem('learnDone', '{oops');
    expect(finishedLessons().size).toBe(0);
  });

  it('marks finished lessons and points the main button at the first one left', () => {
    document.body.innerHTML = '<a data-lesson-start href="/learn/inflation">開始第一課</a><b data-lessons-done>0</b><a data-lesson="inflation"></a><a data-lesson="rates"></a>';
    showProgress(document);
    expect(document.querySelector('[data-lesson-start]')!.textContent).toBe('開始第一課');
    finishLesson('inflation');
    showProgress(document);
    const start = document.querySelector<HTMLAnchorElement>('[data-lesson-start]')!;
    expect(start.getAttribute('href')).toBe('/learn/rates');
    expect(start.textContent).toBe('繼續下一課');
    expect(document.querySelector('[data-lessons-done]')!.textContent).toBe('1');
    expect(document.querySelector<HTMLElement>('[data-lesson="inflation"]')!.dataset.done).toBe('true');
  });

  it('explains a wrong answer and finishes the lesson only on the right one', () => {
    document.body.innerHTML = '<div id="q"><button data-answer="0" data-ok="false"></button><p hidden>why</p><button data-answer="1" data-ok="true"></button><p hidden>yes</p></div>';
    let right = 0;
    const root = document.getElementById('q')!;
    bindCheck(root, () => { right += 1; });
    const [wrong, ok] = root.querySelectorAll('button');
    wrong.click();
    expect(right).toBe(0);
    expect((wrong.nextElementSibling as HTMLElement).hidden).toBe(false);
    expect((ok.nextElementSibling as HTMLElement).hidden).toBe(true);
    ok.click();
    expect(right).toBe(1);
    expect(ok.dataset.shown).toBe('right');
  });
});

it('the privacy page says that the progress stays in the browser', () => {
  const page = readFileSync('src/pages/privacy.astro', 'utf8');
  expect(page).toContain('學習中心的完成進度');
  expect(page).toContain('your progress in the learning center');
});
