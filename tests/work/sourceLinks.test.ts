import { expect, it } from 'vitest';
import { linkSources, sourceLabel } from '../../src/scripts/work/sourceLinks';

// 2026-12-23: daily readings listed internal references ("macro-node:CREDIT-SPREADS:5") no reader could understand or open.
const names = new Map([['3081', '聯亞'], ['AVGO', 'Broadcom'], ['X<Y', 'n']]);

it('names each internal reference in plain words and links to where it can be read', () => {
  expect(sourceLabel('macro-node:CREDIT-SPREADS:5', names)).toEqual({ text: '總經分析：公司債信用利差', href: '/macro/#macro-node-credit-spreads' });
  expect(sourceLabel('macro-node:FOCUS-DISCOUNT:5', names)).toEqual({ text: '總經分析：折現率 → 本益比', href: '/macro/#macro-node-focus-discount' });
  expect(sourceLabel('macro:US:35', names)).toEqual({ text: '美國總體經濟分析', href: '/macro/' });
  expect(sourceLabel('outlook:AI:5', names)).toEqual({ text: '年度 AI 長線格局', href: '/reports/#benchmark-outlook' });
  expect(sourceLabel('stock:3081:49', names)).toEqual({ text: '個股分析：聯亞（3081）', href: '/stocks/?stock=3081&name=%E8%81%AF%E4%BA%9E&tab=ai-analysis' });
  expect(sourceLabel('stock:AVGO-US:3', names)?.text).toBe('個股分析：Broadcom（AVGO）');
});

it('still reads well when a name or a chart is unknown', () => {
  expect(sourceLabel('stock:7717:1', new Map())).toEqual({ text: '個股分析：7717', href: '/stocks/?stock=7717&tab=ai-analysis' });
  expect(sourceLabel('macro-node:RETIRED-NODE:1', names)).toEqual({ text: '總經分析', href: '/macro/#macro-chains' });
  expect(sourceLabel('https://www.bls.gov/', names)).toBeNull();
});

it('replaces only list items that are a reference, never article text', () => {
  const html = '<p>stock:3081:49 在內文</p><ul>\n<li>macro-node:YIELD-CURVE:3</li>\n<li>一般文字</li>\n<li><a href="https://a.b">https://a.b</a></li></ul>';
  const out = linkSources(html, names);
  expect(out).toContain('<p>stock:3081:49 在內文</p>');
  expect(out).toMatch(/<li><a href="\/macro\/#macro-node-yield-curve">總經分析：[^<]+<\/a><\/li>/);
  expect(out).toContain('<li>一般文字</li>');
  expect(linkSources('<li>stock:3081:1</li>', new Map([['3081', '<b>&']]))).toContain('&lt;b&gt;&amp;');
});
