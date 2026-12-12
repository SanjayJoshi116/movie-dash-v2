// Which tests prove which spec scenarios (spec-scenario-tests): pure logic for
// scripts/check-spec-tests.ts, unit-tested in tests/unit/specTests.test.ts.
//
// A test names a scenario with a comment line `// spec: <capability> | <Scenario>`, or
// `// spec: <capability> | <Requirement> | <Scenario>` where the short key is ambiguous (two
// requirements of one capability holding a scenario of the same name). Scenarios with no tag must be
// listed in openspec/untested-scenarios.txt, a baseline that may only shrink.

export interface Scenario {
  capability: string;
  requirement: string;
  name: string;
  /** Where the heading is, for messages. */
  file: string;
  line: number;
}

export type DeltaSection = 'ADDED' | 'MODIFIED' | 'REMOVED' | 'RENAMED';

export interface DeltaScenario extends Scenario {
  section: DeltaSection;
}

/** A `## RENAMED Requirements` entry: `- FROM: \`### Requirement: A\`` / `- TO: \`### Requirement: B\``. */
export interface Rename {
  capability: string;
  from: string;
  to: string;
}

export interface Tag {
  /** The parts after `spec:`, whitespace-normalised: [capability, scenario] or [capability, requirement, scenario]. */
  parts: string[];
  file: string;
  line: number;
}

export interface Located { key: string; file: string; line: number }

export interface SpecTestsReport {
  /** Scenarios neither tagged nor in the baseline. */
  untested: Located[];
  /** Baseline lines to delete: the scenario is tagged now, or no longer exists. */
  staleBaseline: { key: string; reason: 'tagged' | 'unknown' }[];
  /** Tags naming no scenario (a typo, or a renamed scenario). */
  unknownTags: Located[];
  /** Two-part tags matching more than one scenario: add the requirement. */
  ambiguousTags: Located[];
  /** How many scenarios have at least one tag. */
  taggedCount: number;
}

/** Trimmed, with every whitespace run one space (keys compare exactly after this; case matters). */
export const normalize = (text: string): string => text.replace(/\s+/g, ' ').trim();

