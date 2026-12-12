## 1. Logic

- [x] 1.1 `scripts/specTests.ts` (pure): `parseScenarios(specText, capability, kind: 'main' | 'delta')` (requirement + scenario names; delta sections ADDED/MODIFIED/REMOVED), `mergeDeltas(main, deltas)`, `parseTags(fileText)` (`// spec:` lines, 2- or 3-part keys), `checkSpecTests({ scenarios, tags, baseline })` → `{ untested, staleBaseline, unknownTags, ambiguousTags }`, `scenarioMap`
- [x] 1.2 `tests/unit/specTests.test.ts`: each failure kind, the 3-part key for duplicate names, delta MODIFIED replacing a main scenario, REMOVED ignored, `# manual` baseline lines, whitespace normalisation

## 2. Command

- [x] 2.1 `scripts/check-spec-tests.ts`: read `openspec/specs/**/spec.md`, `openspec/changes/*/specs/**/spec.md` (not `archive/`), tags from `tests/**/*.ts` and `server/__tests__/**/*.ts`, the baseline; print failures with file:line; `--list` prints the map; `--write-baseline` only when the file is missing
- [x] 2.2 `package.json` `"check:spec-tests"`; generate `openspec/untested-scenarios.txt` once (expect ~539 lines minus any scenarios already tagged); commit it — generated 2026-12-12: 581 scenarios listed (more than ~539: Batches K/L and the five Batch M changes added scenarios), 4 tagged; commit is the user's
- [x] 2.3 `.github/workflows/ci.yml`: step `npm run check:spec-tests` after lint — step removed again 2026-12-11 (code review): add it in the commit that adds the list, with `SPEC_BASELINE_BASE` set to the push's previous commit and enough fetch depth — re-added 2026-12-12 after lint: checkout `fetch-depth: 0`, base = PR base sha or the push's `before` (all zeros on a new branch, and the first push's base has no list: both skip only the shrink check, checked locally with a zero sha)

## 3. Workflow

- [x] 3.1 CLAUDE.md: the tag convention, the command, the ratchet rule ("never add baseline lines"), and that `/opsx:apply` task lists end with tagging the change's scenarios; `IDEAS.md` Batch L P2.1 ✅ Done; CHANGELOG
- [x] 3.2 Tag this change's own four scenarios in `tests/unit/specTests.test.ts` (so the check passes with this change open)

## 4. Verify

- [x] 4.1 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/specTests.test.ts`, `npm run check:spec-tests`, `npm run check:spec-tests -- --list`, `npx eslint` on the new files, `npm run type-check` — 2026-12-12: specTests unit 14/14, check passes (585 scenarios, 4 tagged), `--list` maps the 4 tags, eslint and type-check clean
