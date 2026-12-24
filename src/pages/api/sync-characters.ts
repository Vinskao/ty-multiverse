import type { APIRoute } from 'astro';
import { syncCharacters } from '../../services/server/characterSync';

const SHEET_URL = 'https://script.google.com/macros/s/AKfycbyU77t4OsBghW0r_Yx7wmJyMOexBxAsARVaxFGox4Gz38Ze2cJpCR5wm3j6uIktkfNP/exec';

export const POST: APIRoute = ({ request }) => {
  const authBase = process.env.TYMG_INTERNAL_URL || process.env.PUBLIC_TYMG_URL ||
    import.meta.env.PUBLIC_TYMG_URL || process.env.PUBLIC_API_BASE_URL || import.meta.env.PUBLIC_API_BASE_URL;
  return syncCharacters(request, { authUrl: authBase ? authBase.replace(/\/+$/, '') + '/auth/admin' : undefined, sheetUrl: SHEET_URL });
};
