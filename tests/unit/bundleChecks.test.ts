import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  denylistHits, findChunk, findCycles, findForbiddenStrings, forbiddenModuleHits, landingFiles, missingBudgetKeys, missingChunks, routeCosts, summaryMarkdown,
  unmatchedPatterns, type ChunkMap, type Manifest,
} from '../../scripts/bundleChecks';

// Shaped like a real build: entry → vendor chunks; two lazy routes sharing one chunk.
const manifest: Manifest = {
  'index.html': { file: 'assets/index.js', isEntry: true, imports: ['_vendor-react.js', '_vendor-antd-shell.js'], dynamicImports: ['src/pages/Movies.tsx', 'src/pages/Stats.tsx'] },
  '_vendor-react.js': { file: 'assets/vendor-react.js', name: 'vendor-react' },
  '_vendor-antd-shell.js': { file: 'assets/vendor-antd-shell.js', name: 'vendor-antd-shell', imports: ['_vendor-antd-core.js'] },
  '_vendor-antd-core.js': { file: 'assets/vendor-antd-core.js', name: 'vendor-antd-core', imports: ['_vendor-react.js'] },
  '_vendor-charts.js': { file: 'assets/vendor-charts.js', name: 'vendor-charts' },
  '_shared.js': { file: 'assets/shared.js', imports: ['_vendor-react.js'] },
  'src/pages/Movies.tsx': { file: 'assets/Movies.js', src: 'src/pages/Movies.tsx', isDynamicEntry: true, imports: ['_shared.js', '_vendor-antd-shell.js'] },
  'src/pages/Stats.tsx': { file: 'assets/Stats.js', src: 'src/pages/Stats.tsx', isDynamicEntry: true, imports: ['_shared.js', '_vendor-charts.js'] },
};

const chunks = (landingExtra: string[] = []): ChunkMap => ({
  'assets/index.js': { name: 'index', moduleIds: ['src/main.tsx', 'src/pages/Dashboard.tsx', ...landingExtra] },
  'assets/vendor-react.js': { name: 'vendor-react', moduleIds: ['node_modules/react/index.js'] },
  'assets/vendor-antd-shell.js': {
    name: 'vendor-antd-shell',
    moduleIds: ['node_modules/antd/es/card/index.js', 'node_modules/antd/es/table/TableMeasureRowContext.js'],
  },
  'assets/vendor-antd-core.js': { name: 'vendor-antd-core', moduleIds: ['node_modules/antd/es/modal/locale.js'] },
  'assets/vendor-charts.js': { name: 'vendor-charts', moduleIds: ['node_modules/chart.js/dist/chart.js'] },
  'assets/shared.js': { name: 'shared', moduleIds: ['src/components/MovieDrawer.tsx'] },
  'assets/Movies.js': { name: 'Movies', moduleIds: ['src/pages/Movies.tsx', 'node_modules/antd/es/table/index.js'] },
  'assets/Stats.js': { name: 'Stats', moduleIds: ['src/pages/Stats.tsx'] },
});

test('landing = entry plus its static imports, never dynamic ones', () => {
  assert.deepEqual(
    [...landingFiles(manifest)].sort(),
    ['assets/index.js', 'assets/vendor-antd-core.js', 'assets/vendor-antd-shell.js', 'assets/vendor-react.js'],
  );
});

test('denylist: a Movies-only antd entry module on landing fails, its internal helpers do not', () => {
  const landing = landingFiles(manifest);
  assert.deepEqual(denylistHits(chunks(), landing), []);
  const hits = denylistHits(chunks(['node_modules/antd/es/table/index.js']), landing);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].file, 'assets/index.js');
  assert.equal(hits[0].moduleId, 'node_modules/antd/es/table/index.js');
});

test('denylist: app views, lazy pages and message/notification on landing fail', () => {
  const landing = landingFiles(manifest);
  for (const id of [
    'src/components/AddMovieModal.tsx', 'src/components/MovieTable.tsx', 'src/pages/Stats.tsx',
    'node_modules/antd/es/message/index.js', 'node_modules/antd/es/notification/index.js',
    'node_modules/antd/es/drawer/index.js', 'node_modules/antd/es/menu/index.js',
  ]) {
    assert.equal(denylistHits(chunks([id]), landing).length, 1, id);
  }
  // Windows-style separators are matched too.
  assert.equal(denylistHits(chunks(['node_modules\\antd\\es\\slider\\index.js']), landing).length, 1);
});

test('missing vendor chunk is reported by name', () => {
  assert.deepEqual(missingChunks(chunks()), []);
  const without = chunks();
  delete without['assets/vendor-antd-shell.js'];
  assert.deepEqual(missingChunks(without), ['vendor-antd-shell']);
});

test('a two-chunk cycle is reported once; an acyclic graph has none', () => {
  assert.deepEqual(findCycles(manifest), []);
  const cyclic: Manifest = {
    ...manifest,
    '_vendor-react.js': { ...manifest['_vendor-react.js'], imports: ['_vendor-antd-core.js'] },
  };
  const cycles = findCycles(cyclic);
  assert.equal(cycles.length, 1);
  assert.deepEqual(cycles[0], ['assets/vendor-antd-core.js', 'assets/vendor-react.js']);
});

