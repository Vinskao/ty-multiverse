import { describe, expect, it } from 'vitest';
import exceptions from './oneLanguage.json';
import { brokenKeys, missingChinese, missingEnglish, sourceFiles } from './textScan';

// The whole site is in Chinese and English. This reads every page, component and script from the disk, so anything new is
// checked on its first push and is not deployed until it has both languages (2026-12-25; it replaces a list of three pages).
// Text that is meant to be in one language goes into oneLanguage.json with the reason.
type Found = { file: string; text: string; needs: string };
const rules = exceptions.map((rule) => ({ ...rule, pattern: new RegExp(rule.text) }));
const all: Found[] = sourceFiles().flatMap((file) => [
  ...missingEnglish(file).map((text) => ({ file, text, needs: 'English' })),
  ...missingChinese(file).map((text) => ({ file, text, needs: 'Chinese' })),
  ...brokenKeys(file).map((text) => ({ file, text, needs: 'an entry with zh and en in i18n.json' })),
]);
const allowed = (found: Found) => rules.some((rule) => rule.file === found.file && rule.pattern.test(found.text));

describe('the scan itself', () => {
  const page = (body: string, front = '') => `---\n${front}\n---\n${body}\n`;

  it('finds new Chinese text wherever it is written', () => {
    const found = missingEnglish('new.astro', page(`<h2>全新的功能名稱</h2><button aria-label="全新的按鈕說明">x</button>{items.map((i) => <p>還沒翻譯的清單</p>)}
<script>box.textContent = \`剛完成了 \${n} 件新事情\`; box.innerHTML = '<b>放在標籤裡的字</b>';</script>`, "const label = '寫在開頭的新字';"));
    expect(found.sort()).toEqual(['全新的功能名稱', '全新的按鈕說明', '還沒翻譯的清單', '剛完成了 1 件新事情', '放在標籤裡的字', '寫在開頭的新字'].sort());
  });

  it('is not misled by class names beside the text, and reads the title of the browser tab (2026-12-25)', () => {
    expect(missingEnglish('new.astro', page('{a ? <a class="learn-course">x</a> : <span>還沒翻譯的說明</span>}'))).toEqual(['還沒翻譯的說明']);
    expect(missingEnglish('new.astro', page('<BaseLayout title="沒有翻譯的標題" description="給搜尋引擎看的">x</BaseLayout>'))).toEqual(['沒有翻譯的標題']);
  });

  it('accepts text that already has both languages, and text nobody sees', () => {
    const code = "t('新字', 'New'); const a = zh ? '新字' : 'New'; const b = { zh: '新字', en: 'New' }; const c = { name: '新字', nameEn: 'New' }; console.warn('只給開發者看'); if (x === '比對用') y();";
    expect(missingEnglish('new.ts', code)).toEqual([]);
    expect(missingEnglish('new.astro', page('<h2 data-i18n="nav.about">關於我們這群人</h2>{en ? "New" : "新字"}<span lang="zh-Hant">原文內容</span>'))).toEqual([]);
  });

  it('finds English sentences written in a script', () => {
    expect(missingChinese('new.ts', "box.textContent = 'Prices are temporarily unavailable.'; label(`Loaded ${n} new rows today`);")).toEqual(['Prices are temporarily unavailable.', 'Loaded 1 new rows today']);
    expect(missingChinese('new.ts', "t('價格暫時無法取得', 'Prices are temporarily unavailable.'); say('載入中', 'Loading the prices now'); throw new Error('Only for the developer'); function f() { if (lang === 'zh') return '今天的價格'; return 'The prices of today'; }")).toEqual([]);
  });

  it('finds English sentences that Chinese readers would see', () => {
    expect(missingChinese('new.astro', page('<p>This was never translated.</p><p data-i18n="nav.about">About this very site</p><code>npm run some thing</code>'))).toEqual(['This was never translated.']);
  });
});

describe('every text a visitor can read exists in Chinese and English', () => {
  it('nothing is missing', () => {
    const missing = all.filter((found) => !allowed(found)).map(({ file, text, needs }) => `${file}: needs ${needs}: ${text.slice(0, 120)}`);
    expect(missing, `Chinese text: add its English to src/storages/literalEn.json. English text: write it in Chinese and add the English there.\n${missing.join('\n')}`).toEqual([]);
  });

  it('every exception still applies and says why', () => {
    const unused = rules.filter((rule) => !rule.why || !all.some((found) => rule.file === found.file && rule.pattern.test(found.text)));
    expect(unused.map((rule) => `${rule.file} ${rule.text}`)).toEqual([]);
  });
});
