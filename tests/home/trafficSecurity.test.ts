import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import english from '../../src/storages/literalEn.json';

it('shows a self-contained traffic protection diagram on the homepage', () => {
  const home = readFileSync('src/pages/index.astro', 'utf8');
  expect(home).toContain('<HomeTrafficSecurity />');
  const component = 'src/components/HomeTrafficSecurity.astro';
  expect(existsSync(component)).toBe(true);
  const diagram = readFileSync(component, 'utf8');
  expect(diagram).toMatch(/HTTPS[\s\S]*HSTS[\s\S]*CSP[\s\S]*Maya/);
  expect(diagram).toContain('@media (max-width: 40rem)');
  expect(diagram).not.toMatch(/<script|client:/);
  expect(english).toHaveProperty('網站流量如何受到保護', 'How we protect site traffic');
});
