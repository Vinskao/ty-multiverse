import { publicJsonSnapshot, publicResponseSnapshot } from './homePublicReads';
import type { Breadth } from '../../scripts/tools/inflation';

const PATH = '/market/dashboard/inflation-breadth';
/** New once a month, so an answer may be used for an hour and a half-day-old one is better than none. */
export const publicInflation = publicJsonSnapshot<Breadth>(PATH, 3_600_000, 43_200_000, 8_000);
export const inflationResponse = publicResponseSnapshot(PATH, 60_000, 3_600_000, 15_000, 503);
