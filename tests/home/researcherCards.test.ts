// @vitest-environment jsdom
// Hovering (or tapping) a researcher on the home page tells who that is; the rest is on the About page (owner, 2026-12-25).
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import dict from '../../src/storages/literalEn.json';
import team from '../../src/storages/researchers.json';
import { showResearchers } from '../../src/scripts/home/researcherCards';
import { translateLiteral } from '../../src/scripts/lang/literal';
import { dailyResearchers } from '../../src/scripts/home/dailyReading';

const read = (path: string) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
const cast = dailyResearchers({ cast: ['maya', 'chin', 'uiobbeci'] });

describe('researcher cards on the home page', () => {
  let box: HTMLElement;
  const faces = () => [...box.querySelectorAll<HTMLButtonElement>('button[data-researcher-face]')];
  const card = () => box.querySelector<HTMLElement>('.home-researcher-card')!;
  const over = (node: Element, type = 'mouse') => node.dispatchEvent(Object.assign(new Event('pointerenter'), { pointerType: type }));
  const out = () => box.dispatchEvent(Object.assign(new Event('pointerleave'), { pointerType: 'mouse' }));
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div class="home-presenter"><h3>研究員每日精讀</h3></div><p id="outside"></p>';
    box = document.querySelector('.home-presenter')!;
    showResearchers(box, cast, '/');
  });

  it('draws one button for each researcher in the reading, before the title', () => {
    expect(faces().map(face => face.getAttribute('aria-label'))).toEqual(['Maya', '陳子晴', 'Uiobbeci']);
    expect(faces().every(face => face.querySelector('img')?.alt === '')).toBe(true);
    expect(box.lastElementChild?.previousElementSibling?.tagName).toBe('H3');
    expect(card().hidden).toBe(true);
  });
  it('introduces the researcher under the mouse and links to that person on the About page', () => {
    over(faces()[1]);
    const person = team.people.find(one => one.id === 'chin')!;
    expect(card().hidden).toBe(false);
    for (const text of [person.name.zh, person.role.zh, person.line.zh, ...person.fields.zh]) expect(card().textContent).toContain(text);
    expect(card().querySelector('a')?.getAttribute('href')).toBe('/about/#researcher-chin');
    expect(card().querySelector('a')?.textContent).toBe('看更多');
    expect(faces().map(face => face.getAttribute('aria-expanded'))).toEqual(['false', 'true', 'false']);
    over(faces()[2]);
    expect(card().textContent).toContain('Uiobbeci');
    expect(card().textContent).not.toContain('陳子晴');
  });
  it('stays while the mouse travels to the card, and goes when it leaves', () => {
    over(faces()[0]); out();
    vi.advanceTimersByTime(100);
    expect(card().hidden).toBe(false);
    box.dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(1000);
    expect(card().hidden).toBe(false);
    out(); vi.advanceTimersByTime(1000);
    expect(card().hidden).toBe(true);
  });
  it('opens and closes with a tap, Escape or a press elsewhere', () => {
    over(faces()[0], 'touch'); // a finger reports "enter" just before the click; that must not open and close it at once
    faces()[0].click(); expect(card().hidden).toBe(false);
    faces()[0].click(); expect(card().hidden).toBe(true);
    faces()[0].click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); expect(card().hidden).toBe(true);
    faces()[0].click();
    document.querySelector('#outside')!.dispatchEvent(new Event('pointerdown', { bubbles: true })); expect(card().hidden).toBe(true);
  });
  it('keeps the card when a mouse presses the face it already opened', () => {
    over(faces()[0]); faces()[0].click();
    expect(card().hidden).toBe(false);
  });
  it('can be drawn again for another day without leaving the old faces', () => {
    showResearchers(box, dailyResearchers({ cast: ['chin'] }), '/');
    expect(faces()).toHaveLength(1);
    expect(box.querySelectorAll('.home-researcher-card')).toHaveLength(1);
  });
});

it('has English for everything on the card and a place to land on the About page', () => {
  for (const person of team.people) for (const text of [person.role.zh, person.line.zh, ...person.fields.zh, '看更多'])
    expect((dict as Record<string, string>)[text], text).toBeTruthy();
  expect(translateLiteral('Maya、陳子晴、Uiobbeci 研究員每日精讀', dict)).toBe('Daily reading by Maya, Chen Tzu-ching and Uiobbeci');
  expect(read('src/components/ResearchTeam.astro')).toContain('id={`researcher-${person.id}`}');
  expect(read('src/pages/index.astro')).toContain('showResearchers(');
  expect(read('src/styles/liquid-glass.css')).toContain(':root .home-researcher-card');
});
