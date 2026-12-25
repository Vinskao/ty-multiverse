import type { APIRoute } from 'astro';
import { problemPayload } from '../../scripts/notice/problem';
import { createProblemDesk, mailReady } from '../../services/server/problemMail';
import { servicesAnswer } from '../../services/server/serviceStatus';

// 「回報問題」 (docs/SERVICE_NOTICE.md): checks the fields and mails them. Nothing about the request itself is passed on or kept.
const MAX_BODY = 2048;
const desk = createProblemDesk();
const answer = (status: number, body: object | null = null) => new Response(body && JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export const POST: APIRoute = async ({ request }) => {
  const headers = request.headers;
  const from = (() => { try { return new URL(headers.get('origin') ?? '').host; } catch { return null; } })();
  if (!from || from !== (headers.get('x-forwarded-host') ?? headers.get('host'))) return answer(403);     // only our own pages
  const text = await request.text().catch(() => '');
  let body: unknown = null;
  try { body = text.length <= MAX_BODY ? JSON.parse(text) : null; } catch { body = null; }
  const problem = problemPayload(body);
  if (!problem) return answer(400);
  if (!mailReady()) return answer(503);
  try {
    const outcome = await desk(problem, await servicesAnswer());
    return outcome === 'full' ? answer(429) : answer(200, { outcome });
  } catch (error) {
    console.error('Problem report could not be mailed:', (error as { code?: string }).code ?? (error as Error).name);
    return answer(503);
  }
};
