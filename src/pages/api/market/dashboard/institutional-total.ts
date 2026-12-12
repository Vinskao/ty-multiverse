import type { APIRoute } from 'astro';
import { publicResponseSnapshot } from '../../../../services/server/homePublicReads';

export const GET: APIRoute = publicResponseSnapshot('/market/dashboard/institutional-total?days=30', 60000, 600000, 20000, 503);
