// The browser-error guard's rules (`e2e-silent-failures`), kept free of Playwright imports so the
// run's globalTeardown and the unit tests can load them. The fixture itself is in tests/helpers.ts.
import fs from 'node:fs';
import path from 'node:path';

/** One accepted console/page error: known noise the app can't fix, with a reason and a B-ID or limitation. */
export interface ConsoleException {
  pattern: RegExp;
  /** Spec file basenames (e.g. `stats.spec.ts`) the entry applies to. */
  files: string[];
  reason: string;
  ref: string;
}

/**
 * Known third-party noise. Same rule as A11Y_ALLOWLIST: keep it short (past ~5 entries, stop and
 * review with the user), and an entry that matched nothing in a run where one of its files ran
 * fails that run (globalTeardown), so a fixed message can't leave a stale entry behind.
 */
export const CONSOLE_ALLOWLIST: ConsoleException[] = [];

/**
 * Chromium and WebKit log this for every response with an error status and every aborted request,
 * which every mocked 4xx/5xx and every write-guard abort produces on purpose. A real failed
 * download still shows as a page error, an error view or a failed assertion.
 */
export const IGNORED_CONSOLE = /^Failed to load resource\b/;

export interface BrowserError {
  kind: 'console.error' | 'page error';
  text: string;
}

export interface ErrorVerdict {
  /** Errors neither ignored, declared by the test nor accepted by the allowlist. */
  unexpected: BrowserError[];
  /** Indexes into `entries` that matched at least one error. */
  hits: number[];
}

/**
 * Sorts a test's collected errors: `Failed to load resource` lines are dropped, then an error the
 * test declared (`allowed`) is expected, then one an allowlist entry for this file accepts counts
 * as that entry's hit (`file` is the spec basename; hits are indexes into `entries`); whatever is
 * left is unexpected.
 */
export function judgeBrowserErrors(errors: readonly BrowserError[], allowed: readonly RegExp[], entries: readonly ConsoleException[], file: string): ErrorVerdict {
  const unexpected: BrowserError[] = [];
  const hits = new Set<number>();
  for (const error of errors) {
    if (error.kind === 'console.error' && IGNORED_CONSOLE.test(error.text)) continue;
    if (allowed.some((p) => p.test(error.text))) continue;
    const entry = entries.findIndex((e) => e.files.includes(file) && e.pattern.test(error.text));
    if (entry >= 0) { hits.add(entry); continue; }
    unexpected.push(error);
  }
  return { unexpected, hits: [...hits].sort((a, b) => a - b) };
}

/** One tally line: a spec file that ran (with allowlist entries) and the entries it hit, by index. */
export interface TallyLine { file: string; hits: number[] }

const TALLY_PREFIX = 'console-tally-';

/** Appends a tally line to this worker's own file in the run's temp folder (workers are separate processes). */
export function recordTally(dir: string, line: TallyLine) {
  fs.mkdirSync(dir, { recursive: true });
  fs.appendFileSync(path.join(dir, `${TALLY_PREFIX}${process.pid}.jsonl`), `${JSON.stringify(line)}\n`);
}

/** Every tally line the run's workers wrote (none when the folder or files are missing). */
export function readTally(dir: string): TallyLine[] {
  let names: string[];
  try { names = fs.readdirSync(dir); } catch { return []; }
  return names.filter((n) => n.startsWith(TALLY_PREFIX)).flatMap((n) =>
    fs.readFileSync(path.join(dir, n), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as TallyLine));
}

/**
 * Allowlist entries that matched nothing although one of their files ran. An entry whose files
 * didn't run (a narrowed run) is never reported.
 */
export function staleEntries(tally: readonly TallyLine[], entries: readonly ConsoleException[]): ConsoleException[] {
  const ran = new Set(tally.map((l) => l.file));
  const hit = new Set(tally.flatMap((l) => l.hits));
  return entries.filter((e, i) => !hit.has(i) && e.files.some((f) => ran.has(f)));
}
