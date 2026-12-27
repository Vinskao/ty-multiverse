import { describe, expect, it } from 'vitest';
import { flightStops, planFlight } from '../../src/scripts/home/runFlight';
import { REPLAY_S } from '../../src/scripts/home/runShare';

const mark = (kind: any, progress: number, record = false) => ({ kind, progress, record });

// 2026-12-27: the camera stayed high up all the way, so the streets and houses could not be seen.
describe('the camera comes down to the streets and goes up again', () => {
  const metres = 12000;
  const flight = planFlight(metres, [0.05, 0.5, 0.95]);

  it('is in the street after the start, at a medal and before the finish, and high up between them', () => {
    for (const stop of [0.05, 0.5, 0.95]) expect(flight.view(stop).zoom).toBeGreaterThan(17.4);
    for (const between of [0.25, 0.75]) expect(flight.view(between).zoom).toBeLessThan(15);
    expect(flight.view(0.5).pitch).toBeGreaterThan(flight.view(0.25).pitch);
  });

  it('slows down there, and still begins and ends on time', () => {
    const speed = (time: number) => ((flight.progressAt(time + 0.001) - flight.progressAt(time)) * metres) / (0.001 * REPLAY_S);
    expect(speed(flight.timeAt(0.5))).toBeLessThan(40);
    expect(speed(flight.timeAt(0.25))).toBeGreaterThan(150);
    expect(flight.progressAt(0)).toBe(0);
    expect(flight.progressAt(1)).toBe(1);
    expect(flight.timeAt(0)).toBe(0);
    expect(flight.timeAt(1)).toBe(1);
    for (const p of [0.1, 0.37, 0.5, 0.9]) expect(flight.progressAt(flight.timeAt(p))).toBeCloseTo(p, 4);
  });

  it('never jumps: neither forwards along the route nor up and down', () => {
    for (const length of [600, 3000, 6000, 12000, 42195]) {
      const plan = planFlight(length, flightStops([mark('1k', 0.45)], length));
      for (let i = 1; i <= REPLAY_S * 30; i++) {
        const [before, now] = [plan.progressAt((i - 1) / (REPLAY_S * 30)), plan.progressAt(i / (REPLAY_S * 30))];
        expect(now).toBeGreaterThan(before);
        expect(Math.abs(plan.view(now).zoom - plan.view(before).zoom)).toBeLessThan(0.06);
      }
    }
  });

  it('never shows the houses at the start and the finish from close by: many runs begin at home', () => {
    for (const length of [600, 1500, 3000, 6000, 12000]) {
      const plan = planFlight(length, flightStops([mark('1k', 0.5)], length));
      for (let m = 0; m <= 200; m += 20) for (const p of [m / length, 1 - m / length]) expect(plan.view(p).zoom).toBeLessThan(16.1);
    }
  });
});

it('comes down at the best medals, records first, and not at two places side by side', () => {
  expect(flightStops([], 6000)).toEqual([500 / 6000, 1 - 500 / 6000]);
  expect(flightStops([], 800)).toEqual([0.5]);
  const [first, last] = [500 / 12000, 1 - 500 / 12000];
  expect(flightStops([mark('split', 0.4), mark('1k', 0.42), mark('whole', 1, true)], 12000)).toEqual([first, 0.42, last]);
  expect(flightStops([mark('1k', 0.3), mark('5k', 0.7, true)], 12000)).toEqual([first, 0.7, last]);
  expect(flightStops([mark('1k', 0.3), mark('split', 0.7)], 6000)).toEqual([500 / 6000, 0.3, 0.7, 1 - 500 / 6000]);
  expect(flightStops([mark('1k', 0.98)], 6000)).toHaveLength(2);
});
