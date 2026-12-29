import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import known from './waits.json';
import { browserFiles, waitsIn } from './waitScan';

// The site says "wait" in one way, and nothing that waits is forgotten (docs/LOADING.md). Everything is read from the disk, so a new
// page, component or script is checked on its first push and is not deployed until it answers: how does a visitor see that it waits?
const files = (readdirSync('src', { recursive: true }) as string[]).map(name => `src/${name.replace(/\\/g, '/')}`).filter(name => /\.(css|astro|tsx?)$/.test(name));
const read = (name: string) => readFileSync(name, 'utf8');
const list = known as Record<string, string>;

describe('the loading system is on every page', () => {
  const documents = files.filter(name => /\.astro$/.test(name) && /^<html/m.test(read(name)));

  it('every document has the style, and every layout the part that covers everything', () => {
    expect(documents.length).toBeGreaterThan(2);
    for (const name of documents) {
      expect(read(name), `${name} has its own <html>: link src/styles/loading.css`).toContain('loading.css?url');
      if (name.startsWith('src/layouts/')) expect(read(name), `${name}: put <LoadingSystem /> before the other scripts`).toMatch(/<LoadingSystem \/>[\s\S]*<ServiceNotice \/>/);
    }
  });
});

describe('there is one ring', () => {
  it('nothing else turns round', () => {
    const own = files.filter(name => name !== 'src/styles/loading.css' && /rotate\((-?360deg|-?1turn)\)/.test(read(name)));
    expect(own, 'A ring of its own. Use class "wait" or aria-busy (docs/LOADING.md).').toEqual([]);
  });
});

