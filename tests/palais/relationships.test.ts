import { describe, expect, it, vi } from 'vitest';
import {
  fetchRelationships,
  labelFor,
  parseRelationships,
  toneOf,
  barsOf,
  strongestRelationships,
  type Relationship,
} from '../../src/scripts/palais/relationships';

const rel = (over: Partial<Relationship> = {}): Relationship => ({
  name: 'Chiaki', codeName: 'Chiaki Yoshikuni', kind: 'friend', label: '好友', labelEn: 'Close friend',
  lust: 0, love: 0, friendship: 50, hatred: 0, source: 'manual', ...over,
});

describe('toneOf', () => {
  const v = (lust: number, love: number, friendship: number) => rel({ lust, love, friendship });
  it('is neutral when every value is under the threshold', () => {
    expect(toneOf(v(0, 0, 0))).toBe('neutral');
    expect(toneOf(v(14, 14, 14))).toBe('neutral');
  });
  it('picks the strongest value once it reaches 15', () => {
    expect(toneOf(v(0, 0, 15))).toBe('friendship');
    expect(toneOf(v(40, 10, 20))).toBe('lust');
    expect(toneOf(v(10, 90, 20))).toBe('love');
  });
  it('breaks ties as love, then lust, then friendship', () => {
    expect(toneOf(v(50, 50, 50))).toBe('love');
    expect(toneOf(v(50, 20, 50))).toBe('lust');
  });
});

describe('barsOf', () => {
  it('returns the four values in a fixed order', () => {
    expect(barsOf(rel({ lust: 1, love: 2, friendship: 3 }))).toEqual([
      { key: 'friendship', value: 3 }, { key: 'love', value: 2 }, { key: 'lust', value: 1 }, { key: 'hatred', value: 0 },
    ]);
  });
  it('keeps all four zero values visible', () => {
    expect(barsOf(rel({ lust: 0, love: 0, friendship: 0 }))).toEqual([
      { key: 'friendship', value: 0 }, { key: 'love', value: 0 }, { key: 'lust', value: 0 }, { key: 'hatred', value: 0 },
    ]);
  });
});

describe('labelFor', () => {
  it('uses English when asked and available', () => {
    expect(labelFor(rel(), 'en')).toBe('Close friend');
  });
  it('falls back to the Chinese label when there is no English one', () => {
    expect(labelFor(rel({ labelEn: null }), 'en')).toBe('好友');
  });
  it('uses Chinese in zh mode', () => {
    expect(labelFor(rel(), 'zh')).toBe('好友');
  });
});

describe('strongestRelationships', () => {
  const list = [
    rel({ name: 'A', source: 'manual' }),
    rel({ name: 'B', source: 'manual-reverse' }),
    rel({ name: 'C', source: 'derived', kind: 'same-dept' }),
    rel({ name: 'D', source: 'none', kind: 'none' }),
  ];
  it('ranks by all four values, limits the output and keeps tie ordering', () => {
    list[3] = { ...list[3], hatred: 80, friendship: 0 };
    expect(strongestRelationships(list, 3).map(r => r.name)).toEqual(['D', 'A', 'B']);
    expect(strongestRelationships(list, 10).map(r => r.name)).toEqual(['D', 'A', 'B', 'C']);
  });
});

describe('parseRelationships', () => {
  it('reads the backend envelope', () => {
    expect(parseRelationships({ success: true, data: [rel()] })).toHaveLength(1);
  });
  it('rejects rows without a name and clamps each value to 0..100', () => {
    const parsed = parseRelationships({ data: [rel({ lust: -5, love: 900, friendship: 40.6 }), { label: 'x' }, null] });
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({ lust: 0, love: 100, friendship: 41 });
  });
  it('treats missing or non-numeric values as 0', () => {
    const parsed = parseRelationships({ data: [{ name: 'A', label: 'x', lust: 'a', love: null }] });
    expect(parsed[0]).toMatchObject({ lust: 0, love: 0, friendship: 0, hatred: 0 });
  });
  it('returns an empty list for garbage', () => {
    expect(parseRelationships(null)).toEqual([]);
    expect(parseRelationships({ data: 'nope' })).toEqual([]);
  });
});

describe('fetchRelationships', () => {
  it('requests the encoded name and parses the result', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [rel()] }), { status: 200 }));
    const out = await fetchRelationships('A B/ć', '/tymb', fetcher);
    expect(fetcher.mock.calls[0][0]).toBe('/tymb/people/relationships/A%20B%2F%C4%87');
    expect(out).toHaveLength(1);
  });
  it('throws on a non-OK response so the UI can show an error', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('{}', { status: 500 }));
    await expect(fetchRelationships('A', '/tymb', fetcher)).rejects.toThrow();
  });
  it('treats 404 as an empty list (person not in the relationship table yet)', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('{}', { status: 404 }));
    expect(await fetchRelationships('A', '/tymb', fetcher)).toEqual([]);
  });
});
