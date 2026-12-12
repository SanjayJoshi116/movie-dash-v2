// Pure checks behind scripts/check-bundle.ts (openspec frontend-performance). Inputs are plain
// objects: the Vite manifest (dist/.vite/manifest.json) and the chunk → modules map written by
// vite.config.ts's chunkModules plugin (dist/.vite/chunks.json). Unit-tested in
// tests/unit/bundleChecks.test.ts on synthetic manifests, so a check that never fires is caught.

export interface ManifestChunk {
  file: string;
  name?: string;
  src?: string;
  isEntry?: boolean;
  isDynamicEntry?: boolean;
  imports?: string[];
  dynamicImports?: string[];
}
export type Manifest = Record<string, ManifestChunk>;

export interface ChunkInfo {
  name: string;
  /** Repo-relative module ids, '/' separators. */
  moduleIds: string[];
}
export type ChunkMap = Record<string, ChunkInfo>;

export interface DenyRule {
  pattern: RegExp;
  reason: string;
}

/**
 * Modules that must never be part of the landing route's download. antd components are matched by
 * their entry module only (`…/index.js`): landing legitimately holds a few of their internals that
 * shell components depend on (e.g. `antd/es/table/TableMeasureRowContext.js`, `antd/es/modal/locale.js`).
 */
export const LANDING_DENYLIST: DenyRule[] = [
  {
    pattern: /(^|[\\/])node_modules[\\/]antd[\\/]es[\\/](table|drawer|modal|slider|segmented|popconfirm|menu)[\\/]index\.js$/,
    // menu: the Sidebar uses plain links since sidebar-nav-links; antd Menu is left only inside Table's
    // filter dropdown (antd/es/table/hooks/useFilter/FilterDropdown.js), i.e. the Movies route.
    reason: 'antd component used only by Movies/Stats (menu: only inside antd Table\'s filter dropdown): it belongs in a route chunk, not on the Dashboard (see ANTD_EVERY_ROUTE in vite.config.ts)',
  },
  {
    pattern: /(^|[\\/])node_modules[\\/]antd[\\/]es[\\/](message|notification)[\\/]index\.js$/,
    reason: 'antd message/notification on landing added ~9 kB gzip once; landing code uses Alert',
  },
  {
    pattern: /^src[\\/]components[\\/](MovieDrawer|AddMovieModal|FiltersDrawer|MovieTable|MovieCardGrid)\.tsx$/,
    reason: 'Movies-only (or lazily loaded drawer) view: must stay out of the landing route',
  },
  {
    pattern: /^src[\\/]pages[\\/](Movies|Stats)\.tsx$/,
    reason: 'lazy route page: must load only on navigation',
  },
];

/** Named vendor chunks vite.config.ts's codeSplitting groups must produce. */
const REQUIRED_CHUNKS = ['vendor-react', 'vendor-charts', 'vendor-antd-core', 'vendor-antd-shell'];

/** First-visit budgets (gzip kB) per dynamic entry, keyed by manifest source key. */
export const ROUTE_BUDGETS_KB: Record<string, number> = {
  'src/pages/Movies.tsx': 200,
  'src/pages/Stats.tsx': 60,
  'src/components/MovieDrawer.tsx': 50,
};

export function entryKey(manifest: Manifest): string | undefined {
  return Object.keys(manifest).find((k) => manifest[k].isEntry && k.endsWith('index.html'));
}

/** Files of a manifest entry plus everything it statically imports (never dynamicImports). */
export function staticClosure(manifest: Manifest, key: string): Set<string> {
  const seen = new Set<string>();
  const walk = (k: string) => {
    const chunk = manifest[k];
    if (!chunk || seen.has(k)) return;
    seen.add(k);
    for (const dep of chunk.imports ?? []) walk(dep);
  };
  walk(key);
  return new Set([...seen].map((k) => manifest[k].file));
}

export function landingFiles(manifest: Manifest): Set<string> {
  const key = entryKey(manifest);
  return key ? staticClosure(manifest, key) : new Set();
}

/** The one over-budget rule: no budget is never over. */
export const overBudget = (kb: number, budgetKb: number | undefined): boolean => budgetKb !== undefined && kb > budgetKb;

export interface RouteCost {
  key: string;
  files: string[];
  gzipKb: number;
  budgetKb?: number;
  over: boolean;
}

/**
 * Each dynamic entry's first-visit cost: its static closure minus the landing files. A chunk shared
 * by two routes counts for both, which is what a first visit to either one downloads.
 */
export function routeCosts(
  manifest: Manifest,
  gzipKbOf: (file: string) => number,
  budgets: Record<string, number> = ROUTE_BUDGETS_KB,
): RouteCost[] {
  const landing = landingFiles(manifest);
  return Object.keys(manifest)
    .filter((k) => manifest[k].isDynamicEntry)
    .sort()
    .map((key) => {
      const files = [...staticClosure(manifest, key)].filter((f) => !landing.has(f)).sort();
      const gzipKb = files.reduce((sum, f) => sum + gzipKbOf(f), 0);
      const budgetKb = budgets[key];
      return { key, files, gzipKb, budgetKb, over: overBudget(gzipKb, budgetKb) };
    });
}

