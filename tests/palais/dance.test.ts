import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountDance, playCard, safeFileName, videoTitle, type DanceDeps } from '../../src/scripts/palais/dance';

const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
const page = () => {
  document.body.innerHTML = `<div data-palais-dance><div data-status><span></span></div>
    <button data-download>下載所有影片</button><button data-refresh>重新檢查影片</button><div data-videos></div></div>`;
  return document.querySelector<HTMLElement>('[data-palais-dance]')!;
};
const deps = (videos: DanceDeps['videos']): DanceDeps => ({ videos, url: (file) => `https://img.test/${file}.mp4`, save: vi.fn() });
let stop: AbortController;

beforeEach(() => {
  stop = new AbortController();
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
});
afterEach(() => { stop.abort(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('Palais Dance', () => {
  it('names videos the way people read them and keeps file names legal', () => {
    expect([videoTitle('Miku', 'Miku'), videoTitle('Miku', 'Miku2')]).toEqual(['Miku', 'Miku 2']);
    expect(safeFileName('A/B: 1')).toBe('A_B_ 1.mp4');
  });

  it('shows one card per character, in order, and only prepares the first video of each', async () => {
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} }); // nothing is on screen yet
    const root = page();
    await mountDance(root, stop.signal, deps(async () => ({ Miku: ['Miku', 'Miku2'], Ann: ['Ann'] })));
    expect([...root.querySelectorAll('.video-title')].map((el) => el.textContent)).toEqual(['Ann', 'Miku']);
    const miku = [...root.querySelectorAll('.video-item')[1].querySelectorAll('video')];
    expect(miku.map((video) => video.src)).toEqual(['https://img.test/Miku.mp4', 'https://img.test/Miku2.mp4']);
    expect(miku[1].preload).toBe('none');
    expect(root.querySelector<HTMLButtonElement>('[data-download]')!.disabled).toBe(false);
  });

  it('says so when the list fails, and the refresh button asks again', async () => {
    const root = page();
    const videos = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce({ Ann: ['Ann'] });
    await mountDance(root, stop.signal, deps(videos));
    expect(root.querySelector('[data-status]')!.textContent).toContain('載入失敗');
    const refresh = root.querySelector<HTMLButtonElement>('[data-refresh]')!;
    expect(refresh.disabled).toBe(false);
    refresh.click();
    await flush();
    expect(videos).toHaveBeenLastCalledWith(true);
    expect(root.querySelectorAll('.video-item')).toHaveLength(1);
  });

  it('downloads everything it can and names what failed', async () => {
    const root = page(), tools = deps(async () => ({ Ann: ['Ann'], Bob: ['Bob'] }));
    vi.stubGlobal('confirm', () => true);
    vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response('x', { status: url.includes('Bob') ? 500 : 200 })));
    await mountDance(root, stop.signal, tools);
    root.querySelector<HTMLButtonElement>('[data-download]')!.click();
    await vi.waitFor(() => expect(root.querySelector('[data-status]')!.textContent).toBe('下載完成，1 個失敗：Bob'));
    expect(tools.save).toHaveBeenCalledTimes(1);
  });

  it('plays only while the card is on screen, and lets go of the files when the page is left', () => {
    const video = document.createElement('video');
    video.src = 'https://img.test/a.mp4';
    const visible = playCard([video], stop.signal);
    expect(video.play).not.toHaveBeenCalled();
    visible(true);
    expect(video.play).toHaveBeenCalledTimes(1);
    visible(false);
    expect(video.pause).toHaveBeenCalled();
    stop.abort();
    expect(video.hasAttribute('src')).toBe(false);
  });
});
