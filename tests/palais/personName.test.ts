import { afterEach, describe, expect, it } from 'vitest';
import { displayName, setPersonName } from '../../src/scripts/palais/personName';

const maya = { name: 'Maya', firstName: '真夜', lastName: '佐和', codeFirstName: 'Maya', codeLastName: 'Sawa' };

function fakeAppLang(initial: string) {
  let code = initial;
  const listeners: Array<() => void> = [];
  (window as any).AppLang = { get: () => code, onChange: (cb: () => void) => { listeners.push(cb); return () => {}; } };
  return (next: string) => { code = next; listeners.forEach((cb) => cb()); };
}
afterEach(() => { delete (window as any).AppLang; document.body.innerHTML = ''; });

describe('person display name', () => {
  it('puts the family name first for Chinese and Japanese names, and uses the romanised parts in English', () => {
    expect(displayName(maya, 'zh')).toBe('佐和真夜');
    expect(displayName(maya, 'en')).toBe('Maya Sawa');
    expect(displayName({ name: 'Wavo', firstName: 'Wavo', lastName: 'Yuropha' }, 'zh')).toBe('Wavo Yuropha');
  });

  it('puts "the …" and "from …" titles after the name and other titles before it', () => {
    expect(displayName({ firstName: 'Aela', codeFirstName: 'Aela', title: 'the Huntress' }, 'en')).toBe('Aela the Huntress');
    expect(displayName({ firstName: 'Mai', title: 'Sister' }, 'zh')).toBe('Sister Mai');
  });

  it('falls back when a name is missing', () => {
    expect(displayName({ name: 'Ann', firstName: '婷安', lastName: '張' }, 'en')).toBe('張婷安');
    expect(displayName({ name: 'Wavo', codeFirstName: '  ' }, 'en')).toBe('Wavo');
    expect(displayName({ name: 'Wavo' }, 'zh')).toBe('Wavo');
  });

  it('shows a title that already includes the name without duplicating it', () => {
    expect(displayName({ name: 'Valmet', firstName: 'Valmet', title: 'Valmet the Silent' }, 'en'))
      .toBe('Valmet the Silent');
    expect(displayName({ ...maya, title: 'Sawa Maya' }, 'en')).toBe('Sawa Maya');
    expect(displayName({ ...maya, title: 'Sawa Maya' }, 'zh')).toBe('佐和真夜 · Sawa Maya');
  });

  it('does not repeat the name next to a title that uses only the family name', () => {
    const li = { name: '李宇晴', firstName: '宇晴', lastName: '李', codeFirstName: 'Yuching', codeLastName: 'Li', title: 'Li the Quiet' };
    expect(displayName(li, 'en')).toBe('Li the Quiet');
    expect(displayName(li, 'zh')).toBe('李宇晴 · Li the Quiet');
  });

  it('rewrites text and image alt when the language is switched', () => {
    const switchTo = fakeAppLang('zh');
    const text = document.createElement('p');
    const img = document.createElement('img');
    document.body.append(text, img);
    setPersonName(text, maya);
    setPersonName(img, maya);
    expect([text.textContent, img.alt]).toEqual(['佐和真夜', '佐和真夜']);
    switchTo('en');
    expect([text.textContent, img.alt]).toEqual(['Maya Sawa', 'Maya Sawa']);
  });
});
