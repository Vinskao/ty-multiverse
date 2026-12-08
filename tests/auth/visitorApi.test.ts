// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { VisitorAPI } from '../../src/services/api/auth';

const fetchMock = vi.mocked(fetch);
const visitor = new VisitorAPI('https://example.test');

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response('{}'));
});

describe('VisitorAPI', () => {
  it('increments the count with a POST to the increment endpoint', async () => {
    await visitor.incrementVisitorCount();
    expect(fetchMock).toHaveBeenCalledWith(
      'https://example.test/maya-sawa/voyeur/increment/',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('sends the queue value as multipart form data', async () => {
    await visitor.pushVisitorData(2);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://example.test/maya-sawa/voyeur/push/');
    expect(options?.method).toBe('POST');
    expect((options?.body as FormData).get('value')).toBe('2');
    expect(new Headers(options?.headers).has('Content-Type')).toBe(false);
  });
});
