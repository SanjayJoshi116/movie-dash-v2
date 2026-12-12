import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addedBaselineKeys, baselineText, checkSpecTests, mergeDeltas, normalize, parseBaseline, parseRenames, parseScenarios, parseTags,
  scenarioMap,
} from '../../scripts/specTests';

// Tag lines inside fixture text are built from this, so the check never reads them as this file's own tags.
const TAG = `// ${'spec'}:`;

const MAIN = `# Movies

## Requirements

### Requirement: Search
Text.

#### Scenario: Empty search
- **WHEN** nothing is typed

#### Scenario:   Two   words
- **WHEN** two words are typed

### Requirement: Filters

#### Scenario: Empty search
- **WHEN** the same name under another requirement

\`\`\`md
#### Scenario: Inside a code block
\`\`\`
`;

const DELTA = `## ADDED Requirements

### Requirement: Sorting

#### Scenario: Unknowns last

## MODIFIED Requirements

### Requirement: Search

#### Scenario: Phrase search

## REMOVED Requirements

### Requirement: Filters

#### Scenario: Gone soon
`;

const main = parseScenarios(MAIN, 'movie-browsing', 'specs/movie-browsing/spec.md', 'main');
const deltas = parseScenarios(DELTA, 'movie-browsing', 'changes/x/specs/movie-browsing/spec.md', 'delta');

const tags = (text: string, file = 'tests/x.test.ts') => parseTags(text, file);

test('parseScenarios reads requirement and scenario names, normalising whitespace and skipping code blocks', () => {
  assert.deepEqual(main.map((s) => [s.requirement, s.name, s.line]), [
    ['Search', 'Empty search', 8],
    ['Search', 'Two words', 11],
    ['Filters', 'Empty search', 16],
  ]);
  assert.equal(normalize('  a \t b\n c '), 'a b c');
});

test('delta specs: ADDED joins, MODIFIED replaces the requirement, REMOVED adds nothing', () => {
  assert.deepEqual(deltas.map((d) => [d.section, d.name]), [['ADDED', 'Unknowns last'], ['MODIFIED', 'Phrase search'], ['REMOVED', 'Gone soon']]);
  const merged = mergeDeltas(main, deltas);
  assert.deepEqual(merged.map((s) => `${s.requirement}/${s.name}`), ['Filters/Empty search', 'Sorting/Unknowns last', 'Search/Phrase search']);
});

test('a scenario with neither a tag nor a baseline line is untested', () => {
  const report = checkSpecTests({ scenarios: main, tags: [], baseline: ['movie-browsing | Two words'] });
  assert.deepEqual(report.untested.map((u) => [u.key, u.line]), [
    ['movie-browsing | Search | Empty search', 8],
    ['movie-browsing | Filters | Empty search', 16],
  ]);
});

test('a shared scenario name needs the three-part key; the two-part tag is ambiguous', () => {
  const report = checkSpecTests({
    scenarios: main,
    tags: tags(`${TAG} movie-browsing | Empty search\n  ${TAG} movie-browsing | Filters | Empty search`),
    baseline: ['movie-browsing | Search | Empty search', 'movie-browsing | Two words'],
  });
  assert.deepEqual(report.ambiguousTags.map((t) => [t.key, t.line]), [['movie-browsing | Empty search', 1]]);
  assert.deepEqual(report.untested, []);
  assert.deepEqual(report.unknownTags, []);
});

test('a baseline line goes stale when its scenario is tagged or no longer exists', () => {
  const report = checkSpecTests({
    scenarios: main,
    tags: tags(`${TAG}  movie-browsing |  Two   words `),
    baseline: ['movie-browsing | Two words', 'movie-browsing | Search | Empty search', 'movie-browsing | Filters | Empty search', 'movie-browsing | Renamed away'],
  });
  assert.deepEqual(report.staleBaseline, [
    { key: 'movie-browsing | Two words', reason: 'tagged' },
    { key: 'movie-browsing | Renamed away', reason: 'unknown' },
  ]);
  assert.deepEqual(report.untested, []);
});

test('a tag naming no scenario (typo, renamed, wrong capability, too many parts) is reported with its place', () => {
  const report = checkSpecTests({
    scenarios: main,
    tags: tags(`const a = 1;\n${TAG} movie-browsing | Two word\n${TAG} accessible-ui | Two words\n${TAG} a | b | c | d`, 'tests/y.spec.ts'),
    baseline: parseBaseline('movie-browsing | Two words\nmovie-browsing | Search | Empty search\nmovie-browsing | Filters | Empty search'),
  });
  assert.deepEqual(report.unknownTags.map((t) => [t.key, t.file, t.line]), [
    ['movie-browsing | Two word', 'tests/y.spec.ts', 2],
    ['accessible-ui | Two words', 'tests/y.spec.ts', 3],
    ['a | b | c | d', 'tests/y.spec.ts', 4],
  ]);
});

test('baseline lines: comments and blanks skipped, a trailing "# manual" note allowed', () => {
  assert.deepEqual(parseBaseline('# header\n\nmovie-browsing | Two words  # manual\r\n  movie-browsing | Search | Empty search\n'), [
    'movie-browsing | Two words',
    'movie-browsing | Search | Empty search',
  ]);
});

