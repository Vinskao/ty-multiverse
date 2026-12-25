import type { APIRoute } from 'astro';
import { servicesAnswer } from '../../services/server/serviceStatus';

// { ok } and nothing else: the page uses it to say "being updated" or "this part does not work" (docs/SERVICE_NOTICE.md).
export const GET: APIRoute = async () => Response.json({ ok: await servicesAnswer() }, { headers: { 'Cache-Control': 'no-store' } });
