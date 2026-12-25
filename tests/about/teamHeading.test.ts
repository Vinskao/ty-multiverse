import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { station } from '../../src/scripts/site/stations';

describe('About founder, story and future team', () => {
  const page = readFileSync('src/pages/about.astro', 'utf8');
  it('presents a product journey, with the founder video kept but hidden', () => {
    expect(station('about').lead).toContain('TY Multiverse 的旅程'); // drawn by the page system
    expect(page).toContain('創辦人的話');
    expect(page).toContain('founder-message.mp4');
    expect(page).toContain('preload="auto"');
    // 2026-12-25: hidden until a better one is ready; the markup stays behind one switch.
    expect(page).toContain('const SHOW_FOUNDER_VIDEO = false;');
    expect(page).toContain('{SHOW_FOUNDER_VIDEO && <div class="founder-message">');
    expect(page).toContain('<video autoplay preload="auto"');
    expect(page).not.toContain('"????"');
    expect(page).not.toContain('aria-hidden="true">?</span>');
    expect(page.indexOf('founder-message.mp4')).toBeLessThan(page.indexOf('class="team-section"'));
    expect(page).not.toContain('KTY 的旅程');
  });
  it('keeps the personal experience figures in the founder panel', () => {
    const founder = page.indexOf('<article class="team-member"');
    expect(page.indexOf('class="exp-badges"')).toBeGreaterThan(founder);
    expect(page.indexOf('class="exp-badges"')).toBeLessThan(page.indexOf('</article>', founder));
    for (const label of ['開發經驗', '專案管理經驗', '金融經驗', '總工作經驗']) expect(page).toContain(label);
    expect(page).not.toContain('formatNumber(financeMonths, "count")'); // years only, like the other figures
  });
  it('uses the shared localized product name beside the founder', () => {
    const heading = page.match(/<h3 id="team-founder-title">[^\n]+\n\s*([^\r\n]+)/)?.[1];
    expect(heading).toBe('<p data-i18n="home.productName">{i18n.home.productName[lang]}</p>');
  });
  it('invites leadership and marketing talent without framing a one-person team as the goal', () => {
    expect(page).not.toContain('一人打造、一人營運');
    expect(page).not.toContain('Built and run by one person.');
    expect(page).toContain('CEO');
    expect(page).toContain('行銷');
    expect(page).toContain('mailto:${CONTACT_EMAIL}?subject=');
    expect(page.indexOf('class="team-recruitment"')).toBeGreaterThan(page.indexOf('class="team-section"'));
  });
});
