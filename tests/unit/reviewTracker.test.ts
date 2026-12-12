import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findTrackerGaps, isSourceFile, parseTrackerRows, trackerSummaryMarkdown } from '../../scripts/reviewTracker';

// The row forms §6 uses today: plain, with a note, digits in the batch, retired, glob, several modules.
const BACKLOG = [
  '# Bug Backlog',
  '| 1 | `server/app.ts` | Q | ☑ | ☑ | ☑ |',
  '',
  '## 6. Per-module review tracker',
  '',
  '| # | Module | Batch | CR | SR | Fix |',
  '|---|---|---|---|---|---|',
  '| 1 | `server/app.ts` | A | ☑ | ☑ | ☑ |',
  '| 25 | `src/pages/Stats.tsx` | I1 | ☑ | ☑ | ☑ |',
  '| 4 | ~~`movie-search.py`~~ (retired 2026-12-08, `retire-python-tools`) | A | ☑ | ☑ | ☑ |',
  '| 72 | ~~`scripts/check-bundle.mjs`~~ (replaced by `scripts/check-bundle.ts`, row 117) | B | ☑ | ☑ | ☑ |',
  '| 80 | `tests/unit/*.test.ts` (the first 8 files; `formatNumber`) | N | ☑ | ☑ | ☑ |',
  '| 184 | `scripts/specTests.ts`, `scripts/check-spec-tests.ts` (`spec-scenario-tests`) | Y | ☑ | ☐ | ☑ |',
  '| 6 | `vite.config.ts` | B | ☑ | ☑ | ☑ |',
].join('\n');

const FILES = [
  'server/app.ts', 'src/pages/Stats.tsx', 'scripts/check-bundle.ts', 'tests/unit/a.test.ts', 'tests/unit/b.test.ts',
  'scripts/specTests.ts', 'scripts/check-spec-tests.ts', 'vite.config.ts', 'README.md',
];

test('rows: own modules, named paths, retired paths; only the §6 section', () => {
  const rows = parseTrackerRows(BACKLOG);
  assert.deepEqual(rows.map((r) => r.num), [1, 25, 4, 72, 80, 184, 6]);
  const row = (n: number) => rows.find((r) => r.num === n)!;
  assert.deepEqual(row(25).own, ['src/pages/Stats.tsx']); // a digit in the batch column
  assert.deepEqual(row(4).retired, ['movie-search.py']);
  assert.deepEqual(row(72), { num: 72, named: ['scripts/check-bundle.ts'], own: [], retired: ['scripts/check-bundle.mjs'] });
  assert.deepEqual(row(80).own, ['tests/unit/*.test.ts']); // `formatNumber` is not a path
  assert.deepEqual(row(184).own, ['scripts/specTests.ts', 'scripts/check-spec-tests.ts']);
});

test('the source set: code under src, server, scripts and tests, not builds, throwaways or type stubs', () => {
  assert.ok(isSourceFile('src/utils/rowKeys.ts'));
  assert.ok(isSourceFile('scripts/e2e-api.mjs'));
  assert.ok(isSourceFile('tests/movies.spec.ts'));
  assert.ok(!isSourceFile('server/dist/server/app.js'));
  assert.ok(!isSourceFile('tests/check.tmp.spec.ts'));
  assert.ok(!isSourceFile('src/vite-env.d.ts'));
  assert.ok(!isSourceFile('src/index.css'));
  assert.ok(!isSourceFile('server/__tests__/fixtures/tmdb-details.json'));
  assert.ok(!isSourceFile('vite.config.ts'));
});

test('a covered tree has no gaps', () => {
  assert.deepEqual(findTrackerGaps(BACKLOG, FILES), { untracked: [], gone: [] });
});

// spec: dev-quality-gates | A new file without a tracker row
test('a new source file with no row is untracked; a non-source file never is', () => {
  const gaps = findTrackerGaps(BACKLOG, [...FILES, 'src/hooks/useNew.ts', 'docs/notes.md']);
  assert.deepEqual(gaps.untracked, ['src/hooks/useNew.ts']);
});

// spec: dev-quality-gates | A tracker row whose file is gone
test('a row whose own module is gone is reported with its number', () => {
  const gaps = findTrackerGaps(BACKLOG, FILES.filter((f) => f !== 'src/pages/Stats.tsx' && f !== 'scripts/check-spec-tests.ts'));
  assert.deepEqual(gaps.gone, [{ num: 25, path: 'src/pages/Stats.tsx' }, { num: 184, path: 'scripts/check-spec-tests.ts' }]);
  // A config row is not gone while its file exists, and a glob matching nothing is gone.
  assert.deepEqual(findTrackerGaps(BACKLOG, FILES.filter((f) => !f.startsWith('tests/'))).gone, [{ num: 80, path: 'tests/unit/*.test.ts' }]);
});

// spec: dev-quality-gates | Retired rows and wildcard rows
test('retired paths are never gone; a glob covers its files; a path named in a note counts as named', () => {
  const gaps = findTrackerGaps(BACKLOG, [...FILES, 'tests/unit/c.test.ts']);
  assert.deepEqual(gaps, { untracked: [], gone: [] });
  // tests/unit/fixtures.ts isn't a *.test.ts file, so the glob doesn't cover it.
  assert.deepEqual(findTrackerGaps(BACKLOG, [...FILES, 'tests/unit/fixtures.ts']).untracked, ['tests/unit/fixtures.ts']);
});

test('the summary lists both kinds of gap, or says all is well', () => {
  assert.match(trackerSummaryMarkdown({ untracked: [], gone: [] }), /Every source file has a row/);
  const md = trackerSummaryMarkdown({ untracked: ['src/a.ts'], gone: [{ num: 9, path: 'src/b.ts' }] });
  assert.match(md, /no §6 row \(1\)/);
  assert.match(md, /row 9: `src\/b\.ts`/);
});
