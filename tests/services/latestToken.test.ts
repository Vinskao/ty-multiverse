import { describe, expect, it } from 'vitest';
import { loadForLatestToken } from '../../src/scripts/qabot/latestToken';

describe('loadForLatestToken', () => {
  it('loads again when the sign-in changes while the picture is loading', async () => {
    let token: string | null = 'expired';
    const seen: (string | null)[] = [];
    const result = await loadForLatestToken(async () => {
      seen.push(token);
      const used = token;
      token = null; // the site signs the visitor out mid-request
      return `picture-for-${used}`;
    }, () => token);

    expect(result).toBe('picture-for-null');
    expect(seen).toEqual(['expired', null]);
  });
});
