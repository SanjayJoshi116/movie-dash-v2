## Context

`matchesSearch(movie, term)` (`src/utils/search.ts`) folds the term once per distinct term and
checks `haystack.includes(term)`, where the haystack is the movie's folded searchable fields joined by
a NUL separator (cached per movie in a `WeakMap`). `tests/helpers.ts`'s `searchMatchCount` and the
Movies page both call it; `isFiltersActive`, the chip and the address use the trimmed text, not
tokens. The Movies page filters with the debounced, trimmed search (`searchTerm`). Pagination shows
"1–10 of N movies" (table always, grid only from `sm` up). TopBar's refresh status is the existing
always-mounted `role="status"` pattern.

## Goals / Non-Goals

**Goals:**
- Multi-word AND search with phrases, no new cost per movie beyond one `includes` per word.
- One visible, announced count that is the same number Export CSV would write.

**Non-Goals:**
- Whole-word matching, field prefixes (`director:`), fuzzy matching and highlighting (removed on
  review 2026-12-10).
- Changing what the chip, `isFiltersActive` or the `q` parameter hold: they keep the trimmed text.

## Decisions

**1. Tokenizer: `searchTokens(term): string[]`, cached with the folded term.** Fold first, then scan:
a `"` opens a phrase that ends at the next `"`; outside phrases whitespace splits. An unpaired `"` is
dropped (its text is split normally). Empty tokens are dropped. `matchesSearch` returns `true` for no
tokens, else `tokens.every((t) => haystack.includes(t))`. Because the NUL separator can't appear in a
token, a phrase can't span two fields; separate words can match different fields.
*Alternative:* a regex per token. Rejected: `includes` is simpler and the term cache keeps it cheap.

**2. The count lives in `Movies.tsx`,** from `filteredMovies.length` and `movies.length`, formatted
with `toLocaleString('en-US')` (the app's numbers are en-US elsewhere). It sits between the chips row
and the list, as `<div role="status" aria-live="polite">` mounted whenever the page body renders;
only its text changes. "shown of total" uses `isFiltersActive({ ...filters, search: searchTerm })`,
the rule the export filename already uses, so the two never disagree while the search is
debouncing.

**3. The drawer gets `resultCount: number`** and labels Done "Show N movies" / "Show 1 movie". The
drawer edits apply immediately (no draft state), so the prop is the live result. No separate live
region in the drawer: the page's region already announces each change.

## Risks / Trade-offs

- [More matches than before for multi-word searches is a behaviour change] → every single-word
  search lists exactly what it listed before; only texts with spaces change, and those mostly
  matched nothing.
- [Titles searched with their inner spaces still match] → "the dark knight" is three words all in
  the title, so it still finds the film (and may also find films with those words spread over
  fields); quotes give the exact phrase.
- [Announcing on every filter change could be chatty] → polite, and the search is debounced; range
  sliders commit once on release.
