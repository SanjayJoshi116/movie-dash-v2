## 1. Shared seeded helpers

- [x] 1.1 New `tests/seeded.ts` (`Rand`, `mulberry32`, `seeds`, `seedLabel`, `int`, `pick`, moved unchanged); `server/__tests__/generate.ts` imports and re-exports them
- [x] 1.2 `npm run type-check:server` and `npx tsx --test server/__tests__/roundtrip.test.ts` still pass (same seeds, same cases)

## 2. Generator and properties

- [x] 2.1 New `tests/unit/filterPipeline.test.ts`: row generator (via `movie()`), `FilterState` generator from `LIST_FACETS`/`RANGE_FACETS` (design 2), `expectedAfterAddress` (design 3)
- [x] 2.2 Property 1: address round trip through `filtersToSearch` → `filtersFromAddress`
- [x] 2.3 Property 2: chips ↔ active parts, `isFiltersActive`, removing each chip removes only it
- [x] 2.4 Property 3: a range from the lowest to the highest known value = no range minus unknowns, for each range facet
- [x] 2.5 Property 4: `mergeDrilldown` never widens (design 4), with generated scopes and presets
- [x] 2.6 Failure messages carry `seedLabel` + the state as JSON; mutation check (temporarily skip the `lang` lower-casing on read, or let `mergeDrilldown` keep the preset alone on a single-valued facet), confirm a seeded failure, revert

## 3. Records

- [x] 3.1 Any bug found: next B-ID in `BUG_BACKLOG.md`, fixed here with a fixed regression case
- [x] 3.2 CLAUDE.md (unit tests list; `tests/seeded.ts` shared by both generators), README unit paragraph, features.txt, `IDEAS.md` Batch M P3.1 ✅ Done, CHANGELOG
- [x] 3.3 Tag this change's scenarios with `// spec: dev-quality-gates | <Scenario>` in `filterPipeline.test.ts`

## 4. Verify

- [x] 4.1 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/filterPipeline.test.ts` (twice: same cases), one `MOVIE_DASH_SEED` replay, `npx tsx --test server/__tests__/roundtrip.test.ts`, `npm run type-check`, `npm run type-check:server`, `npx eslint tests/seeded.ts tests/unit/filterPipeline.test.ts server/__tests__/generate.ts`
