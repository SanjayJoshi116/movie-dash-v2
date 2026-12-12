import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  IGNORED_CONSOLE, judgeBrowserErrors, readTally, recordTally, staleEntries, type BrowserError, type ConsoleException,
} from '../consoleGuard';
import { flakySummary } from '../flakyReporter';

const consoleError = (text: string): BrowserError => ({ kind: 'console.error', text });
const pageError = (text: string): BrowserError => ({ kind: 'page error', text });
const entry = (pattern: RegExp, files: string[]): ConsoleException => ({ pattern, files, reason: 'test', ref: 'B0' });

// spec: dev-quality-gates | A warning nobody asserted on
test('an undeclared console error or page error is unexpected', () => {
  const warning = consoleError('Warning: [antd: Drawer] `width` is deprecated. Please use `size` instead.');
  const crash = pageError('TypeError: x is undefined\n    at Foo');
  assert.deepEqual(judgeBrowserErrors([warning, crash], [], [], 'a.spec.ts'), { unexpected: [warning, crash], hits: [] });
});

// spec: dev-quality-gates | A mocked server error
test('"Failed to load resource" console lines are ignored', () => {
  const line = consoleError('Failed to load resource: the server responded with a status of 500 (Internal Server Error)');
  assert.ok(IGNORED_CONSOLE.test(line.text));
  assert.deepEqual(judgeBrowserErrors([line, consoleError('Failed to load resource: net::ERR_BLOCKED_BY_CLIENT')], [], [], 'a.spec.ts').unexpected, []);
  // Only as a console line from the browser: a page error with that text still counts.
  assert.equal(judgeBrowserErrors([pageError('Failed to load resource')], [], [], 'a.spec.ts').unexpected.length, 1);
});

// spec: dev-quality-gates | An error the test provokes
test('errors matching a declared pattern are expected; others still fail', () => {
  const declared = consoleError('Page crashed: Error: stats render crash');
  const other = consoleError('Warning: Each child in a list should have a unique "key" prop.');
  assert.deepEqual(judgeBrowserErrors([declared], [/stats render crash/], [], 'a.spec.ts').unexpected, []);
  assert.deepEqual(judgeBrowserErrors([declared, other], [/stats render crash/], [], 'a.spec.ts').unexpected, [other]);
});

test('an allowlist entry accepts its message and records a hit by index', () => {
  const entries = [entry(/never/, ['a.spec.ts']), entry(/third-party noise/, ['a.spec.ts'])];
  assert.deepEqual(judgeBrowserErrors([consoleError('some third-party noise')], [], entries, 'a.spec.ts'), { unexpected: [], hits: [1] });
  // An entry for other files doesn't apply here.
  assert.equal(judgeBrowserErrors([consoleError('some third-party noise')], [], entries, 'b.spec.ts').unexpected.length, 1);
});

// spec: dev-quality-gates | A stale accepted message
test('an entry with no hit is stale only when one of its files ran', () => {
  const entries = [entry(/x/, ['a.spec.ts']), entry(/y/, ['b.spec.ts']), entry(/z/, ['a.spec.ts', 'c.spec.ts'])];
  const tally = [{ file: 'a.spec.ts', hits: [2] }, { file: 'a.spec.ts', hits: [] }];
  // Entry 0 ran without a hit; entry 1's file didn't run (a narrowed run); entry 2 was hit.
  assert.deepEqual(staleEntries(tally, entries), [entries[0]]);
  assert.deepEqual(staleEntries([], entries), []);
});

test('tally lines written by a worker are read back; a missing folder reads as none', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'console-tally-'));
  try {
    recordTally(dir, { file: 'a.spec.ts', hits: [0] });
    recordTally(dir, { file: 'b.spec.ts', hits: [] });
    fs.writeFileSync(path.join(dir, 'movies.csv'), 'not a tally');
    assert.deepEqual(readTally(dir), [{ file: 'a.spec.ts', hits: [0] }, { file: 'b.spec.ts', hits: [] }]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  assert.deepEqual(readTally(path.join(dir, 'gone')), []);
});

// spec: dev-quality-gates | A test passes on retry
test('the flaky summary lists each flaky test by file and title', () => {
  const summary = flakySummary([{ project: 'webkit-mobile', file: 'tests/smoke.mobile.spec.ts', title: 'Phone smoke › opens a movie', attempts: 2 }]);
  assert.match(summary, /1 test failed and then passed on retry/);
  assert.match(summary, /`tests\/smoke\.mobile\.spec\.ts` › Phone smoke › opens a movie \(webkit-mobile, passed on attempt 2\)/);
});

// spec: dev-quality-gates | No flaky tests
test('the flaky summary says so when no test was flaky', () => {
  assert.match(flakySummary([]), /No flaky tests/);
});