/** Budgeted keys the manifest no longer has as dynamic entries: a rename must not disable a budget. */
export function missingBudgetKeys(manifest: Manifest, budgets: Record<string, number> = ROUTE_BUDGETS_KB): string[] {
  return Object.keys(budgets).filter((k) => !manifest[k]?.isDynamicEntry);
}

/** Cycles in the static-import graph between chunks, each reported once (as chunk files). */
export function findCycles(manifest: Manifest): string[][] {
  const cycles = new Map<string, string[]>();
  const state = new Map<string, 'visiting' | 'done'>();
  const stack: string[] = [];
  const visit = (k: string) => {
    state.set(k, 'visiting');
    stack.push(k);
    for (const dep of manifest[k]?.imports ?? []) {
      if (!manifest[dep]) continue;
      const s = state.get(dep);
      if (s === 'visiting') {
        const cycle = stack.slice(stack.indexOf(dep)).map((key) => manifest[key].file);
        // Rotate to start at the smallest file so the same cycle found twice has one id.
        const min = cycle.indexOf([...cycle].sort()[0]);
        const canonical = [...cycle.slice(min), ...cycle.slice(0, min)];
        cycles.set(canonical.join(' -> '), canonical);
      } else if (s !== 'done') {
        visit(dep);
      }
    }
    stack.pop();
    state.set(k, 'done');
  };
  for (const k of Object.keys(manifest).sort()) if (!state.has(k)) visit(k);
  return [...cycles.values()];
}

export interface DenyHit {
  file: string;
  moduleId: string;
  reason: string;
}

export function denylistHits(chunks: ChunkMap, landing: Set<string>): DenyHit[] {
  const hits: DenyHit[] = [];
  for (const file of [...landing].sort()) {
    for (const moduleId of chunks[file]?.moduleIds ?? []) {
      const rule = LANDING_DENYLIST.find((r) => r.pattern.test(moduleId));
      if (rule) hits.push({ file, moduleId, reason: rule.reason });
    }
  }
  return hits;
}

/** Deny rules that match no module in any chunk: likely stale after a rename. */
export function unmatchedPatterns(chunks: ChunkMap): DenyRule[] {
  const ids = Object.values(chunks).flatMap((c) => c.moduleIds);
  return LANDING_DENYLIST.filter((r) => !ids.some((id) => r.pattern.test(id)));
}

export function missingChunks(chunks: ChunkMap): string[] {
  const present = new Set(Object.values(chunks).map((c) => c.name));
  return REQUIRED_CHUNKS.filter((n) => !present.has(n));
}

/**
 * Dev-only code that must never reach a production build (`chart-test-registry`): the chart
 * registry is behind `import.meta.env.DEV`, so its global's name in a built asset means the flag
 * stopped working.
 */
export const FORBIDDEN_IN_BUILD: readonly string[] = ['__charts'];

/** Each built asset (file → text) containing a forbidden string, with the string. */
export function findForbiddenStrings(
  assets: Record<string, string>, needles: readonly string[] = FORBIDDEN_IN_BUILD,
): { file: string; needle: string }[] {
  return Object.entries(assets).flatMap(([file, text]) =>
    needles.filter((needle) => text.includes(needle)).map((needle) => ({ file, needle })));
}

/**
 * Libraries no built chunk may contain (`client-fetch-api`): the browser makes its requests with
 * `fetch` (src/utils/api.ts); axios is a server-only dependency.
 */
export const FORBIDDEN_MODULES: DenyRule[] = [
  { pattern: /(^|\/)node_modules\/axios\//, reason: 'axios is server-only: the browser uses fetch through src/utils/api.ts' },
];

/** Every chunk holding a forbidden library module, one hit per chunk and rule (the first module). */
export function forbiddenModuleHits(chunks: ChunkMap, rules: readonly DenyRule[] = FORBIDDEN_MODULES): DenyHit[] {
  return Object.entries(chunks).sort(([a], [b]) => a.localeCompare(b)).flatMap(([file, chunk]) =>
    rules.flatMap((rule) => {
      const moduleId = chunk.moduleIds.find((id) => rule.pattern.test(id));
      return moduleId ? [{ file, moduleId, reason: rule.reason }] : [];
    }));
}

/** A chunk by its name (e.g. `vendor-antd-shell`) or by a prefix of its file name. */
export function findChunk(chunks: ChunkMap, query: string): [string, ChunkInfo] | undefined {
  const entries = Object.entries(chunks);
  return entries.find(([, c]) => c.name === query)
    ?? entries.find(([file]) => file.startsWith(query) || file.startsWith(`assets/${query}`));
}

export function summaryMarkdown(landingGzipKb: number, landingBudgetKb: number, routes: RouteCost[]): string {
  const row = (what: string, kb: number, budget: number | undefined) =>
    `| ${what} | ${kb.toFixed(1)} | ${budget === undefined ? '—' : budget} | ${budget === undefined ? '' : overBudget(kb, budget) ? '❌' : '✅'} |`;
  return [
    '### Bundle sizes (gzip kB)',
    '',
    '| Part | Size | Budget | |',
    '|---|---:|---:|---|',
    row('Landing (Dashboard)', landingGzipKb, landingBudgetKb),
    ...routes.map((r) => row(`${r.key} (first visit)`, r.gzipKb, r.budgetKb)),
    '',
  ].join('\n');
}
