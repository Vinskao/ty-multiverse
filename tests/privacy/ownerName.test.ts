// Owner's rule of 2026-12-24: the real name of the site's owner appears nowhere on the site, "Wavo" stands in for it.
// Exception of 2026-12-25: /about doubles as a resume, so that page alone shows the real name and address.
// This repository is public, so the names are only here as hashes. Rule: skill people-data-privacy.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONTACT_EMAIL } from '../../src/scripts/contact';
import { CREDENTIALS } from '../../src/scripts/credentials';
import { socialLinks } from '../../src/scripts/socialLinks';

const sha = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 16);
const LATIN = new Map<string, number>([['b7825e8a22fd94dc', 6], ['3de6135d98f7853e', 9], ['971d13eb5397e91e', 6]]);
const HAN = new Map<string, number>([['4182aae274511618', 3], ['cd6c6b119598038c', 2]]);

/** Words that start at a word boundary, with one separator allowed between letters: "Ab Cd", "ab-cd" and "AbCd" are the same. */
function findNames(text: string): number[] {
  const found: number[] = [];
  const letter = (char: string | undefined) => !!char && /[a-z]/i.test(char);
  const firsts = new Set(['k', 'm', 't']);
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char >= '\u4e00' && char <= '\u9fff') {
      for (const [hash, length] of HAN) if (sha(text.slice(i, i + length)) === hash) found.push(i);
      continue;
    }
    if (!firsts.has(char.toLowerCase())) continue;
    const camel = /[A-Z]/.test(char) && /[a-z]/.test(text[i - 1] ?? '');
    if (letter(text[i - 1]) && !camel) continue;
    let word = '';
    for (let j = i; j < text.length && word.length < 9; j++) {
      if (letter(text[j])) word += text[j].toLowerCase();
      else if (!/[-_. ]/.test(text[j]) || !letter(text[j + 1])) break;
    }
    for (const [hash, length] of LATIN) if (word.length >= length && sha(word.slice(0, length)) === hash) found.push(i);
  }
  return found;
}

const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'src', 'public', 'docs', 'scripts', 'tests', 'README.md'], { encoding: 'utf8' })
  .split('\n').filter(Boolean);
const readable = files.filter((file) => /\.(astro|ts|tsx|js|mjs|json|html|css|md|mdx|txt|vtt|svg|xml|py|webmanifest)$/.test(file));

const RESUME_PAGE = 'src/pages/about.astro';

describe('the owner is called Wavo', () => {
  it('finds a name however it is written, and leaves ordinary words alone', () => {
    LATIN.set(sha('tomkin'), 6);
    HAN.set(sha('測試名'), 3);
    try {
      for (const text of ['Tom Kin', 'by tom-kin.', '/in/tom-kin/', 'TOM KIN', 'a/TomKin', 'tomkin@example.com', 'AnnTomKin', '我是測試名，'])
        expect(findNames(text), text).toHaveLength(1);
      for (const text of ['atom kin', 'Tom, Kin', 'tom', '測試的名', 'Wavo']) expect(findNames(text), text).toHaveLength(0);
    } finally {
      LATIN.delete(sha('tomkin'));
      HAN.delete(sha('測試名'));
    }
  });

  it('appears in no page, text, caption, document or test, except the resume page', () => {
    expect(readable.length).toBeGreaterThan(300);
    const named = readable.filter((file) => file !== RESUME_PAGE).flatMap((file) => {
      let text: string;
      try { text = readFileSync(file, 'utf8'); } catch { return []; }
      return findNames(text).map((at) => `${file}:${text.slice(0, at).split('\n').length}`);
    });
    expect(named).toEqual([]);
  }, 60_000);

  it('serves no document that carries a name inside, such as a résumé PDF', () => {
    expect(files.filter((file) => file.startsWith('public/') && /\.(pdf|docx?|pptx?)$/i.test(file))).toEqual([]);
  });

  it('links to no page that shows the name: personal profiles and certificate checks', () => {
    for (const { href } of socialLinks) expect(href).not.toMatch(/linkedin\.com\/in\//);
    for (const credential of CREDENTIALS) expect(credential).not.toHaveProperty('url');
  });

  it('gives one contact address, and it does not carry the name', () => {
    expect(CONTACT_EMAIL).toMatch(/^[a-z]+@tymultiverse\.cc$/);
    expect(findNames(CONTACT_EMAIL)).toEqual([]);
  });

  it('shows the real name and address in the founder part of the resume page, and Wavo nowhere there', () => {
    const about = readFileSync(RESUME_PAGE, 'utf8');
    const founder = about.slice(about.indexOf('id="team-founder-title"'), about.indexOf('aboutData.background[lang]'));
    const [heading, title] = founder.split('class="majestic-name"');
    for (const part of [heading, title]) expect(findNames(part).length).toBeGreaterThan(0);
    expect(founder).not.toContain('Wavo');
    expect(founder).toContain('{RESUME_EMAIL}');
    expect(about).toContain('mailto:${CONTACT_EMAIL}'); // general enquiries keep the shared address
    expect(findNames(about.slice(about.indexOf('<BaseLayout'), about.indexOf('</Fragment>')))).toEqual([]); // title and description
  });
});