test('baseline lines: a " #" inside a scenario name is part of the key, not a note', () => {
  assert.deepEqual(parseBaseline('movie-browsing | Row #2 is selected\nmovie-browsing | Row #3 # manual\n'), [
    'movie-browsing | Row #2 is selected',
    'movie-browsing | Row #3',
  ]);
});

test('addedBaselineKeys: the list may only shrink; deleting lines is fine, adding one is reported', () => {
  const committed = ['cap | A', 'cap | B'];
  assert.deepEqual(addedBaselineKeys(['cap | A'], committed), []);
  assert.deepEqual(addedBaselineKeys(['cap | A', 'cap | B', 'cap | New'], committed), ['cap | New']);
});

test('a RENAMED requirement moves its main scenarios; a MODIFIED one under the new name replaces them', () => {
  const mainSpec = '## Requirements\n\n### Requirement: Old name\n\n#### Scenario: Kept\n\n#### Scenario: Dropped\n';
  const deltaSpec = [
    '## RENAMED Requirements', '', '- FROM: `### Requirement: Old name`', '- TO: `### Requirement: New name`', '',
    '## MODIFIED Requirements', '', '### Requirement: New name', '', '#### Scenario: Kept', '', '#### Scenario: Added',
  ].join('\n');
  const renames = parseRenames(deltaSpec, 'cap');
  assert.deepEqual(renames, [{ capability: 'cap', from: 'Old name', to: 'New name' }]);
  const merged = mergeDeltas(
    parseScenarios(mainSpec, 'cap', 'm.md', 'main'),
    parseScenarios(deltaSpec, 'cap', 'd.md', 'delta'),
    renames,
  );
  assert.deepEqual(merged.map((s) => `${s.requirement}/${s.name}`), ['New name/Kept', 'New name/Added']);
  // One copy each, so a two-part tag is not ambiguous.
  const report = checkSpecTests({ scenarios: merged, tags: tags(`${TAG} cap | Kept`), baseline: ['cap | Added'] });
  assert.deepEqual([report.ambiguousTags, report.untested, report.taggedCount], [[], [], 1]);
});

test('a RENAMED requirement alone keeps its scenarios under the new name', () => {
  const merged = mergeDeltas(
    parseScenarios('## Requirements\n\n### Requirement: A\n\n#### Scenario: S\n', 'cap', 'm.md', 'main'),
    [],
    [{ capability: 'cap', from: 'A', to: 'B' }],
  );
  assert.deepEqual(merged.map((s) => `${s.requirement}/${s.name}`), ['B/S']);
});

test('baselineText lists every untagged scenario once, sorted, by its canonical key', () => {
  const text = baselineText(main, tags(`${TAG} movie-browsing | Two words`));
  assert.deepEqual(parseBaseline(text), ['movie-browsing | Filters | Empty search', 'movie-browsing | Search | Empty search']);
  assert.ok(text.startsWith('#'));
});

test('scenarioMap lists each tagged scenario with the files naming it', () => {
  const all = [
    ...tags(`${TAG} movie-browsing | Two words`, 'tests/b.spec.ts'),
    ...tags(`${TAG} movie-browsing | Two words\n${TAG} movie-browsing | Filters | Empty search`, 'tests/a.test.ts'),
    ...tags(`${TAG} movie-browsing | Two words`, 'tests/a.test.ts'),
  ];
  assert.deepEqual([...scenarioMap(main, all)], [
    ['movie-browsing | Filters | Empty search', ['tests/a.test.ts']],
    ['movie-browsing | Two words', ['tests/a.test.ts', 'tests/b.spec.ts']],
  ]);
});

// The change's own scenarios (dev-quality-gates), proved by the cases above.
// spec: dev-quality-gates | A new scenario without a test
// spec: dev-quality-gates | A listed scenario gets a test
// spec: dev-quality-gates | A renamed scenario
// spec: dev-quality-gates | Which tests to run
test('the four dev-quality-gates scenarios map onto the checks above', () => {
  const delta = parseScenarios('## ADDED Requirements\n\n### Requirement: R\n\n#### Scenario: New one\n', 'cap', 'd.md', 'delta');
  const merged = mergeDeltas([], delta);
  // A new scenario without a test.
  assert.deepEqual(checkSpecTests({ scenarios: merged, tags: [], baseline: [] }).untested.map((u) => u.key), ['cap | New one']);
  // A listed scenario gets a test.
  const tagged = tags(`${TAG} cap | New one`);
  assert.deepEqual(checkSpecTests({ scenarios: merged, tags: tagged, baseline: ['cap | New one'] }).staleBaseline, [{ key: 'cap | New one', reason: 'tagged' }]);
  // A renamed scenario.
  const renamed = mergeDeltas([], parseScenarios('## MODIFIED Requirements\n\n### Requirement: R\n\n#### Scenario: Newer name\n', 'cap', 'd.md', 'delta'));
  assert.deepEqual(checkSpecTests({ scenarios: renamed, tags: tagged, baseline: ['cap | Newer name'] }).unknownTags.map((t) => t.key), ['cap | New one']);
  // Which tests to run.
  assert.deepEqual([...scenarioMap(merged, tagged)], [['cap | New one', ['tests/x.test.ts']]]);
});
