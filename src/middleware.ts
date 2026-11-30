import type { MiddlewareHandler } from 'astro';
import { legacyRedirect } from './scripts/site/legacyRedirect';

const REPORT_ONLY_POLICY = "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'";

export const onRequest: MiddlewareHandler = async (context, next) => {
  const headers = context.request.headers;
  const target = legacyRedirect(context.url, headers.get('x-forwarded-host') ?? headers.get('host'));
  if (target) return new Response(null, { status: 301, headers: { Location: target } });
  const response = await next();
  const contentType = response.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase();
  if (contentType !== 'text/html') return response;

  const responseHeaders = new Headers(response.headers);
  responseHeaders.set('Content-Security-Policy-Report-Only', REPORT_ONLY_POLICY);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
};
