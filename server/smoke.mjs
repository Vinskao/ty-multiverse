// Runs while the image is built, with the production packages only: a server that cannot start never becomes an image.
// 2026-12-24: removing unused packages took "zod" with it; every test passed, because the tests have the development packages too.
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { join } from 'node:path';

const files = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(join(dir, entry.name)) : /\.m?js$/.test(entry.name) ? [join(dir, entry.name)] : []);
const wanted = new Set(files('dist/server').flatMap(file => [...readFileSync(file, 'utf8').matchAll(/^\s*(?:import|export)\b[^'"\n]*?(?:from\s*)?["']([^"'.\/][^"']*)["']/gm)].map(found => found[1])));
const missing = [...wanted].filter(name => {
  if (name.startsWith('node:') || builtinModules.includes(name)) return false;
  try { import.meta.resolve(name); return false; } catch { return true; }
});
if (missing.length) { console.error('Not among the production packages:', missing.join(', ')); process.exit(1); }

const port = '4398';
const server = spawn(process.execPath, ['--import', './server/cache-headers.mjs', './dist/server/entry.mjs'], { env: { ...process.env, HOST: '127.0.0.1', PORT: port }, stdio: ['ignore', 'ignore', 'inherit'] });
let status = 0;
for (let turn = 0; turn < 60 && status !== 200 && server.exitCode === null; turn++) {
  await new Promise(done => setTimeout(done, 1000));
  status = await fetch(`http://127.0.0.1:${port}/privacy`, { signal: AbortSignal.timeout(20000) }).then(answer => answer.status, () => 0);
}
server.kill();
console.log(status === 200 ? 'The server starts and answers.' : `The server did not start (${status}).`);
process.exit(status === 200 ? 0 : 1);
