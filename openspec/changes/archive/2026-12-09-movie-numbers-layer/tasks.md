## 1. Helper

- [x] 1.1 `src/utils/movieNumbers.ts`: `MovieNumbers` type and cached `movieNumbers(movie)` per design 1; `parseVote`/`parseRevenue` share its rule functions (design 4)
- [x] 1.2 `tests/unit/movieNumbers.test.ts`: per-field cases (blank, `0`, negative, decimals, `$1,234`, unparseable, `1970-01-01` → `0`), the cache returns the same object for the same row and a new one for a new row

## 2. Sweep (behaviour-preserving, design 3)

- [x] 2.1 Movies views: `MovieCardGrid` (sort + card), `MovieTable` sorters, `MovieDrawer`, `Movies.tsx` filter loop (runtime now `parseFloat`, design 2)
- [x] 2.2 Dashboard: runtimes, Most Popular, Recent Releases date sort
- [x] 2.3 Stats: `Stats.tsx`, Overview, Explore, Ratings, Runtime, BoxOffice, People tabs, `TopNExplorer`
- [x] 2.4 Utils: `filterSpans.ts` (runtime `parseFloat`), `statsHelpers.ts` (`ratingPool` vote count, averages)

## 3. Check and docs

- [x] 3.1 Grep: no `parseInt(`/`parseFloat(`/`Date.parse(`/`new Date(` on a catalogue field outside `movieNumbers.ts`/`statsHelpers.ts` (label/average parses excluded, design 5)
- [x] 3.2 CLAUDE.md: `movieNumbers` in the `statsHelpers`/unknown-value notes ("read numbers through `movieNumbers()`"); IDEAS.md Batch E P2.2 status (and Batch K's pointer)
- [x] 3.3 `npm run lint`, `npm run type-check`, `npm run test:unit`, `npm run test:e2e` (when the user allows test runs) — e2e unchanged is the regression check — ✅ CI green on 6804e8d (2026-12-09)
