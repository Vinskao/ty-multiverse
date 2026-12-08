import { describe, expect, it } from 'vitest';
import { parseTrioTimeline, trioClipUrl, trioTurnAt } from '../../src/scripts/learn/trioPlayback';
import { presenterForAudio } from '../../src/scripts/learn/presenterSchedule';

const voice = 'trio:maya@0.0,chin@7.5,uiobbeci@70.0,chin@130.2';

describe('trio playback', () => {
  it('reads who speaks from which second', () => {
    expect(parseTrioTimeline(voice)).toEqual([
      { speaker: 'maya', start: 0 }, { speaker: 'chin', start: 7.5 },
      { speaker: 'uiobbeci', start: 70 }, { speaker: 'chin', start: 130.2 },
    ]);
    expect(parseTrioTimeline('zh-CN-XiaoyiNeural')).toEqual([]);
    expect(presenterForAudio(undefined, voice)).toBe('trio');
  });

  it('switches to the speaking presenter and alternates 陳子晴 clips', () => {
    const turns = parseTrioTimeline(voice);
    expect(trioTurnAt(turns, 3)).toBe(0);
    expect(trioTurnAt(turns, 80)).toBe(2);
    expect(decodeURIComponent(trioClipUrl(turns, 0))).toMatch(/reporterTrioMaya\.mp4$/);
    expect(decodeURIComponent(trioClipUrl(turns, 1))).toMatch(/reporterTrio陳子晴\.mp4$/);
    expect(decodeURIComponent(trioClipUrl(turns, 2))).toMatch(/reporterTrioUiobbeci\.mp4$/);
    expect(decodeURIComponent(trioClipUrl(turns, 3))).toMatch(/reporterTrio陳子晴2\.mp4$/);
  });
});

describe('recorded presenter', () => {
  it('uses who read the episode, not the voice', () => {
    expect(presenterForAudio(undefined, 'zh-CN-Xiaoqi:DragonHDFlashLatestNeural', 'maya')).toBe('maya');
    expect(presenterForAudio(undefined, 'zh-CN-Xiaoqi:DragonHDFlashLatestNeural', 'chin')).toBe('chin');
    expect(presenterForAudio(undefined, 'zh-CN-Xiaoqi:DragonHDFlashLatestNeural', null)).toBe('chin');
  });
});
