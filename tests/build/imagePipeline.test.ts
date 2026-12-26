import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// 2026-12-08: Jenkins runs one build at a time on 1 vCPU nodes, so a frontend build spent 34 of 42 minutes queueing.
// The image is built by GitHub Actions; Jenkins only waits for it and deploys the same commit.
const read = (path: string) => (existsSync(path) ? readFileSync(path, 'utf8') : '');
const workflow = read('.github/workflows/image.yml');
const jenkinsfile = read('Jenkinsfile');
const dockerfile = read('Dockerfile');
const IMAGE = 'ghcr.io/vinskao/ty-multiverse-frontend';

describe('frontend image is built by GitHub Actions', () => {
  it('builds on an arm64 runner with full history and pushes a per-commit tag', () => {
    expect(workflow).toMatch(/runs-on:\s*ubuntu-24\.04-arm/);
    expect(workflow).toMatch(/fetch-depth:\s*0/);
    expect(workflow).toContain('node scripts/generate-commit-counts.mjs');
    expect(workflow).toContain(IMAGE);
    expect(workflow).toContain('sha-');
  });

  it('passes every public build argument the Dockerfile declares', () => {
    const args = [...dockerfile.matchAll(/^ARG (PUBLIC_[A-Z_]+)/gm)].map((m) => m[1]);
    expect(args.length).toBeGreaterThan(5);
    for (const name of args) expect(workflow, name).toContain(`--build-arg ${name}=`);
  });

  it('waits when GitHub cannot hand out the shared sample, and says so instead of calling it different', () => {   // 503 for seven seconds, 2026-12-26
    const step = workflow.slice(workflow.indexOf('Shared sample data'), workflow.indexOf('  image:'));
    expect(step).toMatch(/curl -fsSL --retry 8 --retry-delay 10 --retry-all-errors/);
    expect(step).not.toMatch(/curl[^\n]*\\?\n?\s*\|\s*diff/);   // an empty download is not a difference
    expect(step.match(/::error::/g)).toHaveLength(2);
    expect(step.match(/exit 1/g)).toHaveLength(2);   // both still stop the build
  });

  it('Jenkins no longer builds the image and deploys the commit tag', () => {
    expect(jenkinsfile).not.toMatch(/docker build|docker push|dind/);
    expect(jenkinsfile).toContain('python scripts/deploy_wait.py');
    expect(jenkinsfile).toContain(`${IMAGE}:sha-`);
  });
});
