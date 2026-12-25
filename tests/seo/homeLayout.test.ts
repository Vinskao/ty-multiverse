import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
it('places the return chart in the right half of the pricing introduction, once only', () => {
    document.body.innerHTML = read('src/pages/index.astro');
    const pricing = document.querySelector('.home-product-pricing');
    expect(pricing?.querySelector('.home-product-pricing-copy [data-i18n="home.productPricingTitle"]')).not.toBeNull();
    expect(pricing?.querySelector('#research-economics-return-chart')).not.toBeNull();
    expect(document.querySelector('#market-usage-section #research-economics-panel')).toBeNull();
    expect(document.querySelectorAll('#research-economics-return-chart')).toHaveLength(1);
});
describe('homepage responsive presentation', () => {
    it('presents maintenance experience instead of scored skill graphics', () => {
        const home = read('src/pages/index.astro');
        expect(home).toContain('<MaintainerExperience />');
        expect(home).not.toContain('<SkillsBubbleChart');
        expect(home).not.toContain('class="hero-side"');
        const team = read('src/components/MaintainerExperience.astro');
        expect(team).toContain('產品背後的維護經驗');
        expect(team).toContain('Wavo');
        expect(team).toContain('<details');
    });
    it('keeps range controls compact on mobile', () => {
        const css = read('src/styles/index.css');
        expect(css).not.toMatch(/\.market-chart-controls button, \.market-price-comparison select\s*\{\s*min-height:44px/);
        expect(css).toMatch(/\.market-chart-controls button\s*\{[^}]*min-height:28px/s);
    });
    it('keeps the holdings list in grid flow so sticky positioning cannot cover the next section', () => {
        const css = read('src/styles/index.css');
        expect(css).toMatch(/\.market-overview-grid\s*\{[^}]*align-items:\s*start/s);
        expect(css).toMatch(/\.market-watchlist\s*\{[^}]*position:\s*static/s);
        expect(css).not.toMatch(/\.market-watchlist\s*\{[^}]*position:\s*sticky/s);
    });
    it('gives the usage card and return chart the full dashboard row', () => {
        const css = read('src/styles/index.css');
        expect(css).toMatch(/\.market-overview-grid\s*>\s*\.market-usage-section\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/s);
    });
});

describe('homepage layout fixes (2026-10-26)', () => {
    const css = () => read('src/styles/index.css');
    it('left-aligns the market overview although it sits inside the centered .hero', () => {
        expect(css()).toMatch(/\.home-page \.market-overview\s*\{[^}]*text-align:left/);
        // Chart titles, ranges and readouts were centered by the same inheritance and stay centered.
        expect(css()).toMatch(/\.market-overview \.macro-trend-chart,[^{]*\.market-chart-controls,[^{]*\.market-chart-readout\s*\{\s*text-align:center/);
    });
    it('folds the text-only signal list for AI readers into a details element that stays in the HTML', () => {
        const brief = read('src/components/MarketBrief.astro');
        expect(brief).toMatch(/<details class="market-brief-ai">[\s\S]*class="market-brief-signals"[\s\S]*<\/details>/);
    });
    it('shows the skills bubble chart inside the full skills section', () => {
        const team = read('src/components/MaintainerExperience.astro');
        expect(team).toMatch(/<details class="maintenance-catalog"[\s\S]*<SkillsBubbleChart client:visible[\s\S]*<\/details>/);
    });
});

it('offers Gmail, Outlook and copy in the contact chooser, without the mail-app button that did nothing (2026-10-27)', () => {
    const contact = read('src/components/HomeContact.astro');
    expect(contact).not.toContain('contact-dialog-mailto');
    expect(contact).toContain('id="contact-dialog-gmail"');
    expect(contact).toContain('id="contact-dialog-outlook"');
    expect(contact).toContain('id="contact-dialog-copy"');
});

it('shows the macro logic chains by default with the indicator grid one tab away', () => {
    const home = read('src/pages/index.astro');
    expect(home).toMatch(/data-macro-view="chains"[^>]*>邏輯鏈/);
    expect(home).toContain('<div id="macro-chains" class="macro-chains" role="tabpanel">');
    expect(home).toMatch(/<div id="macro-indicator-grid" class="macro-group-grid" role="tabpanel" hidden>/);
});

it('hides the indicator grid and the release list while the logic chains view is selected (2026-10-27)', () => {
    const css = read('src/styles/market-macro.css');
    // display:grid on .macro-group-grid beat the hidden attribute, so the grid kept showing under the chains.
    expect(css).toMatch(/\.macro-group-grid\[hidden\]\s*\{[^}]*display:\s*none/);
    expect(css).toMatch(/\.macro-dashboard\[data-macro-view="chains"\]\s+#macro-event-list[^{]*\{[^}]*display:\s*none/);
    expect(read('src/pages/index.astro')).toMatch(/id="macro-dashboard"[^>]*data-macro-view="chains"/);
    expect(read('src/scripts/index.ts')).toContain("macro-dashboard')!.dataset.macroView");
});

it('left-aligns the notes section heading on every screen width (2026-10-27)', () => {
    const css = read('src/styles/index.css');
    // .section-title is text-align:center with auto margins, which kept 產品維護與開發筆記 centered inside the left header.
    expect(css).toMatch(/\.home-page \.with-cta \.section-header\s*\{[^}]*justify-self:\s*start[^}]*text-align:\s*left/);
    expect(css).toMatch(/\.home-page \.with-cta \.section-header \.section-title\s*\{[^}]*text-align:\s*left[^}]*margin:\s*0/);
});

it('styles the notes section view-all action as a quiet text link instead of a filled button', () => {
    const home = read('src/pages/index.astro');
    const css = read('src/styles/index.css');
    expect(home).toContain('class="section-view-all"');
    expect(home).not.toContain('class="call-to-action btn is-primary"');
    expect(css).toMatch(/\.section-view-all\s*\{[^}]*background:\s*transparent/);
    expect(css).toMatch(/\.section-view-all:hover,[\s\S]*?\.section-view-all:focus-visible\s*\{[^}]*color:/);
});

it('lists IB-sourced holdings (Japan, Korea, US) in the holdings chip summary, with dashes where they have no chip data (2026-10-27)', () => {
    const brief = read('src/components/MarketBrief.astro');
    expect(brief).toContain('brief?.overseas');
    expect(brief).toMatch(/overseas\.map\(\(s\) => \{[\s\S]*latestQuarter[\s\S]*revenueYoYPercent/);
    expect(brief).toContain('operatingMarginPercent');
    expect(brief).toMatch(/stocks\.length > 0 \|\| overseas\.length > 0/);
    expect(brief).toMatch(/overseas\.filter\(\(s\) => s\.signals\?\.length\)/);
    expect(brief).toContain('海外持股沒有外資、投信、融資與集保籌碼');
});

it('offers direct free reading links and an API enquiry on both pages', () => {
    const contact = read('src/components/HomeContact.astro');
    expect(read('src/pages/contact.astro')).toContain('<HomeContact>');
    expect(contact).toContain('href="/learn/#reading"');
    expect(contact).toContain('href="/reports/"');
    expect(contact).toContain('data-contact-topic="api"');
    expect(contact).not.toMatch(/trial|試用/i);
});
