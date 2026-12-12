import type { APIRoute } from 'astro';
import { publicResponseSnapshot } from '../../../services/server/homePublicReads';

export const GET: APIRoute = publicResponseSnapshot('/market/dashboard', 0, 0, 15000, 502);
