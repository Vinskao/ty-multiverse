// @vitest-environment jsdom
// The product introduction on the home page (owner, 2026-12-25): docs/INTRO_VIDEO.md.
import { readFileSync, statSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import dict from '../../src/storages/literalEn.json';
import { initProductIntro } from '../../src/scripts/home/productIntro';

const read = (path: string) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
// The film itself is a component of its own, because /tools/intro plays the same one.
const component = read('src/components/ProductIntro.astro').replace('<IntroFilm />', () => read('src/components/IntroFilm.astro').split('---\n')[2].trim());
const script = JSON.parse(read('scripts/intro-video/script.json')) as Array<{ lines: string[]; en: string[] }>;

describe('the introduction video', () => {
  let video: HTMLVideoElement, dialog: HTMLDialogElement, track: { language: string; mode: string };
  beforeEach(() => {
    document.body.innerHTML = component.split('---\n')[2].split('<script>')[0].replace(/\{filmFile\([^)]*\)\}/g, '"x"');
    video = document.querySelector('video')!; dialog = document.querySelector('dialog')!;
    track = { language: 'en', mode: 'disabled' };
    Object.defineProperty(video, 'textTracks', { value: [track] });
    video.play = vi.fn(async () => {}); video.pause = vi.fn();
    dialog.showModal = vi.fn(() => { dialog.open = true; });
    dialog.close = vi.fn(() => { dialog.open = false; dialog.dispatchEvent(new Event('close')); });
  });
  const open = () => document.querySelector<HTMLElement>('[data-product-intro-open]')!.click();

  it('downloads nothing until the visitor opens it', () => {
    expect(component).toContain('preload="none"');
    initProductIntro(() => 'zh');
    expect(video.play).not.toHaveBeenCalled();
    open();
    expect(dialog.showModal).toHaveBeenCalledOnce();
    expect(video.play).toHaveBeenCalledOnce();
  });
  it('adds English captions for English readers only', () => {
    let lang = 'zh';
    initProductIntro(() => lang);
    open(); expect(track.mode).toBe('disabled');
    lang = 'en';
    open(); expect(track.mode).toBe('showing');
  });
  it('shows that the video is loading, and stops the sound when closed', () => {
    initProductIntro(() => 'zh');
    open();
    video.dispatchEvent(new Event('waiting'));
    expect(dialog.getAttribute('aria-busy')).toBe('true');
    video.dispatchEvent(new Event('playing'));
    expect(dialog.hasAttribute('aria-busy')).toBe(false);
    document.querySelector<HTMLElement>('[data-product-intro-close]')!.click();
    expect(video.pause).toHaveBeenCalled();
  });
  it('binds once although the page can load again', () => {
    initProductIntro(() => 'zh'); initProductIntro(() => 'zh');
    open();
    expect(dialog.showModal).toHaveBeenCalledOnce();
  });
  it('has a share button next to the close button, in the language of the reader', () => {
    let lang = 'zh';
    initProductIntro(() => lang);
    open();
    const button = () => document.querySelector<HTMLButtonElement>('.product-intro-bar .share-button')!;
    expect(button().textContent).toBe('分享影片');
    button().click();
    expect(document.querySelector<HTMLAnchorElement>('.product-intro-bar .share-menu a[title="LINE"]')!.href).toContain(encodeURIComponent('/tools/intro'));
    lang = 'en';
    open();
    expect(document.querySelectorAll('.product-intro-bar .share-button')).toHaveLength(1);
    expect(button().textContent).toBe('Share this film');
  });
  it('says who presents and that the voice is made by AI', () => {
    expect(component).toContain('由 AI 研究員陳子晴介紹，旁白是 AI 語音');
  });
  it('plays the wide film on a wide screen, in a window of the same shape', () => {
    const condition = component.match(/-wide\.mp4'\)\} type="video\/mp4" media="([^"]+)"/)?.[1];
    expect(condition).toBe('(min-aspect-ratio: 1/1)');
    expect(component.indexOf('-wide.mp4')).toBeLessThan(component.indexOf('-tall.mp4'));
    expect(read('src/styles/index.css')).toMatch(/@media \(min-aspect-ratio:1\/1\) \{ \.product-intro-dialog \{[^}]*16 \/ 9[^}]*\} \.product-intro-dialog video \{ aspect-ratio:16 \/ 9/);
  });
  it('opens with Chen Tzu-ching, who says that the boss is Wavo', () => {
    expect(script[0].lines.join('')).toMatch(/我是陳子晴.*我的老闆是 Wavo/);
  });
});

it('has an English line for every spoken line, and captions that match', () => {
  for (const scene of script) expect(scene.en).toHaveLength(scene.lines.length);
  const captions = read('public/assets/media/product-intro.en.vtt');
  expect(captions.startsWith('WEBVTT')).toBe(true);
  const spoken = captions.split('\n\n').slice(1).map(cue => cue.trim().split('\n').slice(1).join(' '));   // a line may be broken for phones
  expect(spoken).toEqual(script.flatMap(scene => scene.en));
  for (const shape of ['wide', 'tall']) expect(statSync(`public/assets/media/product-intro-${shape}.mp4`).size, shape).toBeLessThan(5_000_000);
});

it('is on the home page and speaks English', () => {
  expect(read('src/pages/index.astro')).toContain('<ProductIntro />');
  const chinese = [...component.split('---\n')[2].split('<script>')[0].matchAll(/>([^<>{]*[\u4e00-\u9fff][^<>{]*)</g)].map(match => match[1].trim());
  expect(chinese.length).toBeGreaterThan(2);
  for (const text of chinese) expect((dict as Record<string, string>)[text], text).toBeTruthy();
});
