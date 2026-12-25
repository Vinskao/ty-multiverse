import type { APIRoute } from 'astro';
import { publicResponseSnapshot } from '../../../../services/server/homePublicReads';

const read = publicResponseSnapshot('/market/dashboard/company-names', 6 * 3_600_000, 3 * 86_400_000, 20_000);

/** Official English short names of Taiwan companies, for the English site; they change a few times a year. */
export const GET: APIRoute = async () => {
  const answer = await read();
  if (answer.ok) answer.headers.set('Cache-Control', 'public, max-age=86400');
  return answer;
};
