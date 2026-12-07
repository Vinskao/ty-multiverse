import { afterEach, describe, expect, it } from 'vitest';
import { displayName, setPersonName } from '../../src/scripts/palais/personName';

const maya = { name: 'Maya', nameOriginal: '佐和 真夜', codeName: 'Maya Sawa' };

function fakeAppLang(initial: string) {
  let code = initial;
  const listeners: Array<() => void> = [];
  (window as any).AppLang = { get: () => code, onChange: (cb: () => void) => { listeners.push(cb); return () => {}; } };
  return (next: string) => { code = next; listeners.forEach((cb) => cb()); };
}
afterEach(() => { delete (window as any).AppLang; document.body.innerHTML = ''; });

describe('person display name', () => {
  it('uses the original name in Chinese and the code name in English', () => {
    expect(displayName(maya, 'zh')).toBe('佐和 真夜');
    expect(displayName(maya, 'en')).toBe('Maya Sawa');
  });

  it('falls back when a name is missing', () => {
    expect(displayName({ name: 'Wavo', nameOriginal: 'Wavo Yuropha' }, 'en')).toBe('Wavo Yuropha');
    expect(displayName({ name: 'Wavo', codeName: '  ' }, 'en')).toBe('Wavo');
    expect(displayName({ name: 'Wavo' }, 'zh')).toBe('Wavo');
  });

  it('rewrites text and image alt when the language is switched', () => {
    const switchTo = fakeAppLang('zh');
    const text = document.createElement('p');
    const img = document.createElement('img');
    document.body.append(text, img);
    setPersonName(text, maya);
    setPersonName(img, maya);
    expect([text.textContent, img.alt]).toEqual(['佐和 真夜', '佐和 真夜']);
    switchTo('en');
    expect([text.textContent, img.alt]).toEqual(['Maya Sawa', 'Maya Sawa']);
  });
});
