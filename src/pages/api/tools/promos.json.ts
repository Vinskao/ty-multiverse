import type { APIRoute } from 'astro';
import { promoList } from '../../../scripts/tools/promos';

// Read by maya-sawa, which posts one of these a day (docs/STANDALONE_TOOLS.md). Public text only.
export const GET: APIRoute = () => Response.json(promoList(), { headers: { 'Cache-Control': 'public, max-age=300' } });