const REQUIREMENT = /^###\s+Requirement:\s*(.+)$/;
const SCENARIO = /^####\s+Scenario:\s*(.+)$/;
const SECTION = /^##\s+(ADDED|MODIFIED|REMOVED|RENAMED)\s+Requirements\b/;
const FENCE = /^\s*(```|~~~)/;
const RENAME_PART = /^\s*-\s*(FROM|TO):\s*`?\s*###\s+Requirement:\s*(.+?)\s*`?\s*$/;

/**
 * Each scenario heading under its requirement, with the `## … Requirements` section it sits in. A
 * delta spec counts only scenarios inside such a section; a main spec has none (`ADDED` by default).
 */
export function parseScenarios(specText: string, capability: string, file: string, kind: 'main' | 'delta'): DeltaScenario[] {
  const out: DeltaScenario[] = [];
  let requirement = '';
  let section: DeltaSection | null = null;
  let fenced = false;
  specText.split(/\r?\n/).forEach((raw, i) => {
    if (FENCE.test(raw)) fenced = !fenced;
    if (fenced) return;
    const sec = raw.match(SECTION);
    if (sec) {
      section = sec[1] as DeltaSection;
      requirement = '';
      return;
    }
    const req = raw.match(REQUIREMENT);
    if (req) {
      requirement = normalize(req[1]);
      return;
    }
    const sc = raw.match(SCENARIO);
    if (sc && (kind === 'main' || section !== null)) {
      out.push({ capability, requirement, name: normalize(sc[1]), file, line: i + 1, section: section ?? 'ADDED' });
    }
  });
  return out;
}

/** The FROM → TO pairs of a delta spec's `## RENAMED Requirements` section (code blocks skipped). */
export function parseRenames(specText: string, capability: string): Rename[] {
  const renames: Rename[] = [];
  let inRenamed = false;
  let fenced = false;
  let from: string | null = null;
  for (const raw of specText.split(/\r?\n/)) {
    if (FENCE.test(raw)) fenced = !fenced;
    if (fenced) continue;
    const sec = raw.match(SECTION);
    if (sec) {
      inRenamed = sec[1] === 'RENAMED';
      from = null;
      continue;
    }
    const part = inRenamed ? raw.match(RENAME_PART) : null;
    if (!part) continue;
    if (part[1] === 'FROM') from = normalize(part[2]);
    else if (from !== null) {
      renames.push({ capability, from, to: normalize(part[2]) });
      from = null;
    }
  }
  return renames;
}

/**
 * The scenarios as they will stand once the open changes are archived: a RENAMED requirement's main
 * scenarios move to the new name; ADDED ones join; a MODIFIED requirement's scenarios replace that
 * requirement's main ones (after the rename); REMOVED adds nothing (the main ones still exist until
 * the change is archived). A key added twice is kept once.
 */
export function mergeDeltas(main: readonly Scenario[], deltas: readonly DeltaScenario[], renames: readonly Rename[] = []): Scenario[] {
  const reqKey = (s: Pick<Scenario, 'capability' | 'requirement'>) => `${s.capability}\u0000${s.requirement}`;
  const renamedTo = new Map(renames.map((r) => [reqKey({ capability: r.capability, requirement: r.from }), r.to]));
  const moved = main.map((s) => {
    const to = renamedTo.get(reqKey(s));
    return to === undefined ? s : { ...s, requirement: to };
  });
  const modified = new Set(deltas.filter((d) => d.section === 'MODIFIED').map(reqKey));
  const merged: Scenario[] = moved.filter((s) => !modified.has(reqKey(s)));
  const seen = new Set(merged.map(fullKey));
  for (const d of deltas) {
    if (d.section !== 'ADDED' && d.section !== 'MODIFIED') continue;
    if (seen.has(fullKey(d))) continue;
    seen.add(fullKey(d));
    merged.push(d);
  }
  return merged;
}

const TAG_LINE = /^\s*\/\/\s*spec:\s*(.*)$/;

/** Every `// spec:` comment line in a test file. */
export function parseTags(fileText: string, file: string): Tag[] {
  const tags: Tag[] = [];
  fileText.split(/\r?\n/).forEach((raw, i) => {
    const m = raw.match(TAG_LINE);
    if (m) tags.push({ parts: m[1].split('|').map(normalize), file, line: i + 1 });
  });
  return tags;
}

export const shortKey = (s: Pick<Scenario, 'capability' | 'name'>): string => `${s.capability} | ${s.name}`;
export const fullKey = (s: Pick<Scenario, 'capability' | 'requirement' | 'name'>): string => `${s.capability} | ${s.requirement} | ${s.name}`;

/** The key a scenario is listed and reported under: the short one unless another scenario shares it. */
export function canonicalKeys(scenarios: readonly Scenario[]): Map<Scenario, string> {
  const count = new Map<string, number>();
  for (const s of scenarios) count.set(shortKey(s), (count.get(shortKey(s)) ?? 0) + 1);
  return new Map(scenarios.map((s) => [s, (count.get(shortKey(s)) ?? 0) > 1 ? fullKey(s) : shortKey(s)]));
}

/**
 * A baseline file's keys: blank lines and `#` lines skipped, a trailing ` # manual` dropped. Only that
 * exact note is a note, so a scenario name holding ` #` (e.g. "Row #2") keeps its whole key.
 */
export function parseBaseline(text: string): string[] {
  return text.split(/\r?\n/)
    .filter((line) => !line.trimStart().startsWith('#'))
    .map((line) => normalize(line.replace(/\s+#\s*manual\s*$/, '')))
    .filter((line) => line !== '');
}

/** Keys in `current` that `previous` (an earlier version of the baseline) didn't list: the list may only shrink. */
export function addedBaselineKeys(current: readonly string[], previous: readonly string[]): string[] {
  const before = new Set(previous);
  return current.filter((key) => !before.has(key));
}

const tagText = (t: Tag) => t.parts.join(' | ');

/**
 * Each scenario's listed key, and each tag sorted by what it names: one scenario (its key, with the
 * tagging files), none (unknown) or several (an ambiguous two-part tag). Lookups go through
 * short/full-key indexes, so this is linear in scenarios + tags.
 */
function matchTags(scenarios: readonly Scenario[], tags: readonly Tag[]) {
  const listedKey = canonicalKeys(scenarios);
  const byShort = new Map<string, Scenario[]>();
  const byFull = new Map<string, Scenario[]>();
  for (const s of scenarios) {
    byShort.set(shortKey(s), [...(byShort.get(shortKey(s)) ?? []), s]);
    byFull.set(fullKey(s), [...(byFull.get(fullKey(s)) ?? []), s]);
  }
  const taggedFiles = new Map<string, Set<string>>();
  const unknownTags: Located[] = [];
  const ambiguousTags: Located[] = [];
  for (const tag of tags) {
    const key = tagText(tag);
    const hits = (tag.parts.length === 2 ? byShort.get(key) : tag.parts.length === 3 ? byFull.get(key) : undefined) ?? [];
    const where = { key, file: tag.file, line: tag.line };
    if (hits.length === 0) unknownTags.push(where);
    else if (hits.length > 1) ambiguousTags.push(where);
    else {
      const k = listedKey.get(hits[0]) ?? '';
      taggedFiles.set(k, (taggedFiles.get(k) ?? new Set()).add(tag.file));
    }
  }
  return { listedKey, taggedFiles, unknownTags, ambiguousTags };
}

export function checkSpecTests({ scenarios, tags, baseline }: {
  scenarios: readonly Scenario[];
  tags: readonly Tag[];
  baseline: readonly string[];
}): SpecTestsReport {
  const { listedKey, taggedFiles, unknownTags, ambiguousTags } = matchTags(scenarios, tags);
  const known = new Set(listedKey.values());
  const listed = new Set(baseline);
  const untested = scenarios.flatMap((s) => {
    const key = listedKey.get(s) ?? '';
    return taggedFiles.has(key) || listed.has(key) ? [] : [{ key, file: s.file, line: s.line }];
  });
  const staleBaseline = baseline.flatMap((key): SpecTestsReport['staleBaseline'] => {
    if (!known.has(key)) return [{ key, reason: 'unknown' }];
    if (taggedFiles.has(key)) return [{ key, reason: 'tagged' }];
    return [];
  });
  return { untested, staleBaseline, unknownTags, ambiguousTags, taggedCount: taggedFiles.size };
}

/** Each tagged scenario's key → the test files naming it (sorted), for "which tests prove this". */
export function scenarioMap(scenarios: readonly Scenario[], tags: readonly Tag[]): Map<string, string[]> {
  const { taggedFiles } = matchTags(scenarios, tags);
  return new Map([...taggedFiles].sort(([a], [b]) => a.localeCompare(b)).map(([k, files]) => [k, [...files].sort()]));
}

/** The baseline text for the scenarios with no tag (sorted, one key per line). */
export function baselineText(scenarios: readonly Scenario[], tags: readonly Tag[]): string {
  const report = checkSpecTests({ scenarios, tags, baseline: [] });
  const header = '# Spec scenarios with no tagged test (spec-scenario-tests). This list may only shrink:\n'
    + '# tag a test with `// spec: <capability> | <Scenario>`, then delete its line. Never add lines.\n';
  return header + [...new Set(report.untested.map((u) => u.key))].sort().join('\n') + '\n';
}
