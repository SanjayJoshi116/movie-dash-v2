// Review-tracker check (openspec dev-quality-gates, `review-tracker-check`): compares the repository's
// source files with the modules BUG_BACKLOG.md §6 names. Pure functions, no I/O; the CLI is
// scripts/check-review-tracker.ts and the unit tests are tests/unit/reviewTracker.test.ts.
//
// A §6 row is `| <n> | <module cell> | <batch> | CR | SR | Fix |`. The module cell's backticked
// paths before its first " (" are the row's own modules (checked for "gone"); every backticked path
// anywhere in the cell counts as named (a row may say "replaced by `scripts/x.ts`"). A path inside
// `~~…~~` is retired; a `*` matches within one path segment (`tests/unit/*.test.ts`).

/** Source code that needs a review row: app, server, scripts and test code (not data, not builds). */
const SOURCE_DIRS = ['src/', 'server/', 'scripts/', 'tests/'];
const SOURCE_EXT = /\.(tsx?|mjs|js)$/;

export function isSourceFile(file: string): boolean {
  return (
    SOURCE_DIRS.some((d) => file.startsWith(d)) &&
    SOURCE_EXT.test(file) &&
    !file.endsWith('.d.ts') &&
    !file.includes('.tmp.') &&
    !file.startsWith('server/dist/')
  );
}

export interface TrackerRow {
  /** The row number in the table. */
  num: number;
  /** Paths named anywhere in the module cell (not retired). */
  named: string[];
  /** The row's own modules: paths before the cell's first " (" (not retired). */
  own: string[];
  /** Struck-through (retired) paths. */
  retired: string[];
}

/** A backticked token that looks like a file path: it has a `/` or a file extension. */
const looksLikePath = (token: string) => !token.endsWith('/') && (token.includes('/') || /\.[a-z]{1,5}$/i.test(token));

/** The rows of §6's module tables (every table line under "## 6." whose first cell is a number). */
export function parseTrackerRows(backlog: string): TrackerRow[] {
  const start = backlog.search(/^## 6\./m);
  if (start < 0) return [];
  const rows: TrackerRow[] = [];
  for (const line of backlog.slice(start).split('\n')) {
    const m = /^\| (\d+) \| (.+?) \| [A-Za-z0-9]+ \|/.exec(line);
    if (!m) continue;
    const cell = m[2];
    const ownPart = cell.split(' (')[0];
    const row: TrackerRow = { num: Number(m[1]), named: [], own: [], retired: [] };
    for (const t of cell.matchAll(/(~~)?`([^`]+)`(~~)?/g)) {
      const token = t[2];
      if (!looksLikePath(token)) continue;
      if (t[1] && t[3]) row.retired.push(token);
      else {
        row.named.push(token);
        if (ownPart.includes(`\`${token}\``)) row.own.push(token);
      }
    }
    rows.push(row);
  }
  return rows;
}

const globToRegExp = (glob: string) =>
  new RegExp(`^${glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}$`);

export interface TrackerGaps {
  /** Source files no row names. */
  untracked: string[];
  /** A row's own module that no longer exists (not retired; a glob matching nothing counts). */
  gone: { num: number; path: string }[];
}

/**
 * Gaps between §6 and `files` (every tracked file, plus untracked files that aren't ignored).
 * Only source files (`isSourceFile`) must have a row; a row naming any other existing file
 * (a config, a stylesheet) is not "gone".
 */
export function findTrackerGaps(backlog: string, files: readonly string[]): TrackerGaps {
  const rows = parseTrackerRows(backlog);
  const exact = new Set(rows.flatMap((r) => r.named.filter((p) => !p.includes('*'))));
  const globs = rows.flatMap((r) => r.named.filter((p) => p.includes('*'))).map(globToRegExp);
  const all = new Set(files);
  const untracked = files.filter((f) => isSourceFile(f) && !exact.has(f) && !globs.some((g) => g.test(f))).sort();
  const gone = rows
    .flatMap((r) => r.own.map((path) => ({ num: r.num, path })))
    .filter(({ path }) => {
      if (!path.includes('*')) return !all.has(path);
      const glob = globToRegExp(path);
      return !files.some((f) => glob.test(f));
    })
    .sort((a, b) => a.num - b.num);
  return { untracked, gone };
}

/** The markdown section for `$GITHUB_STEP_SUMMARY`. */
export function trackerSummaryMarkdown(gaps: TrackerGaps): string {
  if (gaps.untracked.length === 0 && gaps.gone.length === 0) return '### Review tracker\n\nEvery source file has a row in `BUG_BACKLOG.md` §6.\n';
  const lines = ['### Review tracker', '', 'A warning only: add the rows with the next review batch.', ''];
  if (gaps.untracked.length > 0) lines.push(`**Source files with no §6 row (${gaps.untracked.length}):**`, '', ...gaps.untracked.map((f) => `- \`${f}\``), '');
  if (gaps.gone.length > 0) lines.push(`**Rows whose file is gone (${gaps.gone.length}):**`, '', ...gaps.gone.map((g) => `- row ${g.num}: \`${g.path}\``), '');
  return lines.join('\n');
}
