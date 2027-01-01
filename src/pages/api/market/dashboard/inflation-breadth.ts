import type { APIRoute } from 'astro';
import { inflationResponse } from '../../../../services/server/inflation';

// How widely U.S. prices are rising. The same for everybody.
export const GET: APIRoute = () => inflationResponse();
