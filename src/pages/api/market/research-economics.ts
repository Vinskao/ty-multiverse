import type { APIRoute } from 'astro';
import type { FounderReturn } from '../../../scripts/market/founderView';

const MAYA_SAWA_URL = process.env.MAYA_SAWA_INTERNAL_URL || import.meta.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa';
const answer = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** The founder's return, for signed-in readers only: dates and percentages over all accounts, never an amount. */
export const GET: APIRoute = async ({ request }) => {
  const authorization = request.headers.get('authorization') ?? '';
  if (!/^bearer \S/i.test(authorization)) return answer({ detail: 'Sign in to see the return' }, 401);
  try {
    const response = await fetch(`${MAYA_SAWA_URL}/market/portfolio/returns`, {
      headers: { Authorization: authorization, Accept: 'application/json' }, signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) return answer({ detail: 'Portfolio return unavailable' }, response.status);
    const { history = [], basis } = await response.json() as FounderReturn;
    return answer({ history: history.map(({ date, returnPercent }) => ({ date, returnPercent })), basis });
  } catch (error) {
    console.error('Error fetching the portfolio return:', error);
    return answer({ detail: 'Portfolio return unavailable' }, 502);
  }
};
