// In a test file that imports this, today is 2026-12-25, so its fixed dates never gain a year.
import { afterEach, beforeEach, vi } from 'vitest';

beforeEach(() => { vi.setSystemTime(new Date('2026-12-25T04:00:00Z')); });
afterEach(() => { vi.useRealTimers(); });
