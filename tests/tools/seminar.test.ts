// The daily reading as a seminar (docs/STANDALONE_TOOLS.md): who speaks, about what, and a tap on a time listens from there.
import { existsSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clock, dayName, invitationItem, minutes, seminarWords, startSeminar, type Invitation } from '../../src/scripts/tools/seminar';

const invitation: Invitation = { day: '2026-12-24', title: '融資追繳升溫，聯亞與網通看庫存變現', seconds: 401, reading: '大家早安。', audio: '/maya-sawa/market/audio/daily/a/1',
  speakers: [{ id: 'maya', name: 'Maya', role: '基金經理人', topic: '台股融資緩衝快用完' }, { id: 'chin', name: '陳子晴', role: '總經研究員', topic: '利率沒有再升，也還沒鬆' }, { id: 'uiobbeci', name: 'Uiobbeci', role: '產業研究員', topic: '聯亞' }],
  programme: [{ at: 0, speaker: 'maya', topic: '台股融資緩衝快用完', also: [] }, { at: 73, speaker: 'chin', topic: '利率沒有再升，也還沒鬆', also: [] }, { at: 124, speaker: 'uiobbeci', topic: '聯亞', also: ['啟碁'] }] };

describe('how it is said', () => {
  it('writes times, lengths and days in both languages', () => {
    expect([clock(0), clock(73), clock(601)]).toEqual(['0:00', '1:13', '10:01']);
    expect([minutes(401, true), minutes(401, false), minutes(null, true)]).toEqual(['約 7 分鐘', 'about 7 minutes', '']);
    expect(dayName('2026-12-24', true)).toBe('12月24日（四）');
    expect(dayName('2026-12-24', false)).toBe('Thu, Dec 24');
  });

  it('gives a shared address its own title, picture and words', () => {
    const item = invitationItem(invitation, true);
    expect(item.path).toBe('/tools/reading/2026-12-24');
    expect(item.image).toBe('/api/share-image/invitation/2026-12-24.png');
    expect(item.question).toBe(invitation.title);
    expect(item.lead).toContain('兩位 AI 研究員和一位 AI 基金經理人');
    expect(item.description).toMatch(/Maya、陳子晴、Uiobbeci/);
    expect(invitationItem({ ...invitation, speakers: invitation.speakers.slice(1, 2) }, true).lead).toContain('AI 研究員陳子晴主講');
    expect(invitationItem(invitation, false).lead).toMatch(/Two AI researchers and one AI fund manager/);
  });

  it('counts the assistants who speak as assistants', () => {
    const speakers = ['maya', 'shuan', 'chin', 'doire', 'uiobbeci'].map(id => ({ id, name: id, role: '', topic: '' }));
    expect(invitationItem({ ...invitation, speakers }, true).lead).toContain('兩位 AI 研究員、兩位研究助理和一位 AI 基金經理人各講自己的領域');
    expect(invitationItem({ ...invitation, speakers }, false).lead).toContain('Two AI researchers, two research assistants and one AI fund manager, each');
  });

  it('names the researchers in English and has a portrait for each', () => {
    for (const id of ['maya', 'chin', 'uiobbeci', 'kagura', 'shuan', 'yui', 'doire']) {
      expect(seminarWords(false).people[id].role).toMatch(id === 'maya' ? /^Fund manager$/ : ['chin', 'uiobbeci'].includes(id) ? /researcher$/ : /research assistant$/);
      const file = `public/assets/speaker-${id}.webp`;
      expect(existsSync(file)).toBe(true);
      expect(readFileSync(file).length).toBeLessThan(40_000);
    }
  });
});

describe('listening', () => {
  let audio: HTMLAudioElement;
  let used: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    document.body.innerHTML = `<section data-seminar><audio data-brief-audio></audio><ol>${invitation.programme.map(part => `<li><button data-at="${part.at}">x</button></li>`).join('')}</ol></section>`;
    audio = document.querySelector('audio')!;
    audio.play = vi.fn(async () => { audio.dispatchEvent(new Event('play')); });
    let now = 0;
    Object.defineProperty(audio, 'currentTime', { get: () => now, set: value => { now = value; } });
    used = vi.fn();
    startSeminar(document, used);
  });
  afterEach(() => { document.body.innerHTML = ''; });
  const parts = () => [...document.querySelectorAll('button')];

  it('starts at the part that was tapped and counts the use once', () => {
    parts()[1].click();
    expect(audio.currentTime).toBe(73);
    parts()[2].click();
    expect(audio.play).toHaveBeenCalledTimes(2);
    expect(used).toHaveBeenCalledTimes(1);
  });

  it('marks the part that is playing', () => {
    audio.currentTime = 80;
    audio.dispatchEvent(new Event('timeupdate'));
    expect(parts().map(part => part.getAttribute('aria-current'))).toEqual([null, 'true', null]);
    audio.currentTime = 130;
    audio.dispatchEvent(new Event('timeupdate'));
    expect(parts().map(part => part.getAttribute('aria-current'))).toEqual([null, null, 'true']);
  });
});

describe('the pages', () => {
  const component = readFileSync('src/components/tools/Seminar.astro', 'utf8');
  const day = readFileSync('src/pages/tools/reading/[day].astro', 'utf8');
  const latest = readFileSync('src/pages/tools/reading.astro', 'utf8');

  it('ask for feedback after the recording and at the end of the text, for the same thing', () => {
    expect(component).toContain('data-feedback={`reading:${invitation.day}`}');
    expect(component).toContain('data-feedback-end={`reading:${invitation.day}`}');
  });

  it('say that the speakers are AI researchers, and never show the founder', () => {
    expect(seminarWords(true).note).toMatch(/AI 研究團隊.*非投資建議/);
    expect(seminarWords(false).note).toMatch(/AI research team.*not investment advice/);
    for (const source of [component, day, latest]) expect(source).not.toMatch(/founder|創辦人|Wavo/i);
  });

  it('share one component; an unknown day leads to the latest one', () => {
    for (const source of [day, latest]) expect(source).toContain('<Seminar ');
    expect(day).toContain('Astro.redirect');
    expect(day).toContain('indexable={false}');
  });

  it('are kept out of search only because the layout really passes it on', () => {
    const layout = readFileSync('src/layouts/ToolLayout.astro', 'utf8');
    expect(layout).toContain('indexable?: boolean');
    expect(layout).toMatch(/resolvePageMetadata\(path, \{ indexable \}\)/);
    expect(layout).toMatch(/<MainHead[^>]*canonical=\{found\.canonical\}[^>]*robots=\{found\.robots\}/);
  });
});
