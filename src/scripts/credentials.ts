// Technical certifications shown in the homepage maintainer card. No links: every verification page shows the holder's
// real name, which this site never does (tests/privacy/ownerName.test.ts).
export type Credential = { id: string; name: string; issuer: string };

export const CREDENTIALS: readonly Credential[] = [
    { id: 'redhat-jboss-ad248', name: 'Red Hat JBoss Application Administration I (AD248) v7.4', issuer: 'Credly' },
    { id: 'fcc-javascript-algorithms', name: 'JavaScript Algorithms and Data Structures', issuer: 'freeCodeCamp' },
    { id: 'fcc-data-visualization', name: 'Data Visualization', issuer: 'freeCodeCamp' },
    { id: 'google-digital-transformation', name: 'Digital Transformation with Google Cloud', issuer: 'Google Skills' },
];
