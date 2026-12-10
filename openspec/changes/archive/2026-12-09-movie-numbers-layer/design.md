## Context

Rows are `Movie` objects with string fields (`normalizeMovie`). A refetch creates new objects, so anything cached per object is naturally invalidated on data change. `foldForSearch` already caches per row in a `WeakMap`. Existing rule helpers: `parseVote(raw)` (`null` for missing/NaN/≤ 0) and `parseRevenue(val)` (strips `$`, commas, spaces; `0` for missing/NaN) in `statsHelpers.ts`.

## Goals / Non-Goals

**Goals:** one parse per row and field; one definition of "known"; identical output on screen.

**Non-Goals:** changing how unknowns sort (Batch H P1.2); a typed `Date` layer (Batch K P2.3); parsing on the server.

## Decisions

**1. Shape.** `movieNumbers(movie): MovieNumbers` (frozen object):

| Field | Source | Unknown (`null`) when |
|---|---|---|
| `year` | `parseInt(Release Year)` | NaN |
| `vote` | `parseFloat(Vote Average)` | NaN or ≤ 0 (= `parseVote`) |
| `voteCount` | `parseInt(Vote Count)` | NaN (0 is a known count) |
| `runtime` | `parseFloat(Runtime)` | NaN or ≤ 0 |
| `revenue` / `budget` | `parseRevenue` rule | ≤ 0 or unparseable |
| `popularity` | `parseFloat(Popularity Score)` | NaN |
| `releaseTime` | `Date.parse(Release Date)` | NaN (0 = a real 1970 date) |

Alternative: computing these in `normalizeMovie` and storing them on the row — mixes parsed numbers into the object the export writes and the type the server shares.

**2. Runtime read with `parseFloat` everywhere.** The two `parseInt` sites (`Movies.tsx` filter, `filterSpans.ts`) switch; catalogue runtimes are whole minutes, so results don't change. Review follow-up: `movieNumbers` floors it (`Math.floor(parseFloat)`), so a hand-edited fractional runtime (59.5) lands in the same whole minute for the "< 60 min" bucket and its inclusive `runtime=0-59` drill-down.

**3. Call-site translation keeps behaviour.** `parseFloat(x) || 0` in a sorter becomes `n.field ?? 0`. These differ only for negative stored values (a negative vote/runtime now sorts as 0 instead of below it): TMDB never stores negatives, and they are unknown by the project's rules anyway. Every other site maps one-to-one (`isNaN(r) || r <= 0` → `r === null`).

**4. Wrappers stay.** `parseVote(raw)` and `parseRevenue(val)` keep their signatures (unit tests and e2e bucket helpers import them); `movieNumbers` calls the same rule functions so there is still one definition.

**5. Not in scope of the sweep:** parses of chart *labels* (`parseInt(labels[i])`), of computed averages (`parseFloat(v.toFixed(2))`) and of filter/URL input. Only reads of catalogue fields move.

## Risks / Trade-offs

- [A missed site keeps its own parse] → task 3.1 greps for `parseInt(`/`parseFloat(`/`Date.parse(` on a catalogue field name after the sweep; the list must be empty outside `movieNumbers.ts`/`statsHelpers.ts`.
- [`WeakMap` lookups in hot sort comparators] → one map lookup per comparison on ~2,000 rows is cheaper than the `parseFloat` it replaces.
- [Wide diff over many files conflicts with other open work] → mechanical; land it when no other change is mid-flight in those files.
