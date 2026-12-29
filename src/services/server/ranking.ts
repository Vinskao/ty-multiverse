import { publicJsonSnapshot } from './homePublicReads';
import type { Ranking } from '../../scripts/tools/ranking';

/** The ranking every visitor gets: made once a day, so a few minutes old is as good as new. */
export const publicRanking = publicJsonSnapshot<Ranking>('/market/dashboard/ranking', 300_000, 3_600_000, 8_000);
