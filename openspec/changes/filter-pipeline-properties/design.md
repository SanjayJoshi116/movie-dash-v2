## Context

Pure modules: `src/utils/filterUrl.ts` (`filtersToSearch`, `filtersFromSearch`),
`src/hooks/usePersistedFilters.ts` (`filtersFromAddress` = parse + merge over defaults + sanitize;
`sanitizeFilters`), `src/utils/filterMovies.ts` (an active range excludes unknown values),
`src/utils/filterChips.ts` (one chip per search, list value and range; `withListValues` drops "all"
mode with the last value), `src/utils/drilldownScope.ts` (`mergeDrilldown` → `ok` | `empty` |
`inexpressible`), facets declared once in `filterFacets.ts`. Unit tests build rows with `movie()`
(`tests/unit/fixtures.ts`). The Batch L generator (`server/__tests__/generate.ts`) imports server
code, so a unit test can't import it whole.

## Goals / Non-Goals

**Goals:** four properties over the real functions; deterministic; replayable; under ~2 s.

**Non-goals:** shrinking; generating addresses as raw strings (the parser's invalid-input handling
has example tests); the React page logic (render-phase clamps, debounce) — e2e covers it; sort and
`movie=` parameters (not filters).

## Decisions

1. **Move only the PRNG to `tests/seeded.ts`.** `mulberry32`, `seeds`, `seedLabel`, `int`, `pick`
   and the `Rand` type have no server imports; `generate.ts` imports and re-exports them so its
   callers don't change. *Alternative:* copy them into the unit test — rejected, two `MOVIE_DASH_SEED`
   rules would drift.
2. **Generate valid states, then sanitize.** The generator builds `FilterState`s from the facet
   declarations (`LIST_FACETS` values drawn from the generated rows plus odd names: commas, accents,
   quotes, leading/trailing spaces; ranges from the rows' known values, sometimes one-sided or
   outside the data; search from words and quoted phrases), then runs `sanitizeFilters` so every
   property starts from a state the app could hold.
3. **The expected normalisations are written once** (`expectedAfterAddress`): no-word search → `''`,
   "all" dropped without a selection, `lang` trimmed and lower-cased, values de-duplicated in order.
   A failing case that reveals a rule the app *should* have goes into the spec and CLAUDE.md first,
   then into this function — never silently (the round-trip change's rule).
4. **Property 4 compares results, not filter shapes.** For an `ok` merge, `filterMovies(rows, merged)`
   ⊆ `filterMovies(rows, scope)` ∩ rows matching the preset alone; for `empty`, that intersection is
   empty; `inexpressible` makes no claim (Stats explains it to the user instead).
5. **Seeds:** `seeds(30)` × ~40 rows per case keeps the file fast; `MOVIE_DASH_SEED` replays one.

## Risks / Trade-offs

- [A property finds a real mismatch] → wanted; next B-ID, fixed here with a fixed regression case,
  CHANGELOG entry.
- [The generator only produces what it was taught] → its alphabet reuses the round-trip generator's
  odd pieces for names (commas, accents, quotes, emoji), and ranges deliberately include bounds
  outside the data and one-value spans.
