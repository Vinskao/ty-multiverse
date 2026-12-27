import { describe, expect, it, vi } from 'vitest';
import { bindTrioPlayback, parseTrioTimeline, speakersIn, trioClipUrl, trioTurnAt } from '../../src/scripts/learn/trioPlayback';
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

describe('the content decides who speaks (2026-12-24)', () => {
  it('shows only the researchers of that episode', () => {
    const file = (voice: string, index: number) => decodeURIComponent(trioClipUrl(parseTrioTimeline(voice), index)).split('/').pop();
    expect(['cast:chin@0.0,uiobbeci@70.5', 'cast:maya@0.0,uiobbeci@30', 'cast:maya@0'].map(voice => file(voice, 0)))
      .toEqual(['reporter陳子晴.mp4', 'reporterDuoMaya.mp4', 'reporterMaya.mp4']);
    expect(file('cast:chin@0.0,uiobbeci@70.5', 1)).toBe('reporterUiobbeci.mp4');
    expect(file('trio:maya@0.0,chin@7.5,uiobbeci@70.0,maya@90', 3)).toBe('reporterTrioMaya.mp4');
    expect(speakersIn(parseTrioTimeline('cast:uiobbeci@0,chin@5,uiobbeci@9'))).toEqual(['uiobbeci', 'chin']);
  });
  it('knows Maya by her Chinese voice', () => {
    expect(presenterForAudio(undefined, 'cast:chin@0.0,uiobbeci@70.5', 'cast')).toBe('cast');
    for (const voice of ['zh-CN-XiaomoNeural', 'zh-CN-XiaoxiaoNeural']) expect(presenterForAudio(undefined, voice)).toBe('maya');   // since 2026-12-27, and before
  });
  it('plays a clip backward before it starts again', () => {
    vi.useFakeTimers();
    const list = document.createElement('div'), audio = document.createElement('audio'), video = document.createElement('video');
    const play = vi.spyOn(video, 'play').mockResolvedValue();
    let playing = false;
    Object.defineProperty(audio, 'paused', { get: () => !playing });
    bindTrioPlayback(list, audio, video, 'cast:maya@0');
    playing = true;
    video.currentTime = .3;
    play.mockClear();
    video.dispatchEvent(new Event('ended'));
    vi.advanceTimersByTime(100);
    expect(video.currentTime).toBeLessThan(.3);
    expect(play).not.toHaveBeenCalled();
    vi.advanceTimersByTime(500);
    expect(video.currentTime).toBe(0);
    expect(play).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});