/** Words that say "please wait", with whether something around them turns. */
const WORDS = /(?:正在(?:載入|讀取|重新|更新|儲存|上傳|處理|連線)|(?:載入|讀取|儲存|上傳|處理|計算|產生|搜尋|下載|刪除|同步|轉換|壓縮|準備|寫入|合併|繪製|更新|切換)[^'"`<>，。：；]{0,8}中)[^'"`<>。]{0,12}(?:…|\.\.\.)|(?:Loading|Reading|Saving|Searching|Uploading|Working|Making|Deleting)[^'"`<>.]{0,30}(?:…|\.\.\.)/;
const TURNS = /\b(writeWait|writeStatus|waitLine|waitHtml|whileBusy|loadInto|showDrawing|showWaiting)\(|class(Name)?="(wait|[^"]*\bwait\b)|aria-busy|\bbusy\(|\bsay\((?:[^\n]*(true|'busy')\)|'loading')|during\(|\bwait:/;
/** Words in a table: the place that writes them sets aria-busy or the ring, a few lines away. */
const ELSEWHERE: [file: string, words: RegExp, why: string][] = [
  ['src/scripts/index.ts', /textContent === 'Loading\.\.\.'/, 'asks whether the words are still there'],
  ['src/scripts/home/runFlyoverPanel.ts', /uploading: t\(|loading: t\(|waiting: t\(/, 'note and status set aria-busy from the same state'],
  ['src/scripts/palais/accountSettings.ts', /busy: \[/, 'run() writes it with the ring'],
  ['src/scripts/palais/brokerAccount.ts', /loading: '/, 'busy() turns the panel'],
  ['src/scripts/palais/profilePanel.ts', /assigningAssistant: |loading: /, 'the button and the section turn'],
  ['src/scripts/tools/runVideoPage.ts', /reading: \{/, 'say() sets aria-busy'],
];
export function plainWaits(name: string, text = read(name)): string[] {
  const lines = text.split('\n');
  return lines.flatMap((line, at) => {
    if (/^\s*(\/\/|\*|\/\*)/.test(line) || /console\.|new Error\(|alert\(/.test(line) || !WORDS.test(line)) return [];
    return TURNS.test(lines.slice(Math.max(0, at - 1), at + 3).join('\n')) ? [] : [`${name}:${at + 1}: ${line.trim().slice(0, 110)}`];
  });
}

describe('words that say "please wait" come with the ring', () => {
  it('finds plain ones', () => {
    expect(plainWaits('new.astro', '<p id="x">載入新聞中…</p>')).toHaveLength(1);
    expect(plainWaits('new.ts', "box.textContent = 'Loading the news…';")).toHaveLength(1);
    expect(plainWaits('new.astro', '<p id="x"><span class="wait">載入新聞中…</span></p>')).toEqual([]);
    expect(plainWaits('new.ts', "writeWait(box, zh ? '載入新聞中…' : 'Loading the news…');")).toEqual([]);
  });

  it('there is none', () => {
    const plain = files.filter(name => !/\.css$|^src\/(storages|services\/server|scripts\/loading|scripts\/tools\/(catalog|promos))/.test(name)).flatMap(name => plainWaits(name))
      .filter(found => !ELSEWHERE.some(([file, words]) => found.startsWith(`${file}:`) && words.test(found)));
    expect(plain, 'Write it with writeWait(box, text), or as <span class="wait"> in a page.').toEqual([]);
  });
});

describe('every place that waits says so', () => {
  const found = browserFiles().flatMap(name => waitsIn(name));
  const key = (wait: { file: string; where: string }) => `${wait.file}#${wait.where}`;

  it('finds a new one, also inside a page, and is satisfied by the shared parts', () => {
    const one = (code: string) => waitsIn('src/new.ts', code)[0];
    expect(one('async function news() { box.textContent = await (await fetch("/api/news")).text(); }')).toMatchObject({ where: 'news', shown: false });
    expect(one('async function news() { writeWait(box, "…"); box.textContent = await (await fetch("/api/news")).text(); }')).toMatchObject({ shown: true });
    expect(one('button.addEventListener("click", async () => { await import("./chart"); });')).toMatchObject({ where: 'page', call: 'import', shown: false });
    expect(waitsIn('src/new.astro', '---\nawait fetch("https://server");\n---\n<p/>\n<script>fetch("/api/news");</script>')).toHaveLength(1);
  });

  it('every one shows the ring or is in waits.json with how it is shown, or why nobody waits for it', () => {
    const open = [...new Set(found.filter(wait => !wait.shown && !list[key(wait)]).map(wait => `${key(wait)} (${wait.call})`))];
    expect(open, 'Show the wait with src/scripts/loading/loading.ts. If it is shown somewhere else, or nobody waits for it, say so in tests/site/waits.json ("shown: …" or "quiet: …").').toEqual([]);
  });

  it('waits.json has no old entries, and each one says what it is', () => {
    const now = new Set(found.map(key));
    expect(Object.keys(list).filter(name => !now.has(name)), 'This place is gone: remove it.').toEqual([]);
    for (const [name, how] of Object.entries(list)) expect(how, name).toMatch(/^(shown|quiet): .{8,}/);
  });
});

/** Parts that React draws later. What the server sends must already say that something is coming. */
const COMPLETE: Record<string, string> = {
  ThemeToggle: 'the button is complete as it comes from the server',
  ResearchZone: 'the text and the figures come from the server',
};
describe('parts that are drawn later', () => {
  const islands = files.filter(name => name.endsWith('.astro')).flatMap(name => [...read(name).matchAll(/<([A-Z]\w+)\b[^>]*\bclient:(\w+)/g)].map(match => ({ name, part: match[1], when: match[2] })));

  it('say so until they are there', () => {
    expect(islands.length).toBeGreaterThan(2);
    for (const { name, part, when } of islands) {
      expect(when, `${name}: with client:only the server sends an empty place`).not.toBe('only');
      if (COMPLETE[part]) continue;
      const file = `src/components/${part}.tsx`;
      expect(existsSync(file), file).toBe(true);
      expect(read(file), `${part} is empty until its script runs: start with <span className="wait is-block">, or give the reason in COMPLETE.`).toMatch(/className="wait\b/);
    }
  });
});
