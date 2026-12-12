## 1. Builder and generator

- [x] 1.1 `server/__tests__/helpers.ts`: `csvFile({ bom, eol, header, rows, trailingNewline })` and `row(overrides)` (defaults = today's `csvRow`); keep `FIXTURES`, `csvRow`, `HEADER`
- [x] 1.2 New `server/__tests__/generate.ts`: `mulberry32(seed)`, `seeds()` (fixed list, or only `MOVIE_DASH_SEED`), value generators (alphabet in design.md 5; U+FEFF built with `String.fromCharCode`), `genRow`, `genFile`

## 2. Properties

- [x] 2.1 New `server/__tests__/roundtrip.test.ts`: append → load returns `expectedAfterLoad` for every column (property 1)
- [x] 2.2 Rewrite → load → rewrite is a fixed point; app-written files byte-identical, BOM and EOL kept (property 2)
- [x] 2.3 Every stored cell starting with a formula character carries exactly one escape, and unescapes to the value (property 3)
- [x] 2.4 `joinNames` on generated name lists: splitting the result gives the cleaned names, in order
- [x] 2.5 Failure messages include seed, column and the JSON-escaped value; a mutation check (temporarily break `escapeCsvField`'s CR handling) shows a failure with a replayable seed, then revert — done 2026-12-12: dropping `\r` from the quoting regex failed seeds 4 and 34 with seed, column and escaped value; reverted

## 3. Records

- [x] 3.1 Any bug found: next B-ID in `BUG_BACKLOG.md`, fixed here with a fixed regression case — none found
- [x] 3.2 CLAUDE.md testing section (builder, generator, `MOVIE_DASH_SEED`; grep `uFEFF` after editing helpers), `IDEAS.md` Batch L P1.1 ✅ Done, CHANGELOG

## 4. Verify

- [x] 4.1 Narrowed runs (wait for the go-ahead): `npx tsx --test server/__tests__/roundtrip.test.ts` (twice: same cases), `MOVIE_DASH_SEED=<n>` replay, `npm run type-check:server`, `npx eslint server/__tests__/helpers.ts server/__tests__/generate.ts server/__tests__/roundtrip.test.ts`, `grep -n uFEFF server/__tests__/helpers.ts`
