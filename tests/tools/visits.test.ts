import { beforeEach, expect, it, vi } from 'vitest';
const track = vi.hoisted(() => vi.fn());
vi.mock('../../src/scripts/analytics/readerEvents', () => ({ trackReaderEvent: track }));
import { startTool } from '../../src/scripts/tools/start';
import { visitCampaign, visitSource } from '../../src/scripts/tools/source';
import { toolVisitLines } from '../../src/scripts/analytics/northStar';

const at = 'https://tymultiverse.cc/tools/fear';
beforeEach(() => { track.mockClear(); document.body.innerHTML = ''; });

it.each([
  [at, 'https://www.threads.com/@birch_investments/post/1', 'threads'], [at, 'https://l.threads.net/', 'threads'], [at, 'https://l.facebook.com/l.php', 'facebook'],
  [at, 'https://www.google.com.tw/', 'google'], [at, 'https://tymultiverse.cc/', 'site'], [at, '', 'direct'], [at, 'https://example.org/', 'other'],
  [at, 'https://threads.com.evil.example/', 'other'], [`${at}?utm_source=Threads`, '', 'threads'], [`${at}?utm_source=<script>`, '', 'direct'],
])('names the place a visitor came from: %s, %s', (address, referrer, source) => { expect(visitSource(address, referrer)).toBe(source); });

it('keeps only a plain name of the post', () => {
  expect(visitCampaign(`${at}?utm_campaign=vix-40-myth`)).toBe('vix-40-myth');
  expect(visitCampaign(`${at}?utm_campaign=a%20b`)).toBe('');
  expect(visitCampaign(at)).toBe('');
});

it('counts one opening with its source and post, and shares an address without either', async () => {
  Object.assign(window.location, { href: `${at}?utm_source=threads&utm_campaign=divide-16`, origin: 'https://tymultiverse.cc', pathname: '/tools/fear' });
  document.body.dataset.tool = 'fear';
  document.body.innerHTML = '<h1>VIX 到底多少才可怕？</h1><button data-tool-share>分享這一頁</button>';
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.assign(navigator, { clipboard: { writeText } });
  startTool(document);
  expect(track.mock.calls).toEqual([['tool_open', 'fear:threads:divide-16']]);
  document.querySelector('button')!.click();
  document.querySelector<HTMLButtonElement>('.share-copy')!.click();
  await vi.waitFor(() => expect(document.querySelector('.share-copy')!.textContent).toBe('已複製'));
  expect(writeText).toHaveBeenCalledWith(at);
  expect(track).toHaveBeenLastCalledWith('tool_use', 'fear:share');
});

it('does not count moving to another industry or language of the same service as a visit', () => {
  Object.assign(window.location, { href: 'https://tymultiverse.cc/tools/peers/memory', origin: 'https://tymultiverse.cc', pathname: '/tools/peers/memory' });
  document.body.dataset.tool = 'peers';
  const from = (referrer: string) => Object.defineProperty(document, 'referrer', { value: referrer, configurable: true });
  from('https://tymultiverse.cc/tools/peers/ai-optics');
  startTool(document);
  expect(track).not.toHaveBeenCalled();
  from('https://tymultiverse.cc/stocks/');
  startTool(document);
  expect(track).toHaveBeenCalledWith('tool_open', 'peers:site');
  from('');
});

it('tells the owner who came and who used it, most common source first', () => {
  expect(toolVisitLines([{ tool: 'fear', visitors: 12, users: 3, sources: { direct: 2, threads: 10 } }], 'zh')[0]).toMatch(/市場現在有多恐慌.*12 人.*3 人有操作.*threads 10、direct 2/);
  expect(toolVisitLines([], 'en')).toHaveLength(1);
});
