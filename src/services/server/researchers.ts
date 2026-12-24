import type { ResearcherRecord } from '../../scripts/about/researcherExperience';
import { publicJsonSnapshot } from './homePublicReads';

/** A new lesson appears within ten minutes; when the server is away the last answer is kept for a day. */
export const readResearchers = publicJsonSnapshot<{ researchers: ResearcherRecord[] }>('/market/researchers', 600_000, 86_400_000, 2_000);
