// Bundle budget + composition check for the production web build (openspec frontend-performance).
// Run after `npm run build` (`npm run check:bundle`, via tsx). Reads dist/.vite/manifest.json and
// dist/.vite/chunks.json (chunk → modules, from vite.config.ts's chunkModules plugin), then fails if:
//  - the landing route's initial JS (the index.html entry plus everything it *statically* imports,
//    never dynamicImports) is over BUDGET_INITIAL_GZIP_KB gzipped, gzipped with Node's zlib at its
//    default level (what the server's compression() middleware sends);
//  - any .js chunk in dist/assets is over MAX_CHUNK_RAW_KB minified;
//  - a landing chunk holds a denylisted Movies/Stats-only module (LANDING_DENYLIST);
//  - a named vendor chunk is missing, or chunks import each other in a cycle;
//  - a lazy route's first-visit JS is over its budget (ROUTE_BUDGETS_KB);
//  - a built asset contains dev-only code (FORBIDDEN_IN_BUILD, e.g. the chart test registry);
//  - any chunk holds a server-only library (FORBIDDEN_MODULES, e.g. axios).
// `--list <chunk>` prints a chunk's modules instead. Under GitHub Actions the sizes also go to the
// job summary. The checks themselves live in scripts/bundleChecks.ts (unit-tested).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {
  denylistHits, entryKey, findChunk, findCycles, findForbiddenStrings, forbiddenModuleHits, landingFiles, missingBudgetKeys, missingChunks, routeCosts,
  summaryMarkdown, unmatchedPatterns, type ChunkMap, type Manifest,
} from './bundleChecks';

const BUDGET_INITIAL_GZIP_KB = 400;
const MAX_CHUNK_RAW_KB = 500;

const args = process.argv.slice(2);
const listIndex = args.indexOf('--list');
const listQuery = listIndex >= 0 ? args[listIndex + 1] : undefined;
if (listIndex >= 0 && !listQuery) {
  console.error('check-bundle: --list needs a chunk name, e.g. --list vendor-antd-shell');
  process.exit(1);
}
const positional = args.filter((a, i) => !a.startsWith('--') && (listIndex < 0 || i !== listIndex + 1));
const distDir = path.resolve(positional[0] ?? 'dist');

