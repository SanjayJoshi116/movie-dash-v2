## Context

Writers: `appendRow` (import, restore) and `rewriteFile` (delete, bulk delete, refresh) in
`server/catalogueStore.ts`, through `toCsvLine` → `escapeCsvField`/`sanitizeCsvValue`. Reader:
`loadCatalogue` (csv-parser, BOM strip, blank headers → null, `normalizeStoredValue`,
`unsanitizeCsvValue`). File format detection (`detectFileFormat`) keeps BOM and EOL on rewrite.
`createCatalogueStore` is testable without HTTP (`catalogueStore.test.ts` does so).

## Goals / Non-Goals

**Goals:** properties over the store's real read/write path; deterministic; replayable; fast.

**Non-Goals:** shrinking (a printed seed + value is enough at this size); fuzzing the HTTP layer or
TMDB parsing; replacing existing example tests; a property-testing dependency.

## Decisions

1. **Test through `createCatalogueStore`, not HTTP.** The properties are about the file; HTTP adds
   only JSON encoding, which can't change a string. Import's `joinNames` rule is tested as a pure
   function on generated name lists (`joinNames` → split gives the cleaned names).
2. **mulberry32 + fixed seed list.** 32-bit, ~6 lines, good enough for test inputs. Default: seeds
   `1..N` (N tuned to keep the file under ~5 s, about 200 rows per property); `MOVIE_DASH_SEED=<n>`
   runs only that seed. *Alternative:* `fast-check` — shrinking is nice, but it is a new dev
   dependency for a ~60-line need (decided against on 2026-12-11).
3. **Expected value = documented normalisation, written once.** `expectedAfterLoad(column, value)`
   in the test file encodes the known rules (trim, `Language` lower-case, `N/A` → `''`, list columns
   comma → space via `cleanName`). If a property fails on a rule that *should* exist, the rule goes
   into the spec/CLAUDE.md first, then into this function — never silently.
4. **Byte-identity only for files the app wrote.** A hand-written file may quote differently
   (e.g. quoting a field that needs none); the property is "write(load(x)) is a fixed point":
   rewrite once, then rewriting again is byte-identical — plus identical when the input was produced
   by the app's own writer.
5. **Generator alphabet** includes a lone `\r`, `\r\n` inside a value, a leading `'` followed by a
   formula character (the escaped-already case), U+FEFF inside a value (not only at file start),
   surrogate-pair emoji, RTL marks, and a 2,000-character value.

## Risks / Trade-offs

- [A property finds a real bug mid-change] → expected and wanted; log it as the next B-ID, fix it
  here with a fixed regression case, note it in CHANGELOG.
- [Flaky due to temp-dir file I/O on Windows] → each case writes its own file in the test's temp dir;
  no timers.
- [The U+FEFF gotcha] → the generator builds it with `String.fromCharCode(0xfeff)`, never an escape
  sequence typed into source (CLAUDE.md known gotcha).
