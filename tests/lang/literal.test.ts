import { beforeEach, describe, expect, it } from 'vitest';
import { createLiteralTranslator, translateLiteral } from '../../src/scripts/lang/literal';

const dict = {
  '最近作答': 'Recent attempts',
  '基礎': 'Basic',
  '{n} 題，尚未開始': '{n} questions, not started',
  '已完成 {done} 輪｜上次 {score}/{total}': '{done} rounds done | last {score}/{total}',
  '{level}題組': '{level} set',
};

describe('translateLiteral', () => {
  it('translates exact strings and keeps surrounding whitespace', () => {
    expect(translateLiteral(' 最近作答\n', dict)).toBe(' Recent attempts\n');
  });
  it('fills templates and translates captured parts that have their own entry', () => {
    expect(translateLiteral('85 題，尚未開始', dict)).toBe('85 questions, not started');
    expect(translateLiteral('已完成 3 輪｜上次 17/20', dict)).toBe('3 rounds done | last 17/20');
    expect(translateLiteral('基礎題組', dict)).toBe('Basic set');
  });
  it('leaves unknown Chinese (user content) and non-Chinese text untouched', () => {
    expect(translateLiteral('台積電 2330 結論維持', dict)).toBe('台積電 2330 結論維持');
    expect(translateLiteral('Save', dict)).toBe('Save');
    expect(translateLiteral('constructor', dict)).toBe('constructor');
  });
});

describe('createLiteralTranslator', () => {
  beforeEach(() => {
    document.body.innerHTML = '<main><h2 aria-label="最近作答">最近作答</h2><p>85 題，尚未開始</p><script>最近作答</script><p>台積電</p></main>';
  });

  it('switches to English, restores Chinese, and skips scripts and unknown text', () => {
    const translator = createLiteralTranslator(dict);
    translator.apply(document.body, 'en');
    expect(document.querySelector('h2')?.textContent).toBe('Recent attempts');
    expect(document.querySelector('h2')?.getAttribute('aria-label')).toBe('Recent attempts');
    expect(document.querySelectorAll('p')[0].textContent).toBe('85 questions, not started');
    expect(document.querySelector('script')?.textContent).toBe('最近作答');
    expect(document.querySelectorAll('p')[1].textContent).toBe('台積電');
    translator.apply(document.body, 'zh');
    expect(document.querySelector('h2')?.textContent).toBe('最近作答');
    expect(document.querySelectorAll('p')[0].textContent).toBe('85 題，尚未開始');
    expect(document.querySelector('h2')?.getAttribute('aria-label')).toBe('最近作答');
  });

  it('treats text the page rewrites while in English as the new original', () => {
    const translator = createLiteralTranslator(dict);
    translator.apply(document.body, 'en');
    const p = document.querySelectorAll('p')[0];
    p.textContent = '已完成 2 輪｜上次 5/10';
    translator.apply(document.body, 'en');
    expect(p.textContent).toBe('2 rounds done | last 5/10');
    translator.apply(document.body, 'zh');
    expect(p.textContent).toBe('已完成 2 輪｜上次 5/10');
  });
});

describe('text built from several parts', () => {
  const built = { '發布 {date}': 'published {date}', '{n} 項主張': '{n} claims', '網路文章': 'web article', '未知 {n}': 'unknown {n}', '未知 {n}（{total} 項）': 'unknown {n} ({total} checks)' };
  it('translates the parts it knows and leaves names alone', () => {
    expect(translateLiteral('聯發科 · 發布 2026-12-03 · 網路文章 · 3 項主張', built)).toBe('聯發科 · published 2026-12-03 · web article · 3 claims');
  });
  it('prefers the most specific wording', () => {
    expect(translateLiteral('未知 25%（4 項）', built)).toBe('unknown 25% (4 checks)');
  });
});

describe('labels and lists', () => {
  const words = { '本週：{days}': 'This week: {days}', '{day}第 {n} 名': '{day} #{n}', '週一': 'Mon', '週二': 'Tue' };
  it('keeps the English half of a label written in both languages', () => {
    expect(translateLiteral('存入並發布 / Save & publish', {})).toBe('Save & publish');
    expect(translateLiteral('營收 / 毛利', {})).toBe('營收 / 毛利');
  });
  it('translates a list only when it knows every part', () => {
    expect(translateLiteral('本週：週一第 1 名、週二第 8 名', words)).toBe('This week: Mon #1, Tue #8');
    expect(translateLiteral('週一、沒有翻譯的字', words)).toBe('週一、沒有翻譯的字');
  });
});

// "券商API沒有提供英文名稱是嗎" (2026-12-25): official English short names come from maya-sawa, /market/dashboard/company-names.
describe('company names on the English site', () => {
  const dict = { 統一: 'Unify', 期貨: 'Futures', '{n} 檔': '{n} stocks' };
  const page = (html: string) => { document.body.innerHTML = html; return document.body; };
  it('uses the official name wherever a company stands alone, after its code or before a note, and gives the Chinese back', () => {
    const translator = createLiteralTranslator(dict);
    const body = page('<b>光寶科</b><b>2301 光寶科</b><b>光寶科 2301</b><b>光寶科 · 期貨</b><b>光寶科今天漲停</b><b>沒有名字的公司</b>');
    const read = () => [...body.children].map((node) => node.textContent);
    const chinese = read();
    translator.apply(body, 'en');
    expect(read()[0]).toBe('光寶科');
    translator.learn({ 光寶科: 'LTC' });
    translator.apply(body, 'en');
    expect(read()).toEqual(['LTC', '2301 LTC', 'LTC 2301', 'LTC · Futures', '光寶科今天漲停', '沒有名字的公司']); // a sentence is never half changed
    translator.apply(body, 'zh');
    expect(read()).toEqual(chinese);
  });
  it('names a stock’s futures after the company', () => {
    const translator = createLiteralTranslator(dict);
    translator.learn({ 台積電: 'TSMC' });
    const body = page('<b>小型台積電期貨01 · 期貨</b><b>台積電期貨02</b><b>小型某公司期貨01</b><b>台積電期貨的價差</b>');
    translator.apply(body, 'en');
    expect([...body.children].map((node) => node.textContent)).toEqual(['TSMC mini futures 01 · Futures', 'TSMC futures 02', '小型某公司期貨01', '台積電期貨的價差']);
  });
  it('keeps the site’s own wording when a company is called like an ordinary word', () => {
    const translator = createLiteralTranslator(dict);
    translator.learn({ 統一: 'UPEC' });
    const body = page('<b>統一</b>');
    translator.apply(body, 'en');
    expect(body.textContent).toBe('Unify');
  });
});
