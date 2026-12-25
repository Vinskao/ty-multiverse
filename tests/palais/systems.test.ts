import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NEXT, SYSTEMS } from '../../src/scripts/palais/systems';
import { isLate, readLive } from '../../src/scripts/palais/systems.live';

describe('the systems board', () => {
  it('names a check for every system, and what should happen for every candidate', () => {
    expect(new Set([...SYSTEMS, ...NEXT].map(one => one.id)).size).toBe(SYSTEMS.length + NEXT.length);
    for (const one of SYSTEMS) { expect(one.unifies, one.id).toBeTruthy(); expect(one.check, one.id).toBeTruthy(); if (one.figure !== null) expect(one.figure, one.id).toBeGreaterThan(0); }
    for (const one of NEXT) { expect(one.figure, one.id).toBeGreaterThan(1); expect(one.then, one.id).toBeTruthy(); }
  });

  it('shows nothing internal: the HTML of the page can be read by anyone', () => {
    const texts = JSON.stringify([SYSTEMS, NEXT]);
    expect(texts).not.toMatch(/\.(md|ts|py|yml)\b|localhost|\d+\.\d+\.\d+\.\d+|token|secret|密碼|金鑰/i);
  });

  it('is the first block of the page', () => {
    const page = readFileSync('src/pages/palais.astro', 'utf8');
    expect(page.indexOf('<SystemsBoard')).toBeGreaterThan(-1);
    expect(page.indexOf('<SystemsBoard')).toBeLessThan(page.indexOf('<FeedbackPanel'));
  });

  it('reads the newest date and marks it when it is late', () => {
    expect(readLive('reading', { episodes: [{ day: '2026-12-23' }, { day: '2026-12-25' }, { day: 'soon' }] })).toEqual({ day: '2026-12-25' });
    expect(readLive('cards', { kinds: [{ issues: ['2026-12-20'] }, { issues: ['2026-12-24', '2026-12-01'] }, {}] })).toEqual({ figure: 3, day: '2026-12-24' });
    expect(readLive('cards', {})).toBeNull();
    const now = new Date('2026-12-25T17:00:00Z'); // already the 26th in Taipei
    expect(isLate('2026-12-23', now)).toBe(false);
    expect(isLate('2026-12-22', now)).toBe(true);
  });
});
