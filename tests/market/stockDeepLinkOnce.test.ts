import { expect, it } from 'vitest';
import { takeStockDeepLink } from '../../src/scripts/market/stockDeepLink';

// 2026-12-23: the chat links to one stock after another without a full page load; only the first one opened.
it('opens each new link once, and leaves the choice alone when the list is drawn again', () => {
  expect(takeStockDeepLink('')).toBeNull();
  expect(takeStockDeepLink('?stock=3081')?.code).toBe('3081');
  expect(takeStockDeepLink('?stock=3081')).toBeNull();
  expect(takeStockDeepLink('?stock=6285')?.code).toBe('6285');
  expect(takeStockDeepLink('')).toBeNull();
  expect(takeStockDeepLink('?stock=6285')?.code).toBe('6285');
});
