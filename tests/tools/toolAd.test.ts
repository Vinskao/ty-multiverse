import { readFileSync } from 'node:fs';
import { beforeEach, expect, it } from 'vitest';
import { ADSENSE_CLIENT, mountToolAd } from '../../src/scripts/ads/adsense';

const box = () => document.querySelector<HTMLElement>('[data-tool-ad]')!;
beforeEach(() => { document.head.innerHTML = ''; document.body.innerHTML = '<aside data-tool-ad hidden></aside>'; });

it('asks Google for nothing before the site is approved', () => {
  expect(mountToolAd(document, true, '')).toBe(false);
  expect(document.querySelector('script')).toBeNull();
  expect(box().hidden).toBe(true);
});

it('asks Google for nothing before the visitor agrees, and only once after', () => {
  expect(mountToolAd(document, false, '123')).toBe(false);
  expect(document.querySelector('script')).toBeNull();
  expect(mountToolAd(document, true, '123')).toBe(true);
  expect(mountToolAd(document, true, '123')).toBe(true);
  expect(document.querySelectorAll('script')).toHaveLength(1);
  expect(document.querySelector('script')!.src).toContain(ADSENSE_CLIENT);
  expect(box().hidden).toBe(false);
});

it('hides the ad again when the visitor withdraws', () => {
  mountToolAd(document, true, '123');
  mountToolAd(document, false, '123');
  expect(box().hidden).toBe(true);
});

it('uses the publisher number of ads.txt and appears on the standalone entries only', () => {
  expect(readFileSync('public/ads.txt', 'utf8')).toContain(ADSENSE_CLIENT.replace('ca-', ''));
  expect(readFileSync('src/layouts/BaseLayout.astro', 'utf8')).not.toMatch(/adsense|ToolAd/);
});
