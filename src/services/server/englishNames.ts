import { translateLiteral } from '../../scripts/lang/literal';
import { publicJsonSnapshot } from './homePublicReads';

const list = publicJsonSnapshot<{ names: Record<string, string> }>('/market/dashboard/company-names', 6 * 3_600_000, 3 * 86_400_000, 6_000);

/** For the pages the server writes in English (/tools/…): "甲公司 1111" -> the company's registered English short name and the code.
 *  On the other pages the browser does it (scripts/lang/companyNames.ts). While the list cannot be read the Chinese name stays. */
export async function englishNames(): Promise<(text: string) => string> {
  const names = await list().then(answer => answer.names).catch(() => ({}));
  return text => translateLiteral(text, names, []);
}
