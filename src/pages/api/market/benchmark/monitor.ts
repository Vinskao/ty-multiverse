import { visitorOrSignedIn } from '../../../../services/server/homePublicReads';

// Visitors see the founder's three largest holdings, a signed-in reader all of them (maya-sawa docs/PUBLIC_API.md).
export const GET = visitorOrSignedIn('/market/benchmark/monitor');
