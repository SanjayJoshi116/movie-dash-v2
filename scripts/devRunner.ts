// The dev runner's decisions (`dev-commands`), pure so tests/unit/devRunner.test.ts can check them
// without starting servers: who holds a port (from netstat/lsof/tasklist output), how to stop a server
// and its children, the busy-port message and the runner's exit code. scripts/dev.ts does the I/O.

export interface PortOwner {
  pid: number;
  /** Process name, when the lookup found one. */
  name?: string;
}

/**
 * The PID listening on `port`, from `netstat -ano` (Windows). A listening socket's foreign address is
 * `0.0.0.0:0`, `[::]:0` or `*:*`; the state column is matched loosely because Windows translates it.
 */
export function ownerFromNetstat(text: string, port: number): number | null {
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*TCP\s+(\S+)\s+(\S+)\s+\S+\s+(\d+)\s*$/i.exec(line);
    if (!m) continue;
    const local = m[1];
    const foreign = m[2];
    if (!local.endsWith(`:${port}`) || !/^(?:0\.0\.0\.0|\[::\]|\*):(?:0|\*)$/.test(foreign)) continue;
    const pid = Number(m[3]);
    if (pid > 0) return pid;
  }
  return null;
}

/** The first listener in `lsof -nP -iTCP:<port> -sTCP:LISTEN` output (macOS/Linux): `COMMAND PID …`. */
export function ownerFromLsof(text: string): PortOwner | null {
  for (const line of text.split(/\r?\n/).slice(1)) {
    const m = /^(\S+)\s+(\d+)\s/.exec(line);
    if (m && Number(m[2]) > 0) return { pid: Number(m[2]), name: m[1] };
  }
  return null;
}

/** The image name from `tasklist /FI "PID eq <pid>" /FO CSV /NH` (`"node.exe","1234",…`), else undefined. */
export function nameFromTasklist(text: string): string | undefined {
  const m = /^"([^"]+)","\d+"/m.exec(text);
  return m?.[1];
}

/**
 * How long a stopping server may take before it is force-killed: the API's own shutdown waits up to
 * 10 s for queued catalogue writes (`installShutdown` + `drain()`), so it gets a little more.
 */
export const GRACE_MS = 11_000;

export type StopPlan =
  /** Windows: wait up to `graceMs` for the tree (snapshotted from the process table) to exit, then `taskkill /F` what is left. */
  | { kind: 'tree'; pid: number; graceMs: number }
  /** Elsewhere: SIGTERM the server's process group (spawned detached; it outlives its leader), SIGKILL after `graceMs`. */
  | { kind: 'group-signal'; pgid: number; first: 'SIGTERM'; then: 'SIGKILL'; graceMs: number };

/**
 * How to stop a server and every process it started (an orphaned child was what held ports 3000/5000
 * after a stopped `npm run dev`). A user stop gives every server the grace to finish; on Windows, where
 * an outside process can't ask a console app to stop gently, a server that exited by itself gets the
 * other one force-killed at once (it already got Ctrl+C itself when the user pressed it).
 */
export function stopPlan(platform: NodeJS.Platform, pid: number, userStop: boolean): StopPlan {
  if (platform === 'win32') return { kind: 'tree', pid, graceMs: userStop ? GRACE_MS : 0 };
  return { kind: 'group-signal', pgid: pid, first: 'SIGTERM', then: 'SIGKILL', graceMs: GRACE_MS };
}

/** `pid,parentPid` lines (the runner's PowerShell process listing) → pairs; other lines are skipped. */
export function parseProcessTable(text: string): Array<[number, number]> {
  const rows: Array<[number, number]> = [];
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*(\d+),(\d+)\s*$/.exec(line);
    if (m) rows.push([Number(m[1]), Number(m[2])]);
  }
  return rows;
}

/**
 * `root` and every process descended from it. Windows keeps a child's parent PID after the parent
 * exits, so this also finds what an exited server left behind.
 */
export function descendantsOf(table: Array<[number, number]>, root: number): number[] {
  const found = [root];
  for (let i = 0; i < found.length; i++) {
    for (const [pid, parent] of table) if (parent === found[i] && pid !== parent && !found.includes(pid)) found.push(pid);
  }
  return found;
}

/** Why the runner is stopping: the user (Ctrl+C, SIGTERM, a closed terminal), a server exiting by itself, or the API never listening. */
export type StopReason =
  | { kind: 'signal' }
  | { kind: 'exit'; server: string; code: number | null }
  | { kind: 'no-start'; server: string; port: number; waitedMs: number };

/** The runner's exit code: 0 after a user stop or a clean exit, else the server's code (1 when it had none or never started). */
export function exitCodeFor(reason: StopReason): number {
  if (reason.kind === 'signal') return 0;
  if (reason.kind === 'no-start') return 1;
  return reason.code ?? 1;
}

/** What the runner prints when it stops for a server's sake; nothing after a user stop or a clean exit. */
export function stopMessage(reason: StopReason): string | null {
  if (reason.kind === 'no-start') return `[dev] ${reason.server} wasn't listening on port ${reason.port} after ${reason.waitedMs / 1000} s (see its error above); stopped both servers.`;
  if (reason.kind === 'exit' && exitCodeFor(reason) !== 0) return `[dev] ${reason.server} exited (code ${reason.code ?? 'none'}); stopped the other server too.`;
  return null;
}

/**
 * The reason that decides the exit code once both servers are gone: the user's stop wins over a server
 * exit seen first, because Windows hands Ctrl+C to every process on the console, so a server may exit
 * before the runner's own SIGINT arrives. Otherwise the first reason stays.
 */
export function nextReason(current: StopReason | null, incoming: StopReason): StopReason {
  if (!current || (incoming.kind === 'signal' && current.kind !== 'signal')) return incoming;
  return current;
}

/** The message for a port that is already taken, naming its owner when known. */
export function busyPortMessage(port: number, server: string, owner: PortOwner | null, platform: NodeJS.Platform): string {
  const who = owner ? ` by ${owner.name ?? 'a process'} (PID ${owner.pid})` : '';
  const stop = owner
    ? (platform === 'win32' ? ` Stop it with "taskkill /PID ${owner.pid} /T /F",` : ` Stop it with "kill ${owner.pid}",`)
    : ' Free it';
  return `Port ${port} (${server}) is already in use${who}.${stop} then run the dev command again. Neither server was started.`;
}

/** Prefixes each complete line of `chunk` with `[name] `; returns the lines and the unfinished rest. */
export function prefixLines(name: string, pending: string, chunk: string): { lines: string[]; rest: string } {
  const parts = (pending + chunk).split(/\r?\n/);
  const rest = parts.pop() ?? '';
  return { lines: parts.map((l) => `[${name}] ${l}`), rest };
}
