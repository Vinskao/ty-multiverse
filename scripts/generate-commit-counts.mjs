import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function summarizeCommitDays(timestamps, through) {
  const counts = {};
  let from = null;
  for (const timestamp of timestamps) {
    const day = new Date(timestamp * 1000).toISOString().slice(0, 10);
    if (day > through) continue;
    counts[day] = (counts[day] ?? 0) + 1;
    if (from === null || day < from) from = day;
  }
  return { from, through, counts };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  if (git('rev-parse', '--is-shallow-repository') === 'true') {
    throw new Error('A full Git checkout is required to count commits.');
  }
  const timestamps = git('log', '--format=%ct', 'HEAD').split(/\s+/).map(Number);
  const today = new Date().toISOString().slice(0, 10);
  const snapshot = summarizeCommitDays(timestamps, today);
  writeFileSync(new URL('../public/operations-commit-counts.json', import.meta.url), JSON.stringify(snapshot));
}
