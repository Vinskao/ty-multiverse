// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderPromotion, type Promotion } from '../../src/scripts/palais/promotionBoard';

const promotion: Promotion = {
  enabled: true,
  next: { title: '你的全馬能跑多快？', text: '半馬成績乘以 2，不會是你的全馬成績。\n\n算算看：', path: '/tools/race' },
  posts: [{
    tool: 'fear', angle: 'divide-16', title: 'VIX 到底多少才可怕？', text: 'VIX 除以 16。\n\n看今天：', at: '2026-12-25T04:10:00+00:00', visitors: 12,
    channels: {
      threads: { state: 'published', url: 'https://www.threads.com/@x/post/1', views: 1200, likes: 4, replies: 2, reposts: 1 },
      instagram: { state: 'published', url: 'https://www.instagram.com/p/1' },
      facebook: { state: 'failed', url: null },
    },
  }],
};
let root: HTMLElement;
beforeEach(() => { document.body.innerHTML = '<section id="board" hidden></section>'; root = document.getElementById('board')!; });

describe('promotion board (owner only)', () => {
  it('shows who came by which post, the numbers per platform and what goes out next', () => {
    renderPromotion(root, promotion, 'zh');
    expect(root.hidden).toBe(false);
    const text = root.textContent!;
    expect(text).toContain('下一篇');
    expect(text).toContain('你的全馬能跑多快？');
    expect(text).toContain('帶來 12 人');
    expect(text).toMatch(/Threads.*1,200 次瀏覽.*4 個讚.*2 則回覆/);
    expect(root.querySelector('a[href="https://www.threads.com/@x/post/1"]')?.getAttribute('rel')).toContain('noopener');
  });
  it('says which post failed and never shows an unreadable number as zero', () => {
    renderPromotion(root, promotion, 'zh');
    expect(root.textContent).toContain('Facebook 沒有發出');
    expect(root.textContent).not.toMatch(/Instagram[^F]*0 個讚/);
  });
  it('says so when it is switched off or nothing has been posted', () => {
    renderPromotion(root, { enabled: false, posts: [], next: null }, 'zh');
    expect(root.textContent).toContain('自動發文還沒開啟');
    expect(root.textContent).toContain('還沒有推廣貼文');
    renderPromotion(root, { enabled: false, posts: [], next: null }, 'en');
    expect(root.textContent).toContain('Automatic posting is off');
    expect(root.textContent).not.toMatch(/[一-鿿]/);
  });
  // 2026-12-25: every table that can be a post is on the owner's list, also while automatic posting is off.
  it('lists the data cards with their day, their newest issue and whether they were posted', () => {
    const kind = { kind: 'volume-week', title: '本週哪些股票爆大量', issue: '2026-12-25', weekday: 5, posted: null, researcher: 'maya' };
    const cards = { enabled: false, next: { title: '本週哪些股票爆大量', text: '這週有 19 檔', path: '/tools/cards/volume-week/2026-12-25' },
      kinds: [kind, { ...kind, kind: 'revenue', title: '月營收', weekday: null, posted: '2026-12-24T11:00:00+00:00' }, { ...kind, kind: 'insiders', title: null, issue: null }] };
    renderPromotion(root, { ...promotion, cards }, 'zh');
    const list = root.querySelector('details')!;
    expect(list.open).toBe(false);
    expect(list.querySelector('summary')!.textContent).toBe('資料卡：2 種可以發');
    expect(root.textContent).toContain('資料卡的自動發文還沒開啟');
    expect(root.textContent).toContain('下一張：本週哪些股票爆大量');
    const items = [...list.querySelectorAll('li')].map(item => item.textContent);
    expect(items[0]).toMatch(/本週哪些股票爆大量.*週六.*還沒發過/);
    expect(items[1]).toMatch(/月營收.*輪流.*12\/24 發過/);
    expect(items).toHaveLength(2);   // a kind without an issue has nothing to show
    expect(list.querySelector('a')!.getAttribute('href')).toBe('/tools/cards/volume-week/2026-12-25');
    renderPromotion(root, { ...promotion, posts: [], cards }, 'zh');
    expect(root.querySelector('details')).not.toBeNull();
  });
  it('stays hidden without an answer, and links only to https addresses', () => {
    renderPromotion(root, null, 'zh');
    expect(root.hidden).toBe(true);
    const odd = structuredClone(promotion);
    odd.posts[0].channels.threads.url = 'javascript:alert(1)';
    renderPromotion(root, odd, 'zh');
    expect(root.innerHTML).not.toContain('javascript:');
  });
  it('is fed by the same request as the visits and is cleared on sign-out', () => {
    const panel = readFileSync('src/components/AiVisibilityPanel.astro', 'utf8');
    expect(panel).toContain('id="palais-promotion"');
    expect(panel).toContain('toolVisitLines(result.tools');
    expect(panel).toContain('renderPromotion(');
    expect(panel).toMatch(/for \(const id of \['palais-north-star', 'palais-tools', 'palais-promotion'\]\)/);
  });
});
