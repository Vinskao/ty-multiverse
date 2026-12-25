import { visitorOrSignedIn } from '../../../../services/server/homePublicReads';

// News of the founder's three largest holdings; a signed-in reader gets all of it (maya-sawa docs/PUBLIC_API.md).
export const GET = visitorOrSignedIn('/market/dashboard/events', { freshMs: 30_000, maxAgeMs: 180_000 });
