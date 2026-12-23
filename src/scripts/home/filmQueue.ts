/** Which 3D share videos the cloud job still has to make (scripts/film-runs.mjs, docs/RUN_SHARING.md). */

/** maya-sawa keeps the newest 30 films. Both languages of 12 runs always fit, so a film is never pushed out and made again. */
export const FILMED_RUNS = 12;

export interface FilmJob<T> { run: T; zh: boolean; key: string }

/** Every film in the order it should be made: the newest run first, and Chinese for all of them before English. */
export function filmJobs<T extends { id: string; day: string }>(runs: T[]): FilmJob<T>[] {
  const newest = [...runs].sort((a, b) => b.day.localeCompare(a.day)).slice(0, FILMED_RUNS);
  return [true, false].flatMap(zh => newest.map(run => ({ run, zh, key: `${run.id}/${zh ? 'zh' : 'en'}` })));
}

/**
 * Makes one film after another. The list is asked for again before each one, so a run uploaded meanwhile is next in line.
 * A film that fails is left for the next visit; no new film is begun once `mayStart` says there is not enough time.
 */
export async function workOff<T extends { id: string; day: string }>(steps: {
  runs: () => Promise<T[]>; has: (job: FilmJob<T>) => Promise<boolean>; make: (job: FilmJob<T>) => Promise<void>; mayStart: () => boolean;
}): Promise<{ made: string[]; failed: string[] }> {
  const made: string[] = [], failed: string[] = [];
  while (steps.mayStart()) {
    let next: FilmJob<T> | undefined;
    for (const job of filmJobs(await steps.runs())) {
      if (!made.includes(job.key) && !failed.includes(job.key) && !await steps.has(job)) { next = job; break; }
    }
    if (!next) break;
    try { await steps.make(next); made.push(next.key); } catch (error) { failed.push(next.key); console.error(`${next.run.day} ${next.key} failed: ${(error as Error).message}`); }
  }
  return { made, failed };
}
