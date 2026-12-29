import { describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { bindTrioPlayback, castNames, parseTrioTimeline, speakersIn, trioClipUrl, trioTurnAt, turnPoster } from '../../src/scripts/learn/trioPlayback';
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

describe('the four assistants speak too (2026-12-28)', () => {
  it('cuts between the three in the studio and the own clip of each assistant, over a picture of only the head until the clip exists', () => {
    const voice = 'cast:maya@0,shuan@4,chin@9,doire@20,uiobbeci@30,maya@50', turns = parseTrioTimeline(voice);
    expect(turns.map((_, index) => decodeURIComponent(trioClipUrl(turns, index)).split('/').pop()))
      .toEqual(['reporterTrioMaya.mp4', 'reporterShuan.mp4', 'reporterTrio陳子晴.mp4', 'reporterDoire.mp4', 'reporterTrioUiobbeci.mp4', 'reporterTrioMaya.mp4']);
    expect(turnPoster('doire', false)).toBe('/assets/reporter-doire-close.webp');
    expect(turnPoster('doire', false, true)).toBe('/assets/reporter-doire.webp');
    expect(turnPoster('maya', false)).toBe('');
    // Without an assistant nothing changes.
    expect(decodeURIComponent(trioClipUrl(parseTrioTimeline('cast:maya@0,chin@9'), 0))).toMatch(/reporterMaya\.mp4$/);
  });
  it('fetches the pictures when playback starts, so none is late at its turn', () => {
    const asked: string[] = [];
    vi.stubGlobal('Image', class { set src(url: string) { asked.push(url); } });
    const audio = document.createElement('audio'), video = document.createElement('video');
    bindTrioPlayback(document.createElement('div'), audio, video, 'cast:maya@0,shuan@5,chin@9,doire@20,uiobbeci@30');
    expect(asked).toEqual([]);
    audio.dispatchEvent(new Event('play'));
    audio.dispatchEvent(new Event('play'));
    expect(asked).toEqual(['/assets/reporter-shuan.webp', '/assets/reporter-doire-close.webp']);
    vi.unstubAllGlobals();
  });
  it('uses both clips of Shuan and Doire, also when they speak once an episode', () => {
    const clip = (voice: string, index: number) => trioClipUrl(parseTrioTimeline(voice), index).split('/').pop();
    expect([clip('cast:maya@0,shuan@4', 1), clip('cast:maya@0,shuan@5.5', 1)]).toEqual(['reporterShuan.mp4', 'reporterShuan2.mp4']);
    expect(clip('cast:maya@0,yui@5', 1)).toBe('reporterYui.mp4');
  });
  it('marks the frame only while an assistant speaks, so the tall clip is shown from the head to the waist', () => {
    const frame = document.createElement('div'), audio = document.createElement('audio'), video = document.createElement('video');
    frame.className = 'presenter-frame'; frame.append(video);
    bindTrioPlayback(document.createElement('div'), audio, video, 'cast:maya@0,shuan@5,chin@9');
    expect(frame.dataset.outside).toBe('false');
    for (const [at, outside] of [[6, 'true'], [10, 'false']] as const) {
      Object.defineProperty(audio, 'currentTime', { value: at, configurable: true }); audio.dispatchEvent(new Event('timeupdate'));
      expect(frame.dataset.outside).toBe(outside);
    }
  });
  it('shows Doire and Kagura closer to anybody without full permission, so no belly shows', () => {
    const css = readFileSync('src/styles/learn.css', 'utf8');
    for (const [who, top, bottom] of [['doire', 120, 324], ['kagura', 186, 382]] as const) {
      const rule = css.match(new RegExp(`\\[data-speaker="${who}"\\]:not\\(\\[data-full="true"\\]\\) video \\{ top: -([\\d.]+)%; height: ([\\d.]+)%`))!;
      expect(Number(rule[1])).toBeCloseTo((top / (bottom - top)) * 100, 2);
      expect(Number(rule[2])).toBeCloseTo((832 / (bottom - top)) * 100, 2);
      expect(existsSync(`public/assets/reporter-${who}-close.webp`)).toBe(true);
    }
    const frame = document.createElement('div'), audio = document.createElement('audio'), video = document.createElement('video');
    frame.className = 'presenter-frame'; frame.append(video);
    bindTrioPlayback(document.createElement('div'), audio, video, 'cast:doire@0,maya@5');
    expect(frame.dataset.speaker).toBe('doire');
  });
  it('names a small group and calls a larger one the research team', () => {
    expect(castNames('cast:maya@0,shuan@5,chin@9')).toBe('Maya & Shuan & 陳子晴');
    expect(castNames('cast:maya@0,shuan@5,chin@9,doire@20,uiobbeci@30')).toBe('TY Multiverse Research');
  });
  it('uses the same clips as the server that makes the YouTube video', () => {
    for (const id of ['kagura', 'shuan', 'yui', 'doire']) expect(existsSync(`public/assets/reporter-${id}.webp`)).toBe(true);
  });
});
