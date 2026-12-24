// 2026-12-11: the founder video on /about speaks English with no controls, so captions are switched on by code, in the
// page language (zh -> Traditional Chinese, otherwise English). Captions from faster-whisper, reviewed by hand.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { captionLanguage, showCaptions } from '../../src/scripts/about/founderCaptions';

const VIDEO_SECONDS = 159.2; // the opening that said the owner's real name was cut on 2026-12-24

function cues(file: string) {
  const text = readFileSync(`public/assets/media/${file}`, 'utf8').replace(/\r\n/g, '\n'); // a Windows checkout
  expect(text.startsWith('WEBVTT')).toBe(true);
  const toSec = (s: string) => { const [h, m, rest] = s.split(':'); return +h * 3600 + +m * 60 + +rest; };
  return [...text.matchAll(/(\d\d:\d\d:\d\d\.\d{3}) --> (\d\d:\d\d:\d\d\.\d{3})\n(.+)/g)]
    .map(([, a, b, line]) => ({ start: toSec(a), end: toSec(b), line }));
}

describe('founder video captions', () => {
  it('has matching English and Chinese files, in order, inside the video length', () => {
    const en = cues('founder-message.en.vtt');
    const zh = cues('founder-message.zh-Hant.vtt');
    expect(en.length).toBeGreaterThan(20);
    expect(zh.map((c) => [c.start, c.end])).toEqual(en.map((c) => [c.start, c.end]));
    en.forEach((c, i) => {
      expect(c.end).toBeGreaterThan(c.start);
      if (i) expect(c.start).toBeGreaterThanOrEqual(en[i - 1].end);
      expect(c.end).toBeLessThanOrEqual(VIDEO_SECONDS);
      expect(c.line.length).toBeLessThanOrEqual(110);
    });
    expect(en[0].start).toBe(0);
    expect(en[0].line).toContain('November 2nd');
    expect(zh[0].line).toContain('11 月 2 日');
  });

  it('picks the caption language from the page language', () => {
    expect(captionLanguage('zh-TW')).toBe('zh-Hant');
    expect(captionLanguage('zh')).toBe('zh-Hant');
    expect(captionLanguage('en')).toBe('en');
    expect(captionLanguage('')).toBe('en');
  });

  it('shows exactly the matching track and hides the other', () => {
    const tracks = [{ language: 'en', mode: 'disabled' }, { language: 'zh-Hant', mode: 'showing' }];
    const video = { textTracks: Object.assign(tracks, { length: tracks.length }) } as unknown as HTMLVideoElement;
    showCaptions(video, 'en');
    expect(tracks.map((t) => t.mode)).toEqual(['showing', 'disabled']);
    showCaptions(video, 'zh-TW');
    expect(tracks.map((t) => t.mode)).toEqual(['disabled', 'showing']);
  });

  it('wires both tracks into the video on the about page', () => {
    const page = readFileSync('src/pages/about.astro', 'utf8');
    expect(page).toMatch(/<track kind="subtitles" src="\/assets\/media\/founder-message\.en\.vtt\?v=2" srclang="en"/);
    expect(page).toMatch(/<track kind="subtitles" src="\/assets\/media\/founder-message\.zh-Hant\.vtt\?v=2" srclang="zh-Hant"/);
    expect(page).toContain('showCaptions(video');
  });
});
