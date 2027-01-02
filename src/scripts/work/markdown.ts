import { micromark } from 'micromark';

// CommonMark's safe defaults escape raw HTML and reject dangerous URL protocols, so every <hN> tag in the output is a
// real Markdown heading (code stays escaped).
// A ```mermaid fence becomes <pre class="mermaid"> for MermaidLoader; its text stays HTML-escaped, and Mermaid reads
// it as text, so a label cannot inject markup (2026-11-30: every article carries at least one flowchart).
export function renderArticle(markdown: string): string {
  let html = micromark(markdown).replace(/<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g, '<pre class="mermaid">$1</pre>');
  // The page header already holds the article title as the only <h1>; move body headings down one level when the
  // article itself starts at "#" (2026-12-07: /work/r2dbc had 12 <h1>).
  if (/<h1>/.test(html)) html = html.replace(/<(\/?)h([1-6])>/g, (_, slash: string, level: string) => `<${slash}h${Math.min(Number(level) + 1, 6)}>`);
  return html;
}
