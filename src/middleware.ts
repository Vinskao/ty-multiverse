import type { MiddlewareHandler } from 'astro';
import { legacyRedirect } from './scripts/site/legacyRedirect';

// Full policy, still report-only: ads, Astro inline scripts and embeds need a collected violation list before enforcing it.
const REPORT_ONLY_POLICY = "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'";

// Enforced on HTML (2026-12-11). These directives touch no script, style, ad or embedded player:
// only who may frame our pages, <object>/<embed>, and <base href>.
const ENFORCED_POLICY = "frame-ancestors 'self'; object-src 'none'; base-uri 'self'";

// Every response, JSON included. browsing-topics is left alone: the ad provider may rely on it.
const COMMON_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), serial=()',
};

const HTML_HEADERS: Record<string, string> = {
  'Content-Security-Policy': ENFORCED_POLICY,
  'Content-Security-Policy-Report-Only': REPORT_ONLY_POLICY,
  'X-Frame-Options': 'SAMEORIGIN',                         // older browsers that ignore frame-ancestors
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups', // popups we open (sign-in, share) keep working
};

export const onRequest: MiddlewareHandler = async (context, next) => {
  const headers = context.request.headers;
  const target = legacyRedirect(context.url, headers.get('x-forwarded-host') ?? headers.get('host'));
  if (target) return new Response(null, { status: 301, headers: { Location: target } });
  const response = await next();
  const contentType = response.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase();

  const responseHeaders = new Headers(response.headers);
  const add = (values: Record<string, string>) => {
    for (const [name, value] of Object.entries(values)) {
      if (!responseHeaders.has(name)) responseHeaders.set(name, value);   // a route's own choice wins
    }
  };
  add(COMMON_HEADERS);
  if (contentType === 'text/html') add(HTML_HEADERS);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
};
