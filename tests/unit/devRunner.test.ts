// dev-commands: the dev runner's decisions (scripts/devRunner.ts) and `npm run verify`'s steps. The
// runner's own I/O (ports, spawning, Ctrl+C) is checked by hand on Windows, see the change's tasks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  busyPortMessage, descendantsOf, exitCodeFor, GRACE_MS, nameFromTasklist, nextReason, ownerFromLsof, ownerFromNetstat, parseProcessTable,
  prefixLines, stopMessage, stopPlan,
} from '../../scripts/devRunner';

const NETSTAT = `
Active Connections

  Proto  Local Address          Foreign Address        State           PID
  TCP    0.0.0.0:135            0.0.0.0:0              LISTENING       1600
  TCP    127.0.0.1:5000         0.0.0.0:0              LISTENING       7311
  TCP    127.0.0.1:53000        127.0.0.1:3000         ESTABLISHED     9999
  TCP    [::1]:3000             [::]:0                 LISTENING       4242
  TCP    [::1]:3000             [::1]:53001            ESTABLISHED     4242
  UDP    0.0.0.0:3000           *:*                                    8888
`;

// spec: dev-quality-gates | Port 3000 taken
test('the owner of a listening port is read from netstat (IPv4 and IPv6, any state wording)', () => {
  assert.equal(ownerFromNetstat(NETSTAT, 3000), 4242);
  assert.equal(ownerFromNetstat(NETSTAT, 5000), 7311);
  assert.equal(ownerFromNetstat(NETSTAT, 53000), null, 'an outgoing connection is not a listener');
  assert.equal(ownerFromNetstat(NETSTAT.replace(/LISTENING/g, 'ABHÖREN'), 3000), 4242, 'translated state column');
  assert.equal(ownerFromNetstat('garbage\r\nmore garbage', 3000), null);
  assert.equal(ownerFromNetstat(NETSTAT, 30), null, 'port 30 is not port 3000');
});

test('the owner is read from lsof and the name from tasklist', () => {
  const lsof = 'COMMAND   PID USER   FD   TYPE DEVICE SIZE/OFF NODE NAME\nnode    12345 me    23u  IPv6 0xabc      0t0  TCP [::1]:3000 (LISTEN)\n';
  assert.deepEqual(ownerFromLsof(lsof), { pid: 12345, name: 'node' });
  assert.equal(ownerFromLsof('COMMAND PID USER\n'), null, 'nothing listening');
  assert.equal(nameFromTasklist('"node.exe","4242","Console","1","51,200 K"\r\n'), 'node.exe');
  assert.equal(nameFromTasklist('INFO: No tasks are running which match the specified criteria.'), undefined);
});

// spec: dev-quality-gates | Port 3000 taken
test('the busy-port message names the port, the owner and how to stop it, and says nothing started', () => {
  const win = busyPortMessage(3000, 'web', { pid: 4242, name: 'node.exe' }, 'win32');
  assert.match(win, /^Port 3000 \(web\) is already in use by node\.exe \(PID 4242\)\./);
  assert.match(win, /taskkill \/PID 4242 \/T \/F/);
  assert.match(win, /Neither server was started\.$/);
  assert.match(busyPortMessage(5000, 'api', { pid: 12 }, 'linux'), /in use by a process \(PID 12\)\. Stop it with "kill 12"/);
  assert.match(busyPortMessage(3000, 'web', null, 'darwin'), /^Port 3000 \(web\) is already in use\. Free it then run/);
});

