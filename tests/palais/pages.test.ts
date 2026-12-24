import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const pages = ['levels', 'fight', 'group', 'party', 'dance', 'live', 'character-fit'].map((name) => `src/pages/palais/${name}.astro`);

describe('Palais pages', () => {
  it('load no library that nothing on them uses', () => {
    for (const file of ['src/pages/palais.astro', ...pages]) expect(read(file), file).not.toMatch(/jquery|\/d3\//i);
  });
  it('Group asks for every power at once and shows small pictures on the cards', () => {
    const group = read('src/pages/palais/group.astro');
    expect(group).toMatch(/getDamageForAll\(/);
    expect(group).not.toMatch(/damageService\.getCharacterDamage\(/);
    expect(group).toMatch(/\/thumbs\/\$\{encodeURIComponent\(character\.name/);
  });
  it('the file converter styles only itself and starts on every visit', () => {
    const tools = read('src/components/Clutches.astro');
    expect(tools).not.toMatch(/^\s*(body|h3)\s*\{/m);
    expect(tools).toMatch(/mountOnPage\('\[data-file-tools\]'/);
  });
  it('the copy button of character-fit works after an in-site visit', () => {
    expect(read('src/pages/palais/character-fit.astro')).toMatch(/mountOnPage\(/);
  });
  it('the assistant does not download every portrait while somebody works in Palais', () => {
    expect(read('src/components/QABot.astro')).toMatch(/warmAvatars\(\) \{\n\s*if \(location\.pathname\.startsWith\('\/palais'\)\) return;/);
  });
  it('panels follow the language the visitor chose, not the one the server rendered', () => {
    for (const file of ['src/components/BrokerAccountPanel.astro', 'src/components/SsoSyncPanel.astro', 'src/scripts/palais/accountSettings.ts', 'src/scripts/palais/profilePanel.ts']) {
      expect(read(file), file).not.toMatch(/documentElement\.lang/);
      expect(read(file), file).toMatch(/nameLang/);
    }
  });
  it('visitor numbers do not wait for the visibility answer', () => {
    const panel = read('src/components/AiVisibilityPanel.astro');
    expect(panel).toMatch(/Promise\.all\(\[\s*loadNorthStar\(/);
    expect(panel).not.toMatch(/每週一 04:30/);
  });
});
