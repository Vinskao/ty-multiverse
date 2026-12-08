import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { presenterForAudio } from '../../src/scripts/learn/presenterSchedule';
import { marketClipUrl, marketPresenterPoster } from '../../src/scripts/learn/marketAudioPlayback';
import { dailyPresenterName } from '../../src/scripts/home/dailyReading';

// 2026-12-08: 陳子晴 (Chin) reads the Chinese episodes Maya used to read, with the same voice. Maya only reads the Japanese version.
describe('Chin presenter', () => {
  it('owns the Xiaoqi voice and the former Maya weekdays', () => {
    expect(presenterForAudio('2026-12-09T04:00:00Z', 'zh-CN-Xiaoqi:DragonHDFlashLatestNeural')).toBe('chin');
    expect(presenterForAudio('2026-12-09T04:00:00Z')).toBe('chin');
    expect(dailyPresenterName('2026-12-09')).toBe('陳子晴');
    expect(dailyPresenterName('2026-12-10')).toBe('Uiobbeci');
  });

  it('plays his own clip and shows his picture until the clip exists', () => {
    expect(marketClipUrl(3, 'chin')).toBe('https://tymultiverse.cc/images/people/reporter%E9%99%B3%E5%AD%90%E6%99%B4.mp4');
    expect(marketPresenterPoster('chin')).toBe('https://tymultiverse.cc/images/people/reporter%E9%99%B3%E5%AD%90%E6%99%B4.png');
  });

  it('labels the Learn card with his name', () => {
    expect(readFileSync('src/pages/learn.astro', 'utf8')).toContain("chin: '陳子晴'");
  });
});
