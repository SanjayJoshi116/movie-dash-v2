// CHANGELOG.md and package.json agree on the release (release-routine-checks): `[Unreleased]` comes
// first, the newest released version is package.json's, and versions strictly decrease down the file.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file: string) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

/** Every `## [x]` heading's bracketed text, in file order ('Unreleased' or 'x.y.z'). */
function sections(changelog: string): string[] {
  return [...changelog.matchAll(/^## \[([^\]]+)\]/gm)].map((m) => m[1]!);
}

function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return (pa[i] ?? 0) - (pb[i] ?? 0);
  return 0;
}

/** Problems with the section order: `[Unreleased]` first, then strictly decreasing semver. */
function orderProblems(names: readonly string[]): string[] {
  const problems: string[] = [];
  if (names[0] !== 'Unreleased') problems.push(`first section is [${names[0] ?? 'none'}], expected [Unreleased]`);
  const versions = names.filter((n) => n !== 'Unreleased');
  for (const v of versions) if (!/^\d+\.\d+\.\d+$/.test(v)) problems.push(`[${v}] is not a version`);
  for (let i = 1; i < versions.length; i++) {
    if (compareVersions(versions[i - 1]!, versions[i]!) <= 0) problems.push(`[${versions[i]}] is below [${versions[i - 1]}] but not older`);
  }
  return problems;
}

describe('CHANGELOG', () => {
  const names = sections(read('CHANGELOG.md'));
  const { version } = JSON.parse(read('package.json')) as { version: string };

  // spec: dev-quality-gates | Version bumped in one place
  it("the newest released version is package.json's version", () => {
    const newest = names.find((n) => n !== 'Unreleased');
    assert.equal(newest, version, `CHANGELOG's newest release is ${newest}, package.json says ${version}`);
  });

  // spec: dev-quality-gates | Entries out of order
  it('starts with [Unreleased] and lists versions newest first', () => {
    assert.deepEqual(orderProblems(names), []);
  });

  it('order check catches what it should', () => {
    assert.deepEqual(orderProblems(['Unreleased', '0.2.0', '0.10.0']), ['[0.10.0] is below [0.2.0] but not older']);
    assert.deepEqual(orderProblems(['0.2.0', 'Unreleased']), ['first section is [0.2.0], expected [Unreleased]']);
    assert.deepEqual(orderProblems(['Unreleased', '1.0.0', '1.0.0']), ['[1.0.0] is below [1.0.0] but not older']);
    assert.deepEqual(orderProblems(['Unreleased', '0.26.0', '0.9.1']), []);
  });
});
