## Why

The Movies search matches only when the **whole** typed text appears inside one field, so the way
most people type, "nolan 2010", "tom hanks drama" or "hindi 1995", finds nothing although each word
matches a field of the same film. And nothing on the page says how many movies match: the table's
pagination shows "1–10 of 42 movies", but not on phones, not to screen readers, and not while the
Filters drawer covers the list (full width on phones), so filtering is done blind (`IDEAS.md`
Batch G P1.1 and P1.3, reviewed 2026-12-10).

## What Changes

- The search splits its text into words and lists a movie only when **every** word appears in one
  of its searchable fields (each word may be part of a longer word, as today, so "2010" still matches
  the release year). Text in double quotes (`"star wars"`) is one word, matched as a phrase. Accent
  and case folding, trimming and the blank-search rule stay.
- The Movies page shows the result count, "42 of 1,989 movies" ("1,989 movies" with no search or
  filter), above the list, in a live region that screen readers announce politely when the count
  changes.
- The Filters drawer's Done button names the count: "Show 42 movies".
- The e2e helper `searchMatchCount` already calls the page's `matchesSearch`, so its expectations
  follow.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `movie-browsing`: multi-word search; the result count is shown and announced, also in the
  Filters drawer.

## Impact

- `src/utils/search.ts` (`matchesSearch`, a new `searchTokens`), `tests/unit/search.test.ts`.
- `src/pages/Movies.tsx` (count line, live region), `src/components/FiltersDrawer.tsx` (Done label,
  a `resultCount` prop), `src/components/ActiveFilters.tsx` or the toolbar area for placement.
- e2e: "Movies" search tests, "Movies Advanced Filters" (Done label), a count check. No server
  change, no new dependency.
- Lands after `movies-filter-facets` (both touch `Movies.tsx` and `FiltersDrawer.tsx`).
