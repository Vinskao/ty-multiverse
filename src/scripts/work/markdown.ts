import { micromark } from 'micromark';

// CommonMark's safe defaults escape raw HTML and reject dangerous URL protocols.
// A ```mermaid fence becomes <pre class="mermaid"> for MermaidLoader; its text stays HTML-escaped, and Mermaid reads
// it as text, so a label cannot inject markup (2026-11-30: every article carries at least one flowchart).
export function renderArticle(markdown: string): string {
  return micromark(markdown).replace(/<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g, '<pre class="mermaid">$1</pre>');
}
