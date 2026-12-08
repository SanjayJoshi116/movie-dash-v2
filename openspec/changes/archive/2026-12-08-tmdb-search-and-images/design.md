## Context

The search route (in `server/routes/tmdb.ts` after `split-catalogue-store`) does: `/search/person` → `results[0]` → `/person/:id/movie_credits` → dedupe `cast` → filter by title/year → sort by popularity → top 20. Stored posters are `https://image.tmdb.org/t/p/w500/<path>.jpg`. Three components inline an `<img>`; `PosterThumb` wraps the fallback pattern.

## Goals / Non-Goals

**Goals:** pick the right person; director search; fewer image bytes.
**Non-Goals:** searching writers/producers (only cast + director); paging past 20 results; changing stored `Poster URL`s or adding a `poster_path` column (the size is derived instead).

## Decisions

1. **Response shape is additive:** `{ results, people?, personId? }`. `people`/`personId` appear only for person searches, so existing clients keep working. `knownFor` = up to 3 titles from TMDB's `known_for`; `profileUrl` uses `w185` profile images (same image host, already allowed by the CSP).
2. **`personId` path skips nothing:** `/search/person` still runs, so the candidate list stays stable while switching. If `personId` isn't in the candidates, it is still honoured (one `movie_credits` call) and `people` is returned as found.
3. **Director filter:** `credits.crew.filter(c => c.job === 'Director')`, then the same dedupe/title/year/popularity pipeline (extract a shared `rankCredits(list, {query, year})`).
4. **Param naming:** accept `person` or `actor` (alias), `role` validated to `cast|director` (anything else → `400`). `personId` must be a positive integer, or it is ignored.
5. **Poster helper** `posterSrc(url, cssWidth)` → `{ src, srcSet }`. Sizes `[92,154,185,342,500,780]`, choosing the smallest ≥ width for 1× and ≥ 2·width for 2×. Regex `^https://image\.tmdb\.org/t/p/w\d+/` → replace the size; otherwise return `{ src: url }`. The fallback data URI is untouched. Unit-tested in `tests/unit/posterSize.test.ts`. The grid passes its rendered card width estimate (the column width at the current breakpoint, from the existing span table), and the drawer uses its fixed width.
6. **UI:** a role `Segmented` (Actor/Director) beside the person input, and a `role="status"` line "Showing films for X" plus candidate chips (`Tag` with a real `<button>`, like ActiveFilters chips). Choosing one calls search with `personId`, reusing the AbortController/`searchIdRef` flow.

## Risks / Trade-offs

- [TMDB size list changes] → The sizes come from TMDB's stable `/configuration` set; unknown sizes would only 404 the image, and the `onError` fallback shows the placeholder.
- [Grid width estimate imperfect] → It picks the next size up; at worst it loads `w342` where `w185` would do, still far below `w500`.
