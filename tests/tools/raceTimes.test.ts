import { expect, it } from 'vitest';
import { marathonSplits, raceTimes, readTime, showTime } from '../../src/scripts/tools/raceTimes';
import { PROMOS } from '../../src/scripts/tools/promos';

it.each([['50:00', 3000], ['1:50:00', 6600], [' 4:00:00 ', 14400], ['50', 3000], ['1:50', 6600]])('reads %s', (text, seconds) => { expect(readTime(text)).toBe(seconds); });
it.each(['', 'abc', '1:99:00', '0:00', '1:2:3:4'])('refuses %j', text => { expect(readTime(text)).toBeNull(); });
it('follows Riegel: ten kilometres in fifty minutes', () => {
  const times = raceTimes(10, 3000)!;
  expect(times.find(row => row.km === 21.0975)!.seconds / 60).toBeCloseTo(110.3, 0);
  expect(times.find(row => row.km === 42.195)!.seconds / 60).toBeCloseTo(230, 0);
});
it('refuses a pace nobody runs', () => { expect(raceTimes(10, 600)).toBeNull(); expect(raceTimes(10, 60_000)).toBeNull(); expect(raceTimes(0, 600)).toBeNull(); });
it('writes the splits up to the finish', () => { expect(marathonSplits(14400).at(-1)).toMatchObject({ seconds: 14400 }); });
// The posts quote two results of this formula.
it('agrees with the numbers in the posts', () => {
  const text = PROMOS.race.map(post => post.text).join();
  expect(showTime(raceTimes(42.195, 14400)!.find(row => row.km === 10)!.seconds)).toBe('52:10');
  expect(text).toContain('52 分 10 秒');
  expect(Math.round(raceTimes(21.0975, 7200)!.find(row => row.km === 42.195)!.seconds / 60)).toBe(250);
  expect(text).toContain('4 小時 10 分');
});
