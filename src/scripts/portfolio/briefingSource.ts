/**
 * The Mermaid source for one diagram, whatever state the page is in. Page transitions can leave a diagram already
 * rendered with only the loader's data-mermaid-source on it, so the overview must not rely on data-original alone.
 */
export function diagramSource(pre: HTMLElement): string {
  const saved = pre.dataset.original || pre.dataset.mermaidSource;
  if (saved) return saved.trim();
  if (pre.querySelector('svg')) return '';
  const text = (pre.textContent ?? '').trim();
  return text.startsWith('<') || text.startsWith('#mermaid') ? '' : text;
}

type Topics = Record<string, { en: string; zh: string }>;

/** The title card of a diagram: its own topic by name, and the job it is shown under. Never by position on the page. */
export function diagramCard(diagram: HTMLElement, topics: Topics, lang: 'en' | 'zh') {
  const job = diagram.closest('.experience-item');
  const text = (selector: string) => job?.querySelector(selector)?.textContent?.trim() ?? '';
  return {
    topic: topics[diagram.dataset.diagram ?? '']?.[lang] ?? '',
    role: text('.job-header h3'),
    company: text('.company'),
    period: text('.period'),
  };
}
