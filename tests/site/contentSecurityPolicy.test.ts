import { describe, expect, it } from 'vitest';
import { onRequest } from '../../src/middleware';

async function serve(contentType: string) {
  const request = new Request('https://tymultiverse.cc/');
  const context = { request, url: new URL(request.url) };
  return onRequest(context as Parameters<typeof onRequest>[0], async () =>
    new Response('content', { headers: { 'Content-Type': contentType } })
  );
}

describe('CSP report-only header', () => {
  it('reports policy violations for HTML without enforcing the policy', async () => {
    const response = await serve('text/html; charset=utf-8');
    expect(response.headers.get('Content-Security-Policy-Report-Only')).toBe(
      "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'"
    );
    expect(response.headers.has('Content-Security-Policy')).toBe(false);
    expect(await response.text()).toBe('content');
  });

  it('omits the document policy on JSON responses', async () => {
    const response = await serve('application/json');
    expect(response.headers.has('Content-Security-Policy-Report-Only')).toBe(false);
  });
});
