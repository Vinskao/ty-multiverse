import type { APIRoute } from 'astro';
import { publicResponseSnapshot } from '../../../../services/server/homePublicReads';

export const GET: APIRoute = publicResponseSnapshot('/market/dashboard/trend-turn', 30000, 180000, 20000, 503);
