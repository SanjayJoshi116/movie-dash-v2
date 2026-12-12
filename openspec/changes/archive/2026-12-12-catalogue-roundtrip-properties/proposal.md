## Why

Every catalogue-format test uses a hand-picked value (`'+1'`, a tab before `=`, a comma in a
name). The bugs this layer has had (B147 commas inside names, B181, the BOM escape mangled by
editing tools, blank header cells) were each one odd input nobody had listed. Since
`retire-python-tools` the web app is the only writer, so every CSV rule lives in one place
(`server/catalogueStore.ts` + `src/utils/csvEscape.ts`) and one set of generated round-trip
properties can cover all of it (IDEAS.md Batch L P1.1, with P2.2's fixture builder; decided
2026-12-11: an in-house seeded generator, no `fast-check`).

## What Changes

- **Fixture builder** in `server/__tests__/helpers.ts`: `csvFile({ bom, eol, header, rows,
  trailingNewline })` and `row(overrides)` with defaults. `FIXTURES` stays; inline CSV strings move
  to the builder only when their test is touched.
- **Seeded generator** (`server/__tests__/generate.ts`): a small PRNG (mulberry32) and value
  generators mixing `, " \n \r \t = + - @ '`, a BOM character, emoji, right-to-left text, blank and
  whitespace-only values and long values; a whole-file generator varying BOM, CRLF/LF and the
  trailing newline.
- **Property tests** (`server/__tests__/roundtrip.test.ts`), each over N seeded cases:
  1. a value written through the store (`append`, `rewrite`) loads back as written — except the
     documented changes (names in list columns: comma → space; `Language` trimmed and lower-cased;
     a legacy exact `N/A` → empty; surrounding whitespace trimmed where the loader trims);
  2. load → rewrite → load gives the same rows, and rewriting a file the app wrote is byte-identical
     (BOM and line endings kept);
  3. every stored cell that starts with a formula character is escaped exactly once.
- A failure prints the seed and the failing value, so it can be pasted into a fixed regression
  test. `MOVIE_DASH_SEED` replays one seed; the default seeds are fixed, so CI is deterministic.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `dev-quality-gates`: a new requirement that the catalogue file format is tested on generated
  values, reproducibly, with the failing seed reported.

## Impact

- Tests only: `server/__tests__/helpers.ts`, new `generate.ts`, new `roundtrip.test.ts`
  (`server/tsconfig.test.json` already type-checks `server/__tests__`).
- No production code changes unless a property finds a bug — then the bug gets the next B-ID and
  its fix lands in this change with a fixed regression case.
- Runtime: the case count is chosen so the file stays under ~5 s locally.
- Docs: CLAUDE.md (testing section: the builder, the generator, `MOVIE_DASH_SEED`), `IDEAS.md`
  Batch L P1.1, CHANGELOG.
- Goes before `catalogue-concurrency-model`, which reuses the PRNG and builder.
