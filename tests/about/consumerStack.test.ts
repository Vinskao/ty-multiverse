import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// 2026-12-01: the Consumer moved from Spring WebFlux + R2DBC to Rust (tokio, lapin, sqlx) on 2026-11-30. The open-source
// card and the architecture diagrams on the About page must say what actually runs.
describe('Consumer technology on the site', () => {
  const card = readFileSync('src/components/OpenSourceProjects.astro', 'utf8');
  const i18n = JSON.parse(readFileSync('src/storages/i18n.json', 'utf8')).openSource;
  const diagrams = readFileSync('src/components/AboutMermaidDiagram.astro', 'utf8');

  it('shows the Rust stack on the open-source card', () => {
    const line = card.split('\n').find(l => l.includes("id: 'consumer'"))!;
    expect(line).toContain('Rust');
    expect(line).not.toMatch(/WebFlux|R2DBC/);
  });

  it('describes the Rust consumer in both languages without reactive wording', () => {
    for (const lang of ['zh', 'en'] as const) {
      expect(i18n.consumerHelp[lang]).not.toMatch(/反應式|reactive/i);
      expect(i18n.consumerHelp[lang]).toMatch(/ACK/);
    }
    expect(i18n.consumerHelp.zh).toContain('斷路器');
    expect(i18n.consumerHelp.en).toMatch(/circuit/i);
  });

  it('labels the Consumer pod as Rust in every architecture diagram', () => {
    const consumerLines = diagrams.split('\n').filter(l => /CONSUMER\[|Q\["Classic work queue"\] --> C\[|\bC\["Consumer Pod/.test(l));
    expect(consumerLines.length).toBeGreaterThanOrEqual(3);
    for (const line of consumerLines) {
      expect(line).toContain('Rust');
      expect(line).not.toMatch(/WebFlux|R2DBC/);
    }
    expect(diagrams).not.toContain('Reactive transaction');
  });
});
