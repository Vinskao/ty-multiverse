import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const group = readFileSync('src/pages/palais/group.astro', 'utf8');
const css = readFileSync('src/styles/profile-panel.css', 'utf8');
const panelScript = readFileSync("src/scripts/palais/profilePanel.ts", "utf8");

describe('group page opens the profile panel', () => {
  it('clicking a character opens the panel instead of the bare lightbox', () => {
    expect(group).toContain('openProfilePanel({');
    expect(group).not.toMatch(/characterContainer\.addEventListener\('click', \(\) => openLightbox/);
  });
  it('uses one panel with an inline image', () => {
    expect(group).not.toMatch(/pg-lightbox|onViewImage/);
    expect(panelScript).toContain('profile-portrait');
  });
  it('passes the unfiltered people list so hidden people can still be reached', () => {
    expect(group).toContain('allPeopleData = data;');
  });
  it('loads the panel stylesheet', () => {
    expect(group).toContain('profile-panel.css');
  });
});

describe('profile panel layering and layout', () => {
  it('gives the portrait more space and trims the transparent padding in Sora’s asset', () => {
    expect(panelScript).toContain('portrait.dataset.person = current.name');
    expect(css).toMatch(/\.profile-portrait\s*\{[^}]*height: min\(36dvh, 320px\)/);
    expect(css).toMatch(/\.profile-picture:has\(\.profile-portrait\[data-person="Sora"\]:not\(\[hidden\]\)\)\s*\{[^}]*overflow: hidden/);
    expect(css).toMatch(/\.profile-portrait\[data-person="Sora"\]\s*\{[^}]*height: 164%/);
  });
  it('opens the profile as a native modal above the page overlays', () => {
    expect(panelScript).toContain('root.showModal()');
    expect(panelScript).toContain("root.addEventListener('cancel'");
  });
  it('caps the desktop width and becomes a bottom sheet on phones', () => {
    expect(css).toMatch(/width:\s*min\(420px,\s*100%\)/);
    expect(css).toMatch(/@media \(max-width: 767px\)[\s\S]*max-height:\s*85vh/);
  });
  it('keeps tap targets at least 40px', () => {
    expect(css).toMatch(/\.profile-icon\s*{[^}]*min-height:\s*40px/);
    expect(css).toMatch(/\.profile-toggle\s*{[^}]*min-height:\s*40px/);
  });
});

describe('profile panel themes', () => {
  it('uses the site theme class, not selectors the site never sets', () => {
    expect(css).toMatch(/:root\.theme-dark\s+\.profile-panel/);
    expect(css).not.toMatch(/data-theme|html\.light/);
  });
  it('defaults to a light panel and darkens only under theme-dark', () => {
    const base = /\.profile-panel\s*{[^}]*--profile-bg:\s*([^;]+);/.exec(css)?.[1] ?? '';
    const dark = /:root\.theme-dark\s+\.profile-panel\s*{[^}]*--profile-bg:\s*([^;]+);/.exec(css)?.[1] ?? '';
    expect(base).toMatch(/255,\s*255,\s*255|#fff/i);
    expect(dark).toMatch(/14,\s*16,\s*24/);
  });
  it('uses darker accent colours on the light panel for contrast', () => {
    expect(css).toMatch(/\.profile-panel\s*{[^}]*--c-love:\s*#d6336c/);
    expect(css).toMatch(/:root\.theme-dark\s+\.profile-panel\s*{[^}]*--c-love:\s*#ff6f9c/);
  });
});
