// Spec scenario ↔ test check (spec-scenario-tests). `npm run check:spec-tests`:
// reads every scenario in openspec/specs/<capability>/spec.md and in open changes' delta specs
// (openspec/changes/<change>/specs/<capability>/spec.md, not archive/), every `// spec:` tag in
// tests/** and server/__tests__/**, and openspec/untested-scenarios.txt, then fails when a scenario
// is neither tagged nor listed, a listed scenario is tagged or gone, or a tag names no scenario or
// more than one. `-- --list` prints which test files name each scenario. `-- --write-baseline`
// writes the list once, only while the file doesn't exist; afterwards lines are only ever deleted:
// a key the committed list (git `HEAD`, or the revision `SPEC_BASELINE_BASE` names, e.g. a push's
// previous commit in CI) didn't hold fails the check.
// The logic lives in scripts/specTests.ts (unit-tested).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  addedBaselineKeys, baselineText, checkSpecTests, mergeDeltas, parseBaseline, parseRenames, parseScenarios, parseTags,
  scenarioMap, type DeltaScenario, type Rename, type Tag,
} from './specTests';

const ROOT = process.cwd();
const SPECS = path.join(ROOT, 'openspec', 'specs');
const CHANGES = path.join(ROOT, 'openspec', 'changes');
const BASELINE = path.join(ROOT, 'openspec', 'untested-scenarios.txt');
const TEST_DIRS = [path.join(ROOT, 'tests'), path.join(ROOT, 'server', '__tests__')];

const rel = (p: string) => path.relative(ROOT, p).split(path.sep).join('/');
const dirs = (dir: string) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : []);

/** The scenarios of every `<capability>/spec.md` under `dir`. */
function specsIn(dir: string, kind: 'main' | 'delta'): DeltaScenario[] {
  return dirs(dir).flatMap((capability) => {
    const file = path.join(dir, capability, 'spec.md');
    return fs.existsSync(file) ? parseScenarios(fs.readFileSync(file, 'utf8'), capability, rel(file), kind) : [];
  });
}

const openChanges = () => dirs(CHANGES).filter((c) => c !== 'archive').map((change) => path.join(CHANGES, change, 'specs'));

const deltaScenarios = (): DeltaScenario[] => openChanges().flatMap((dir) => specsIn(dir, 'delta'));

const renames = (): Rename[] => openChanges().flatMap((dir) => dirs(dir).flatMap((capability) => {
  const file = path.join(dir, capability, 'spec.md');
  return fs.existsSync(file) ? parseRenames(fs.readFileSync(file, 'utf8'), capability) : [];
}));

/** The baseline's keys as committed at the base revision, or null when git or that version has none. */
function committedBaseline(): string[] | null {
  const rev = process.env.SPEC_BASELINE_BASE?.trim() || 'HEAD';
  try {
    const text = execFileSync('git', ['show', `${rev}:${rel(BASELINE)}`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return parseBaseline(text);
  } catch {
    return null;
  }
}

function testTags(): Tag[] {
  return TEST_DIRS.filter((d) => fs.existsSync(d)).flatMap((dir) =>
    (fs.readdirSync(dir, { recursive: true }) as string[])
      .filter((f) => f.endsWith('.ts'))
      .map((f) => path.join(dir, f))
      .flatMap((file) => parseTags(fs.readFileSync(file, 'utf8'), rel(file))));
}

function main(): void {
  const args = process.argv.slice(2);
  const scenarios = mergeDeltas(specsIn(SPECS, 'main'), deltaScenarios(), renames());
  const tags = testTags();

  if (args.includes('--write-baseline')) {
    if (fs.existsSync(BASELINE)) {
      console.error(`${rel(BASELINE)} already exists; it is never rewritten (delete lines by hand as scenarios get tests).`);
      process.exit(1);
    }
    fs.writeFileSync(BASELINE, baselineText(scenarios, tags), 'utf8');
    console.log(`Wrote ${rel(BASELINE)}.`);
    return;
  }

  if (args.includes('--list')) {
    for (const [key, files] of scenarioMap(scenarios, tags)) console.log(`${key}\n  ${files.join('\n  ')}`);
    return;
  }

  if (!fs.existsSync(BASELINE)) {
    console.error(`${rel(BASELINE)} is missing; create it once with: npm run check:spec-tests -- --write-baseline`);
    process.exit(1);
  }
  const baseline = parseBaseline(fs.readFileSync(BASELINE, 'utf8'));
  const report = checkSpecTests({ scenarios, tags, baseline });
  const committed = committedBaseline();
  const added = committed === null ? [] : addedBaselineKeys(baseline, committed);
  const problems: string[] = [
    ...added.map((key) => `${rel(BASELINE)}  "${key}" was added: the list may only shrink (tag a test instead: // spec: ${key})`),
    ...report.untested.map((u) => `${u.file}:${u.line}  no test names "${u.key}" (tag one: // spec: ${u.key})`),
    ...report.staleBaseline.map((b) => `${rel(BASELINE)}  delete "${b.key}": ${b.reason === 'tagged' ? 'a test names it now' : 'no such scenario'}`),
    ...report.unknownTags.map((t) => `${t.file}:${t.line}  "${t.key}" names no scenario (typo or renamed?)`),
    ...report.ambiguousTags.map((t) => `${t.file}:${t.line}  "${t.key}" matches several scenarios: add the requirement (capability | Requirement | Scenario)`),
  ];
  const { taggedCount } = report;
  if (problems.length) {
    console.error(problems.join('\n'));
    console.error(`\n${problems.length} problem(s); ${scenarios.length} scenarios, ${taggedCount} tagged.`);
    process.exit(1);
  }
  console.log(`Spec scenarios OK: ${scenarios.length} scenarios, ${taggedCount} tagged, the rest listed in ${rel(BASELINE)}.`);
}

main();