const readJson = <T>(file: string, hint: string): T => {
  if (!fs.existsSync(file)) {
    console.error(`check-bundle: ${file} not found — ${hint}`);
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
};
const manifest = readJson<Manifest>(
  path.join(distDir, '.vite', 'manifest.json'),
  'run `npm run build` first (build.manifest must be enabled).',
);
const chunks = readJson<ChunkMap>(
  path.join(distDir, '.vite', 'chunks.json'),
  'run `npm run build` first (written by the chunkModules plugin in vite.config.ts).',
);

if (listQuery) {
  const found = findChunk(chunks, listQuery);
  if (!found) {
    console.error(`check-bundle: no chunk named or starting with "${listQuery}". Chunks: ${Object.values(chunks).map((c) => c.name).sort().join(', ')}`);
    process.exit(1);
  }
  const [file, info] = found;
  console.log(`${file} (${info.name}): ${info.moduleIds.length} modules`);
  for (const id of info.moduleIds) console.log(`  ${id}`);
  process.exit(0);
}

if (!entryKey(manifest)) {
  console.error('check-bundle: no index.html entry in the Vite manifest.');
  process.exit(1);
}

const kb = (bytes: number) => bytes / 1000; // Vite reports kB as 1000 bytes; match it.
const fmt = (n: number) => n.toFixed(2).padStart(9);
const sizes = new Map<string, { raw: number; gzip: number }>();
const sizeOf = (file: string) => {
  let s = sizes.get(file);
  if (!s) {
    const buf = fs.readFileSync(path.join(distDir, file));
    s = { raw: buf.length, gzip: zlib.gzipSync(buf).length };
    sizes.set(file, s);
  }
  return s;
};

const initial = landingFiles(manifest);
const rows = fs.readdirSync(path.join(distDir, 'assets'))
  .filter((f) => f.endsWith('.js'))
  .map((f) => {
    const file = `assets/${f}`;
    return { file, initial: initial.has(file), ...sizeOf(file) };
  })
  .sort((a, b) => b.gzip - a.gzip);

console.log(`${'chunk'.padEnd(44)} ${'raw kB'.padStart(9)} ${'gzip kB'.padStart(9)}  landing`);
for (const r of rows) {
  const tooBig = kb(r.raw) > MAX_CHUNK_RAW_KB ? '  <-- over chunk limit' : '';
  console.log(`${r.file.padEnd(44)} ${fmt(kb(r.raw))} ${fmt(kb(r.gzip))}  ${r.initial ? 'yes' : ''}${tooBig}`);
}

const initialRows = rows.filter((r) => r.initial);
const initialRaw = initialRows.reduce((s, r) => s + r.raw, 0);
const initialGzip = initialRows.reduce((s, r) => s + r.gzip, 0);
console.log(`\nLanding-route initial JS (${initialRows.length} chunks): ${kb(initialRaw).toFixed(2)} kB raw, ${kb(initialGzip).toFixed(2)} kB gzip (budget ${BUDGET_INITIAL_GZIP_KB} kB gzip)`);

const routes = routeCosts(manifest, (file) => kb(sizeOf(file).gzip));
console.log('\nLazy parts, first visit (static chunks not already on landing):');
for (const r of routes) {
  const budget = r.budgetKb === undefined ? 'no budget' : `budget ${r.budgetKb} kB`;
  console.log(`  ${r.key.padEnd(40)} ${fmt(r.gzipKb)} kB gzip  (${budget})${r.over ? '  <-- over budget' : ''}`);
}

const failures: string[] = [];
if (kb(initialGzip) > BUDGET_INITIAL_GZIP_KB) {
  failures.push(`landing-route initial JS is ${kb(initialGzip).toFixed(2)} kB gzip, over the ${BUDGET_INITIAL_GZIP_KB} kB budget. Chunks: ${initialRows.map((r) => r.file).join(', ')}`);
}
const oversized = rows.filter((r) => kb(r.raw) > MAX_CHUNK_RAW_KB);
if (oversized.length) {
  failures.push(`chunk(s) over ${MAX_CHUNK_RAW_KB} kB minified: ${oversized.map((r) => `${r.file} (${kb(r.raw).toFixed(2)} kB)`).join(', ')}`);
}
for (const hit of denylistHits(chunks, initial)) {
  failures.push(`landing chunk ${hit.file} contains ${hit.moduleId}: ${hit.reason}`);
}
for (const name of missingChunks(chunks)) {
  failures.push(`no chunk named ${name}: vite.config.ts's codeSplitting groups must produce it`);
}
for (const cycle of findCycles(manifest)) {
  failures.push(`chunk import cycle: ${[...cycle, cycle[0]].join(' -> ')}`);
}
for (const r of routes.filter((x) => x.over)) {
  failures.push(`${r.key} first-visit JS is ${r.gzipKb.toFixed(2)} kB gzip, over its ${r.budgetKb} kB budget. Chunks: ${r.files.join(', ')}`);
}
for (const key of missingBudgetKeys(manifest)) {
  failures.push(`budgeted route ${key} is not a dynamic entry in the manifest: renamed? Update ROUTE_BUDGETS_KB in scripts/bundleChecks.ts`);
}
const assetTexts = Object.fromEntries(rows.map((r) => [r.file, fs.readFileSync(path.join(distDir, r.file), 'utf8')]));
for (const hit of forbiddenModuleHits(chunks)) {
  failures.push(`chunk ${hit.file} contains ${hit.moduleId}: ${hit.reason}`);
}
for (const hit of findForbiddenStrings(assetTexts)) {
  failures.push(`${hit.file} contains "${hit.needle}": dev-only code reached the production build (check its import.meta.env.DEV guard)`);
}
for (const rule of unmatchedPatterns(chunks)) {
  console.warn(`check-bundle: warning: denylist pattern ${rule.pattern} matches no module in any chunk (stale after a rename?)`);
}

if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summaryMarkdown(kb(initialGzip), BUDGET_INITIAL_GZIP_KB, routes));
}

if (failures.length) {
  for (const f of failures) console.error(`FAIL: ${f}`);
  process.exit(1);
}
console.log('check-bundle: OK');
