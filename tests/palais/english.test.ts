import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import dict from '../../src/storages/literalEn.json';
import { translateLiteral } from '../../src/scripts/lang/literal';

const CJK = /[\u4e00-\u9fff]/;
// Written into the exported spreadsheet, or a character's own attribute; both stay as they are.
const KEPT = /^(力表數據|統計信息|戰力範圍|角色數量|摘要報告|力表匯出報告|匯出時間|總角色數|戰力統計|最高戰力|最低戰力|平均戰力|軍隊分布|力表_.*|未知|無)$/;

for (const name of ['dance', 'fight', 'levels', 'wall', 'media', 'fileTools', 'applications']) {
  it(`${name} has English for what it shows`, () => {
    const code = readFileSync(`src/scripts/palais/${name}.ts`, 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[^]*?\*\//g, '');
    const texts = [...code.replace(/`[^`]*`/g, '``').matchAll(/'([^'\n]*[\u4e00-\u9fff][^'\n]*)'/g), ...code.matchAll(/`([^`]*[\u4e00-\u9fff][^`]*)`/g)]
      .map((match) => match[1].replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, '1')).filter((text) => !/[?;{}]/.test(text) || text.startsWith('確定'));
    expect([...new Set(texts)].filter((text) => !KEPT.test(text) && CJK.test(translateLiteral(text, dict)))).toEqual([]);
  });
}

it('the Palais front page has English for its title and introduction', () => {
  const hero = /<Hero title="([^"]+)" tagline="([^"]+)"/.exec(readFileSync('src/pages/palais.astro', 'utf8'))!;
  expect(hero.slice(1).map((text) => translateLiteral(text, dict)).filter((text) => CJK.test(text))).toEqual([]);
  expect(translateLiteral('屬性：無', dict)).toBe('Attributes: none');
});
