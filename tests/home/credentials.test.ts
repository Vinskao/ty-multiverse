import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { CREDENTIALS } from '../../src/scripts/credentials';

// The homepage maintainer card linked only one Credly badge; the earlier Skills section had four
// (reported 2026-10-27: "查看技術認證只剩一個"). All four are listed again. Since 2026-12-24
// they are names without links: the verification pages show the owner's real name.
it('lists the four certifications the site showed before, by name and issuer', () => {
    expect(CREDENTIALS.map((c) => c.id)).toEqual(['redhat-jboss-ad248', 'fcc-javascript-algorithms', 'fcc-data-visualization', 'google-digital-transformation']);
    expect(new Set(CREDENTIALS.map((c) => c.name)).size).toBe(4);
    for (const credential of CREDENTIALS) {
        expect(credential.name.length).toBeGreaterThan(5);
        expect(credential.issuer.length).toBeGreaterThan(0);
    }
});

it('renders every credential in the maintainer card instead of a single link', () => {
    const card = readFileSync(resolve(process.cwd(), 'src/components/MaintainerExperience.astro'), 'utf8');
    expect(card).toContain('CREDENTIALS.map');
    expect(card).not.toContain('data-i18n="home.teamCredential"');
    expect(card).toContain('<span>{credential.name}</span>');
});
