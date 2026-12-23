import { describe, expect, it, vi } from 'vitest';
import { FILMED_RUNS, filmJobs, workOff } from '../../src/scripts/home/filmQueue';

const run = (id: string, day: string) => ({ id, day });

describe('the queue of 3D films', () => {
  it('makes the newest run first, and Chinese before English', () => {
    expect(filmJobs([run('old', '2030-01-01'), run('new', '2030-01-05')]).map(job => job.key)).toEqual(['new/zh', 'old/zh', 'new/en', 'old/en']);
  });

  it('never asks for more films than the site keeps, or old ones would be made again for ever', () => {
    const many = Array.from({ length: 40 }, (_, i) => run(`r${i}`, `2030-02-${String(i % 28 + 1).padStart(2, '0')}`));
    expect(filmJobs(many)).toHaveLength(FILMED_RUNS * 2);
    expect(FILMED_RUNS * 2).toBeLessThanOrEqual(30);   // KEEP in maya-sawa databases/run_film_db.py
  });

  it('works off several uploads in one visit, and takes one that arrives meanwhile next', async () => {
    const runs = [run('a', '2030-01-01'), run('b', '2030-01-02')], stored = new Set<string>();
    const make = vi.fn(async (job: { key: string }) => { stored.add(job.key); if (job.key === 'b/zh') runs.push(run('c', '2030-01-03')); });
    const result = await workOff({ runs: async () => runs, has: async job => stored.has(job.key), make, mayStart: () => true });
    expect(result).toEqual({ made: ['b/zh', 'c/zh', 'a/zh', 'c/en', 'b/en', 'a/en'], failed: [] });
  });

  it('goes on after a failure, tries it once per visit, and begins nothing without enough time', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let left = 3;
    const result = await workOff({ runs: async () => [run('a', '2030-01-01'), run('b', '2030-01-02')], has: async () => false,
      make: async job => { left--; if (job.key === 'b/zh') throw new Error('lost'); }, mayStart: () => left > 0 });
    expect(result).toEqual({ made: ['a/zh', 'b/en'], failed: ['b/zh'] });
  });
});