test('route cost excludes landing files and counts a shared chunk for each route', () => {
  const kb: Record<string, number> = {
    'assets/Movies.js': 100, 'assets/Stats.js': 10, 'assets/shared.js': 5, 'assets/vendor-charts.js': 50,
    'assets/vendor-antd-shell.js': 999,
  };
  const costs = routeCosts(manifest, (f) => kb[f] ?? 0, { 'src/pages/Movies.tsx': 200, 'src/pages/Stats.tsx': 60 });
  const movies = costs.find((c) => c.key === 'src/pages/Movies.tsx')!;
  const stats = costs.find((c) => c.key === 'src/pages/Stats.tsx')!;
  assert.deepEqual(movies.files, ['assets/Movies.js', 'assets/shared.js']);
  assert.equal(movies.gzipKb, 105);
  assert.equal(movies.over, false);
  assert.deepEqual(stats.files, ['assets/Stats.js', 'assets/shared.js', 'assets/vendor-charts.js']);
  assert.equal(stats.gzipKb, 65);
  assert.equal(stats.over, true);
});

test('a route with no budget is measured but never over', () => {
  const [movies] = routeCosts(manifest, () => 1000, {});
  assert.equal(movies.budgetKb, undefined);
  assert.equal(movies.over, false);
});

test('a budgeted key missing from the manifest is reported', () => {
  assert.deepEqual(missingBudgetKeys(manifest, { 'src/pages/Movies.tsx': 1 }), []);
  assert.deepEqual(missingBudgetKeys(manifest, { 'src/pages/Gone.tsx': 1 }), ['src/pages/Gone.tsx']);
  // Present but not lazy any more counts as missing too.
  assert.deepEqual(missingBudgetKeys(manifest, { '_shared.js': 1 }), ['_shared.js']);
});

test('unmatched denylist patterns are reported', () => {
  const stale = unmatchedPatterns(chunks());
  // Nothing in the fixture matches message/notification or the app's other views.
  assert.ok(stale.some((r) => r.pattern.source.includes('message')));
  assert.ok(!stale.some((r) => r.pattern.source.includes('(table|')));
});

test('findChunk matches by name, then by file prefix', () => {
  assert.equal(findChunk(chunks(), 'vendor-antd-shell')?.[0], 'assets/vendor-antd-shell.js');
  assert.equal(findChunk(chunks(), 'Movies')?.[0], 'assets/Movies.js');
  assert.equal(findChunk(chunks(), 'nope'), undefined);
});

test('summary markdown has one row per part with pass/fail marks', () => {
  const md = summaryMarkdown(332.1, 400, [
    { key: 'src/pages/Stats.tsx', files: [], gzipKb: 70, budgetKb: 60, over: true },
    { key: 'src/x.tsx', files: [], gzipKb: 1, over: false },
  ]);
  const lines = md.split('\n');
  assert.ok(lines.includes('| Landing (Dashboard) | 332.1 | 400 | ✅ |'));
  assert.ok(lines.includes('| src/pages/Stats.tsx (first visit) | 70.0 | 60 | ❌ |'));
  assert.ok(lines.includes('| src/x.tsx (first visit) | 1.0 | — |  |'));
});

test('findForbiddenStrings: reports an asset holding dev-only code, passes a clean build', () => {
  const assets = { 'assets/index.js': 'const a=1;', 'assets/Stats.js': 'window.__charts??={}' };
  assert.deepEqual(findForbiddenStrings(assets), [{ file: 'assets/Stats.js', needle: '__charts' }]);
  assert.deepEqual(findForbiddenStrings({ 'assets/index.js': 'const a=1;' }), []);
  assert.deepEqual(findForbiddenStrings(assets, ['const']), [{ file: 'assets/index.js', needle: 'const' }]);
});

// spec: frontend-performance | HTTP client library back in the bundle
test('forbiddenModuleHits: axios in any chunk fails, naming chunk and module; a clean build passes', () => {
  assert.deepEqual(forbiddenModuleHits(chunks()), []);
  const withAxios: ChunkMap = {
    ...chunks(),
    'assets/DrilldownContext.js': { name: 'DrilldownContext', moduleIds: ['src/contexts/MoviesContext.tsx', 'node_modules/axios/lib/axios.js', 'node_modules/axios/lib/core/Axios.js'] },
  };
  const hits = forbiddenModuleHits(withAxios);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].file, 'assets/DrilldownContext.js');
  assert.equal(hits[0].moduleId, 'node_modules/axios/lib/axios.js');
  assert.match(hits[0].reason, /server-only/);
  // A package merely named like it is not matched.
  assert.deepEqual(forbiddenModuleHits({ 'assets/x.js': { name: 'x', moduleIds: ['node_modules/axios-mock/index.js'] } }), []);
});
