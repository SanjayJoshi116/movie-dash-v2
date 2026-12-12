// `npm run dev` / `npm run dev:lan` (`dev-commands`): checks ports 3000 and 5000 first and, when one is
// taken, names the process holding it and starts nothing; then runs the web (Vite) and API (tsx watch)
// servers with prefixed output. Ctrl+C, SIGTERM, a closed terminal (SIGHUP), either server exiting or
// the API never listening stops both servers and every process they started, so no orphan keeps a port
// or a folder handle (CLAUDE.md, Windows hygiene). A user stop gives the servers GRACE_MS to finish
// (the API drains queued catalogue writes) before anything is force-killed.
// A hard kill of this runner itself can't be cleaned up after: stop it with Ctrl+C.
import { execFile, execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { connect, createServer } from 'node:net';
import { join } from 'node:path';
import { promisify } from 'node:util';
import {
  busyPortMessage, descendantsOf, exitCodeFor, GRACE_MS, nameFromTasklist, nextReason, ownerFromLsof, ownerFromNetstat,
  parseProcessTable, prefixLines, stopMessage, stopPlan, type PortOwner, type StopReason,
} from './devRunner';

const lan = process.argv.includes('--lan');
const root = process.cwd();
const isWindows = process.platform === 'win32';
const execFileAsync = promisify(execFile);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * How long the API may take to listen. `tsx watch` outlives a server that exits at start-up (it waits
 * for a file change), so a failed start shows as a port that never opens, not as an exit.
 */
const API_START_MS = 30_000;

interface ServerSpec { name: string; port: number; host: string | undefined; args: string[] }

const WEB: ServerSpec = {
  // Vite binds `localhost` (vite.config.ts); with --host, every interface.
  name: 'web', port: 3000, host: lan ? undefined : 'localhost', args: [join(root, 'node_modules/vite/bin/vite.js'), ...(lan ? ['--host'] : [])],
};
const API: ServerSpec = {
  name: 'api', port: 5000, host: '127.0.0.1', args: [join(root, 'node_modules/tsx/dist/cli.mjs'), 'watch', 'server/server.ts'],
};
const SERVERS = [WEB, API];

function portFree(port: number, host: string | undefined): Promise<boolean> {
  return new Promise((resolvePort) => {
    const probe = createServer();
    probe.once('error', () => resolvePort(false));
    probe.once('listening', () => probe.close(() => resolvePort(true)));
    probe.listen(port, host);
  });
}

function accepts(port: number, host: string): Promise<boolean> {
  return new Promise((resolveConnect) => {
    const socket = connect(port, host);
    socket.once('connect', () => { socket.destroy(); resolveConnect(true); });
    socket.once('error', () => resolveConnect(false));
  });
}

function portOwner(port: number): PortOwner | null {
  try {
    if (isWindows) {
      const pid = ownerFromNetstat(execFileSync('netstat', ['-ano'], { encoding: 'utf8' }), port);
      if (pid === null) return null;
      let name: string | undefined;
      try { name = nameFromTasklist(execFileSync('tasklist', ['/FI', `PID eq ${pid}`, '/FO', 'CSV', '/NH'], { encoding: 'utf8' })); } catch { /* name stays unknown */ }
      return { pid, name };
    }
    return ownerFromLsof(execFileSync('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN'], { encoding: 'utf8' }));
  } catch {
    return null; // lookup tool missing or no listener found: the port is still reported busy
  }
}

function pipe(name: string, stream: NodeJS.ReadableStream, out: NodeJS.WriteStream) {
  let pending = '';
  stream.setEncoding('utf8');
  stream.on('data', (chunk: string) => {
    const { lines, rest } = prefixLines(name, pending, chunk);
    pending = rest;
    for (const line of lines) out.write(`${line}\n`);
  });
  stream.on('end', () => { if (pending) out.write(`[${name}] ${pending}\n`); });
}

/** Signal 0 checks existence (also on Windows, and for a negative process-group id on POSIX). */
function alive(pid: number): boolean {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

async function windowsTree(pid: number): Promise<number[]> {
  try {
    const { stdout } = await execFileAsync('powershell.exe', [
      '-NoProfile', '-NonInteractive', '-Command',
      "Get-CimInstance Win32_Process | ForEach-Object { '{0},{1}' -f $_.ProcessId, $_.ParentProcessId }",
    ]);
    return descendantsOf(parseProcessTable(stdout), pid);
  } catch {
    return [pid]; // no listing: taskkill /T on the root still takes a live tree
  }
}

/** Stops a server and everything it started, gently first when `plan` gives it a grace. */
async function stopTree(child: ChildProcess, userStop: boolean): Promise<void> {
  if (child.pid === undefined) return;
  const plan = stopPlan(process.platform, child.pid, userStop);
  if (plan.kind === 'group-signal') {
    // The group can outlive its leader (an exited server's children), so it is signalled either way.
    try { process.kill(-plan.pgid, plan.first); } catch { return; }
    for (let waited = 0; waited < plan.graceMs && alive(-plan.pgid); waited += 250) await sleep(250);
    try { process.kill(-plan.pgid, plan.then); } catch { /* the group is gone */ }
    return;
  }
  // Snapshot the tree first: once the root exits, taskkill /T can no longer find its children.
  const tree = await windowsTree(plan.pid);
  for (let waited = 0; waited < plan.graceMs && tree.some(alive); waited += 250) await sleep(250);
  await Promise.all(tree.filter(alive).map((pid) => execFileAsync('taskkill', ['/PID', String(pid), '/T', '/F']).catch(() => undefined)));
}

async function main() {
  for (const s of SERVERS) {
    if (!(await portFree(s.port, s.host))) {
      console.error(busyPortMessage(s.port, s.name, portOwner(s.port), process.platform));
      process.exit(1);
    }
  }

  const children = SERVERS.map((s) => {
    const child = spawn(process.execPath, s.args, {
      cwd: root,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, FORCE_COLOR: process.env.FORCE_COLOR ?? '1' },
      detached: !isWindows, // own process group, signalled whole (stopPlan); on Windows it would open a console
    });
    pipe(s.name, child.stdout!, process.stdout);
    pipe(s.name, child.stderr!, process.stderr);
    return { spec: s, child };
  });

  let reason: StopReason | null = null;
  const finish = () => {
    const message = stopMessage(reason!);
    if (message) console.error(message);
    process.exit(exitCodeFor(reason!));
  };
  const stopAll = (why: StopReason) => {
    const first = !reason;
    reason = nextReason(reason, why);
    if (!first) return;
    const userStop = why.kind === 'signal';
    void Promise.all(children.map(({ child }) => stopTree(child, userStop))).then(finish);
    setTimeout(finish, GRACE_MS + 5_000).unref(); // last resort if stopping itself hangs
  };

  for (const { spec, child } of children) child.on('exit', (code) => stopAll({ kind: 'exit', server: spec.name, code }));
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, () => stopAll({ kind: 'signal' }));

  // A failed API start leaves `tsx watch` running, so wait for the port instead of an exit.
  for (let waited = 0; !reason; waited += 250) {
    if (await accepts(API.port, API.host!)) break;
    if (waited >= API_START_MS) { stopAll({ kind: 'no-start', server: API.name, port: API.port, waitedMs: API_START_MS }); break; }
    await sleep(250);
  }
}

void main();
