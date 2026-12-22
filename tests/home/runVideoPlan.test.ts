import { expect, it } from 'vitest';
// @ts-expect-error plain script shared with the recorder
import { planFrames } from '../../scripts/runVideoPlan.mjs';

it('shows the finished route, flies once from 0 to 1, and ends on the finished route', () => {
  const frames = planFrames({ fps: 10, introS: 1, flightS: 3, outroS: 2 });
  expect(frames).toHaveLength(10 + 30 + 20);
  expect(frames.slice(0, 10).every((f: any) => f.mode === 'overview')).toBe(true);
  const flight = frames.filter((f: any) => f.mode === 'flight');
  expect(flight[0].progress).toBe(0);
  expect(flight.at(-1).progress).toBe(1);
  expect(flight.every((f: any, i: number) => i === 0 || f.progress > flight[i - 1].progress)).toBe(true);
  expect(frames.at(-1).mode).toBe('overview');
});
