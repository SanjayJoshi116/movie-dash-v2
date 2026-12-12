// ci-supply-chain: CI runs pinned action code with weekly update proposals, every job is time-limited,
// a superseded pull-request run is cancelled (never a main run), and local and CI share one Node version.
// Line-based reading: these files are small and hand-written, so no YAML parser is needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file: string) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const workflow = read('.github/workflows/ci.yml');
const dependabot = read('.github/dependabot.yml');

/** Each job under `jobs:` with its own lines (a job is a two-space-indented key). */
function jobs(source: string): Array<{ name: string; body: string }> {
  const lines = source.slice(source.indexOf('\njobs:\n') + 7).split('\n');
  const out: Array<{ name: string; body: string[] }> = [];
  for (const line of lines) {
    const key = /^ {2}([\w-]+):\s*$/.exec(line);
    if (key) out.push({ name: key[1], body: [] });
    else if (/^\S/.test(line)) break;
    else out.at(-1)?.body.push(line);
  }
  return out.map((j) => ({ name: j.name, body: j.body.join('\n') }));
}

// spec: dev-quality-gates | Action referenced by a tag
test('every action is pinned to a full commit SHA with its release tag in a comment', () => {
  const uses = [...workflow.matchAll(/^\s*(?:-\s+)?uses:\s*(.+)$/gm)].map((m) => m[1].trim());
  assert.ok(uses.length >= 5, `expected the workflow's actions, found ${uses.length}`);
  const unpinned = uses.filter((u) => !/^[\w.-]+\/[\w.-]+(?:\/[\w./-]+)?@[0-9a-f]{40} # v\d+\.\d+\.\d+$/.test(u));
  assert.deepEqual(unpinned, [], 'pin each action as owner/repo@<40-hex sha> # vX.Y.Z');
});

// spec: dev-quality-gates | Weekly updates are configured
test('Dependabot proposes npm and GitHub Actions updates weekly, minor and patch grouped', () => {
  for (const ecosystem of ['npm', 'github-actions']) {
    const start = dependabot.indexOf(`- package-ecosystem: ${ecosystem}`);
    assert.ok(start >= 0, `dependabot.yml has no ${ecosystem} entry`);
    const next = dependabot.indexOf('- package-ecosystem:', start + 1);
    const entry = dependabot.slice(start, next < 0 ? undefined : next);
    assert.match(entry, /interval: weekly/, `${ecosystem}: weekly schedule`);
    assert.match(entry, /\n {4}groups:\n/, `${ecosystem}: grouped updates`);
  }
  const npm = dependabot.slice(dependabot.indexOf('- package-ecosystem: npm'), dependabot.indexOf('- package-ecosystem: github-actions'));
  assert.match(npm, /update-types:\n\s+- minor\n\s+- patch/, 'npm groups minor and patch updates');
});

// spec: dev-quality-gates | Job without a time limit
test('every CI job has a time limit', () => {
  const all = jobs(workflow);
  assert.ok(all.length >= 2, `expected the workflow's jobs, found ${all.map((j) => j.name).join(', ')}`);
  const unbounded = all.filter((j) => !/^ {4}timeout-minutes:\s*\d+\s*$/m.test(j.body)).map((j) => j.name);
  assert.deepEqual(unbounded, [], 'jobs without timeout-minutes');
});

// spec: dev-quality-gates | Superseded pull-request run
test('a newer push cancels a pull request run, never a main run', () => {
  assert.match(workflow, /^concurrency:\n {2}group: ci-\$\{\{ github\.ref \}\}\n {2}cancel-in-progress: \$\{\{ github\.ref != 'refs\/heads\/main' \}\}$/m);
});

// spec: dev-quality-gates | CI Node version
test('every setup-node step reads .nvmrc, none names a version', () => {
  const setups = workflow.match(/uses: actions\/setup-node@/g) ?? [];
  assert.ok(setups.length >= 2, 'both jobs set up Node');
  assert.equal((workflow.match(/node-version-file: \.nvmrc/g) ?? []).length, setups.length, 'each setup-node step has node-version-file: .nvmrc');
  assert.doesNotMatch(workflow, /node-version:/, 'no node-version written in the workflow');
});

// spec: dev-quality-gates | Too old Node at install
test('package.json requires at least the .nvmrc version and npm enforces it', () => {
  const pinned = read('.nvmrc').trim();
  assert.match(pinned, /^\d+\.\d+\.\d+$/, '.nvmrc holds one exact version');
  const engines = JSON.parse(read('package.json')).engines?.node;
  assert.equal(engines, `>=${pinned}`, 'engines.node is ">=" the .nvmrc version');
  assert.match(read('.npmrc'), /^engine-strict=true$/m, '.npmrc sets engine-strict=true');
});
