// 2026-12-26 02:19: GitHub closed one connection while Jenkins was waiting; the finished image never went live.
import { spawnSync } from 'node:child_process';
import { expect, it } from 'vitest';

/** What GitHub answers, one step after another -> how the wait ends, how often it asked, and whether it allows the deploy. */
const CASES: Array<[string, RegExp]> = [
  ['[RemoteDisconnected("closed"), URLError("no address"), HTTPError("u", 502, "bad", {}, None), ValueError("half"), run("in_progress", None), run("completed", "success")]', /^0 6 deploy$/],
  ['[run("completed", "failure")]', /^RuntimeError 1 no deploy$/],
  ['[HTTPError("u", 401, "Bad credentials", {}, None)]', /^HTTPError 1 no deploy$/],
  ['[URLError("no address")] * 100', /^TimeoutError \d+ no deploy$/],
  ['[("newer", [])]', /^0 1 no deploy$/],
];

// One Python start for all cases; no file is written and nothing is waited for.
it('asks again after a dropped connection, and deploys only after a success for this commit', () => {
  const code = `
import importlib.util, os, unittest.mock as mock
from http.client import RemoteDisconnected
from urllib.error import HTTPError, URLError
spec = importlib.util.spec_from_file_location("deploy_wait", "scripts/deploy_wait.py")
wait = importlib.util.module_from_spec(spec); spec.loader.exec_module(wait)
os.environ["GIT_COMMIT"] = "abc"
run = lambda status, result: ("abc", [{"head_sha": "abc", "status": status, "conclusion": result}])
for answers in [${CASES.map(([answers]) => answers).join(', ')}]:
    steps = iter(answers); asked = []; clock = iter(range(0, 100000, 100))
    def read():
        asked.append(1); step = next(steps)
        if isinstance(step, Exception): raise step
        return step
    with mock.patch("builtins.open", mock.mock_open()) as marker:
        try: result = wait.main(read, sleep=lambda _: None, now=lambda: next(clock))
        except Exception as error: result = type(error).__name__
    print("RESULT", result, len(asked), "deploy" if marker.called else "no deploy")`;
  const done = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['-B', '-c', code], { encoding: 'utf8' });
  const results = [...done.stdout.matchAll(/^RESULT (.*?)\r?$/gm)].map(match => match[1]);
  expect(results, done.stderr).toHaveLength(CASES.length);
  CASES.forEach(([answers, expected], at) => expect(results[at], answers).toMatch(expected));
}, 30_000);