// spec: dev-quality-gates | Ctrl+C
test('stopping a server stops its whole process tree, giving a user stop time to finish writes', () => {
  assert.ok(GRACE_MS > 10_000, "longer than the API's own 10 s drain");
  assert.deepEqual(stopPlan('win32', 4242, true), { kind: 'tree', pid: 4242, graceMs: GRACE_MS });
  assert.deepEqual(stopPlan('win32', 4242, false), { kind: 'tree', pid: 4242, graceMs: 0 }, 'the other server of a crash goes at once');
  assert.deepEqual(stopPlan('linux', 4242, true), { kind: 'group-signal', pgid: 4242, first: 'SIGTERM', then: 'SIGKILL', graceMs: GRACE_MS });
  assert.deepEqual(stopPlan('darwin', 7, false).kind, 'group-signal');
  assert.equal(exitCodeFor({ kind: 'signal' }), 0, 'a user stop exits cleanly');
  assert.equal(stopMessage({ kind: 'signal' }), null);
  // Windows gives Ctrl+C to the servers too: one may exit (0xC000013A) before the runner's SIGINT arrives.
  const ctrlCExit = { kind: 'exit', server: 'web', code: 0xc000013a } as const;
  assert.deepEqual(nextReason(nextReason(null, ctrlCExit), { kind: 'signal' }), { kind: 'signal' }, 'the user stop wins');
  assert.equal(exitCodeFor(nextReason(nextReason(null, ctrlCExit), { kind: 'signal' })), 0);
});

// spec: dev-quality-gates | One server fails to start
test('a server that exits on its own, or an API that never listens, fails the runner', () => {
  const noStart = { kind: 'no-start', server: 'api', port: 5000, waitedMs: 30_000 } as const;
  assert.equal(exitCodeFor(noStart), 1);
  assert.match(stopMessage(noStart)!, /api wasn't listening on port 5000 after 30 s .*stopped both servers/);
  assert.match(stopMessage({ kind: 'exit', server: 'api', code: 2 })!, /api exited \(code 2\)/);
  assert.equal(stopMessage({ kind: 'exit', server: 'web', code: 0 }), null);
  assert.equal(exitCodeFor({ kind: 'exit', server: 'api', code: 1 }), 1);
  assert.equal(exitCodeFor({ kind: 'exit', server: 'api', code: 7 }), 7);
  assert.equal(exitCodeFor({ kind: 'exit', server: 'api', code: null }), 1, 'killed without a code');
  assert.equal(exitCodeFor({ kind: 'exit', server: 'web', code: 0 }), 0);
  const crash = { kind: 'exit', server: 'api', code: 1 } as const;
  assert.deepEqual(nextReason(crash, { kind: 'exit', server: 'web', code: null }), crash, 'the first exit stays the reason');
});

test('an exited server\'s leftovers are found by parent PID (Windows keeps it after the parent exits)', () => {
  const table = parseProcessTable('ProcessId,ParentProcessId\r\n4,0\r\n100,1\r\n200,100\r\n300,200\r\n301,200\r\n400,999\r\n0,0\r\nnoise\r\n');
  assert.deepEqual(descendantsOf(table, 100), [100, 200, 300, 301]);
  assert.deepEqual(descendantsOf(table, 555), [555], 'nothing left: just the root');
  assert.deepEqual(descendantsOf([[0, 0], [5, 0]], 0), [0, 5], 'a self-parented row is no loop');
});

test('server output is prefixed line by line, keeping an unfinished line for the next chunk', () => {
  const a = prefixLines('api', '', 'listening on 5000\r\nCatalo');
  assert.deepEqual(a, { lines: ['[api] listening on 5000'], rest: 'Catalo' });
  assert.deepEqual(prefixLines('api', a.rest, 'gue file: x\n'), { lines: ['[api] Catalogue file: x'], rest: '' });
});

// spec: dev-quality-gates | Lint error before a push
test('npm run verify runs the static checks in order, stopping at the first failure, and no test suite', () => {
  const scripts: Record<string, string> = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).scripts;
  assert.deepEqual(scripts.verify.split(' && '), [
    'npm run lint', 'npm run type-check', 'npm run type-check:server', 'npm run check:spec-tests', 'npm run check:review-tracker',
  ]);
  assert.doesNotMatch(scripts.verify, /test:|playwright|--test/);
});
