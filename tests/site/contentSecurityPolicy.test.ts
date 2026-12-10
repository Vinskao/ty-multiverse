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
    expect(response.headers.get('Content-Security-Policy')).not.toContain('default-src');   // script policy not enforced yet
    expect(await response.text()).toBe('content');
  });

  it('omits the document policy on JSON responses', async () => {
    const response = await serve('application/json');
    expect(response.headers.has('Content-Security-Policy-Report-Only')).toBe(false);
  });
});

// 2026-12-11: headers a friend's Vercel site enforces and ours lacked. Only directives that cannot break a script, style,
// ad or embedded Spotify player are enforced; the full script policy stays report-only until violations are collected.
describe('enforced security headers', () => {
  it('stops other sites framing ours, plugins and base-tag hijacks on HTML', async () => {
    const response = await serve('text/html; charset=utf-8');
    expect(response.headers.get('Content-Security-Policy')).toBe("frame-ancestors 'self'; object-src 'none'; base-uri 'self'");
    expect(response.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(response.headers.get('Cross-Origin-Opener-Policy')).toBe('same-origin-allow-popups');
  });

  it('sends nosniff, a referrer policy and a permissions policy on every response, JSON included', async () => {
    for (const type of ['text/html; charset=utf-8', 'application/json']) {
      const response = await serve(type);
      expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(response.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
      const permissions = response.headers.get('Permissions-Policy') ?? '';
      for (const feature of ['camera=()', 'microphone=()', 'geolocation=()', 'payment=()', 'usb=()', 'bluetooth=()', 'serial=()']) {
        expect(permissions).toContain(feature);
      }
      expect(permissions).not.toContain('browsing-topics');   // ads may use it; not ours to switch off
    }
  });

  it('does not frame-restrict or rewrite JSON beyond the common headers', async () => {
    const response = await serve('application/json');
    expect(response.headers.has('Content-Security-Policy')).toBe(false);
    expect(response.headers.has('X-Frame-Options')).toBe(false);
  });

  it('keeps an existing header a route already set', async () => {
    const request = new Request('https://tymultiverse.cc/');
    const response = await onRequest({ request, url: new URL(request.url) } as Parameters<typeof onRequest>[0], async () =>
      new Response('x', { headers: { 'Content-Type': 'text/html', 'Referrer-Policy': 'no-referrer' } }));
    expect(response.headers.get('Referrer-Policy')).toBe('no-referrer');
  });
});
