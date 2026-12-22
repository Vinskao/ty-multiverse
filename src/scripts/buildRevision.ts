/** A commit identifier for support; absent build metadata stays out of the public UI. */
/** What readers see: "1.6.0" is shown as 1.6, a fix release as 1.6.1. package.json is the source. */
export function releaseVersion(version: string): string {
    return version.replace(/^(\d+\.\d+)\.0$/, '$1');
}

export function buildRevision(value?: string): string | null {
    const revision = value?.trim();
    return revision && /^[a-f0-9]{7,40}$/i.test(revision) ? revision.slice(0, 8) : null;
}
