import type { APIRoute } from 'astro';
import { publicResponseSnapshot } from '../../../services/server/homePublicReads';

export const GET: APIRoute = publicResponseSnapshot('/market/daily-maya', 60000, 600000, 10000, 502);
