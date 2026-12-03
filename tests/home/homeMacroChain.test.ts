import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const component = readFileSync('src/components/HomeMacroChain.astro', 'utf8');

it('keeps the macro diagram outside the navigation link', () => {
  const template = document.createElement('template');
  template.innerHTML = component.split('---')[2];
  const graph = template.content.querySelector('[data-map-graph]');
  expect(graph).not.toBeNull();
  expect(graph?.closest('a')).toBeNull();
  expect(template.content.querySelector('[data-home-macro-map] > a[href]')).not.toBeNull();
});

it('enables the shared pan and zoom controls after Mermaid renders', () => {
  expect(component).toMatch(/await mermaid\.run[\s\S]*addResearchDiagramZoom\(graph,/);
  expect(component).not.toMatch(/data-map-graph[^>]*aria-hidden/);
});
