import type { APIRoute } from 'astro';
import { syncCharacters } from '../../services/server/characterSync';

// The address lets whoever holds it write to the sheet: it comes from Jenkins (CHARACTER_SHEET_URL), never from this repository.
export const POST: APIRoute = ({ request }) => {
  const authBase = process.env.TYMG_INTERNAL_URL || process.env.PUBLIC_TYMG_URL ||
    import.meta.env.PUBLIC_TYMG_URL || process.env.PUBLIC_API_BASE_URL || import.meta.env.PUBLIC_API_BASE_URL;
  return syncCharacters(request, { authUrl: authBase ? authBase.replace(/\/+$/, '') + '/auth/admin' : undefined, sheetUrl: process.env.CHARACTER_SHEET_URL });
};
