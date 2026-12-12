import type { APIRoute } from 'astro';
import { publicResponseSnapshot } from '../../../../services/server/homePublicReads';

export const GET: APIRoute = publicResponseSnapshot('/market/dashboard/events', 30000, 180000, 15000, 502);
