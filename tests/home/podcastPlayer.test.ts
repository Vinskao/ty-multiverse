import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { initPodcastPlayer } from '../../src/scripts/navigation/podcastPlayer';
import { podcastEpisodes } from '../../src/services/server/podcastEpisodes';

const item = (title: string, id: string, date: string, extra = '') => `<item><title>${title}</title><description>&lt;p&gt;notes&lt;/p&gt;</description><guid isPermaLink="false">${id}</guid>${extra}<pubDate>${date}</pubDate><enclosure url="https://tymultiverse.cc/api/market/audio/daily/${id}/1" length="1" type="audio/mpeg"/></item>`;
const xml = `<rss><channel><title>show</title>${item('反彈 &amp; 分歧', 'b', 'Mon, 21 Dec 2026 02:15:51 +0000')}${item('最新一集', 'a', 'Tue, 22 Dec 2026 02:12:51 +0000')}${item('日文', 'a:ja', 'Tue, 22 Dec 2026 02:12:51 +0000', '<dc:language>ja-JP</dc:language>')}</channel></rss>`;

it('reads the Chinese episodes from the feed, newest first', () => {
  expect(podcastEpisodes(xml)).toEqual([
    { id: 'a', title: '最新一集', day: '2026-12-22', audio: '/api/market/audio/daily/a/1' },
    { id: 'b', title: '反彈 & 分歧', day: '2026-12-21', audio: '/api/market/audio/daily/b/1' },
  ]);
  expect(podcastEpisodes('not a feed')).toEqual([]);
});

describe('top bar player', () => {
  afterEach(() => { document.body.innerHTML = ''; vi.restoreAllMocks(); });
  const setup = (ok = true) => {
    const markup = readFileSync('src/components/PodcastPlayer.astro', 'utf8');
    document.body.innerHTML = markup.slice(markup.indexOf('<div class="podcast"'), markup.indexOf('<script>'));
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const load = vi.fn(async () => ({ ok, json: async () => ({ episodes: podcastEpisodes(xml) }) }));
    initPodcastPlayer(document, load as any);
    return { play, load, open: document.querySelector('[data-podcast-open]') as HTMLButtonElement, title: () => document.querySelector('[data-podcast-title]')!.textContent };
  };
  it('loads nothing until it is opened, then offers the latest episode', async () => {
    const { load, open, title, play } = setup();
    expect(load).not.toHaveBeenCalled();
    open.click();
    await vi.waitFor(() => expect(title()).toBe('最新一集'));
    expect(play).not.toHaveBeenCalled();
    expect((document.querySelector('audio') as HTMLAudioElement).src).toContain('/daily/a/1');
    expect((document.querySelector('[data-podcast-newer]') as HTMLButtonElement).disabled).toBe(true);
  });
  it('steps to the previous episode, picks from the list, and keeps playing when closed', async () => {
    const { open, title, play } = setup();
    open.click();
    await vi.waitFor(() => expect(title()).toBe('最新一集'));
    (document.querySelector('[data-podcast-older]') as HTMLButtonElement).click();
    expect(title()).toBe('反彈 & 分歧');
    (document.querySelector('[data-podcast-list] button') as HTMLButtonElement).click();
    expect(title()).toBe('最新一集');
    expect(play).toHaveBeenCalledTimes(2);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect((document.querySelector('#podcast-panel') as HTMLElement).hidden).toBe(true);
    expect((document.querySelector('audio') as HTMLAudioElement).src).toContain('/daily/a/1');
  });
  it('says how to retry when the feed is down', async () => {
    const { open, title } = setup(false);
    open.click();
    await vi.waitFor(() => expect(title()).toContain('重試'));
  });
  it('sits on the left of the bar and survives page changes', () => {
    const nav = readFileSync('src/components/Nav.astro', 'utf8');
    expect(nav.indexOf('<PodcastPlayer />')).toBeGreaterThan(nav.indexOf('class="site-brand"'));
    expect(nav.indexOf('<PodcastPlayer />')).toBeLessThan(nav.indexOf('<SiteSearch />'));
    expect(readFileSync('src/components/PodcastPlayer.astro', 'utf8')).toContain('transition:persist');
    expect(readFileSync('src/pages/index.astro', 'utf8')).not.toContain('open.spotify.com/embed');
  });
});
