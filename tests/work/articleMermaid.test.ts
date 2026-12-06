import { describe, expect, it } from 'vitest';
import { renderArticle } from '../../src/scripts/work/markdown';
import { auditArticle, articleTemplate } from '../../src/scripts/work/writingGuide';

// 2026-11-30: every article carries at least one Mermaid flowchart. It is drawn on the article page and posted to
// social media as a square card, so it has to stay readable on a phone (short labels; big charts are paged).
describe('article flowcharts', () => {
  it('turns a mermaid fence into a diagram element while still escaping its text', () => {
    const html = renderArticle('```mermaid\nflowchart TD\n  A["<b>x</b>"] --> B\n```\n\n```ts\nconst a = 1;\n```');
    expect(html).toContain('<pre class="mermaid">flowchart TD');
    expect(html).not.toContain('<b>x</b>');
    expect(html).toContain('language-ts');
  });

  // 2026-12-07 SEO check: /work/r2dbc served 12 <h1> (page title + every Markdown "#"). The header keeps the only <h1>.
  it('keeps the page title as the only <h1> by moving article headings down one level', () => {
    const html = renderArticle('# R2DBC 是什麼？\n\n## 基礎概念\n\n###### 深層\n\n```\n<h1>code</h1>\n```');
    expect(html).not.toMatch(/<h1>/);
    expect(html).toContain('<h2>R2DBC 是什麼？</h2>');
    expect(html).toContain('<h3>基礎概念</h3>');
    expect(html).toContain('<h6>深層</h6>');
    expect(html).toContain('&lt;h1&gt;code&lt;/h1&gt;');
  });

  it('leaves articles that already start at "##" unchanged', () => {
    expect(renderArticle('## 段落\n\n### 小節')).toBe('<h2>段落</h2>\n<h3>小節</h3>');
  });

  const base = articleTemplate(new Date('2026-11-30T00:00:00Z')).replace('slug: new-article', 'slug: x');
  const chart = (label: string) => `\n\n## 流程\n\n\`\`\`mermaid\nflowchart TD\n  A["${label}"] --> B["回覆"]\n\`\`\`\n`;

  it('requires at least one mermaid flowchart', () => {
    const noChart = base.replace(/```mermaid[\s\S]*?```\n/g, '');
    expect(auditArticle(noChart).some(p => p.includes('流程圖'))).toBe(true);
    expect(auditArticle(noChart + chart('訊息進來')).some(p => p.includes('流程圖'))).toBe(false);
  });

  it('flags labels too long to read on a phone', () => {
    const long = base.replace(/```mermaid[\s\S]*?```\n/g, '') + chart('這是一個非常非常非常長而且手機上看不清楚的標籤');
    expect(auditArticle(long).some(p => p.includes('16'))).toBe(true);
  });

  it('ships a template that already contains a phone-friendly flowchart', () => {
    expect(base).toMatch(/```mermaid\nflowchart TD/);
    expect(auditArticle(base).some(p => p.includes('流程圖'))).toBe(false);
  });
});
