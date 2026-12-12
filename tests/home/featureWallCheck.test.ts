import { describe, expect, it } from 'vitest';
// @ts-expect-error plain Node script without types
import { judge } from '../../scripts/check-feature-wall.mjs';

const item = { title: '公司事件', href: '/#market-company-events' };
const good = { status: 200, path: '/', found: true, height: 400, text: 300, media: 0, top: 80, cover: 200 };

describe('scheduled feature wall check', () => {
  it('passes a tile that opens its section with content in view', () => {
    expect(judge(item, good)).toEqual([]);
  });
  it('reports a login redirect, a missing or empty section, a jump that landed elsewhere and a lost cover', () => {
    expect(judge(item, { ...good, path: '/login' })[0]).toContain('/login');
    expect(judge(item, { ...good, found: false })[0]).toContain('找不到');
    expect(judge(item, { ...good, height: 0 })[0]).toContain('空白');
    expect(judge(item, { ...good, text: 0 })[0]).toContain('空白');
    expect(judge(item, { ...good, top: 4000 })[0]).toContain('沒有跳到');
    expect(judge(item, { ...good, cover: 404 })[0]).toContain('封面');
    expect(judge(item, { ...good, status: 503 })[0]).toContain('503');
  });
  it('a page tile only needs the page to show something', () => {
    expect(judge({ title: 'x', href: '/macro/' }, { ...good, path: '/macro/', found: false, top: 0 })).toEqual([]);
    expect(judge({ title: 'x', href: '/macro/' }, { ...good, path: '/macro/', text: 0 })[0]).toContain('空白');
  });
});
