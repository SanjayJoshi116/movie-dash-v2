## Context

`MovieDrawer` (lazy chunk, 50 kB gzip budget) renders a fixed `Descriptions` list from `Movie` fields. Rows reach the client through `normalizeMovie()`, which turns every `CATALOGUE_COLUMNS` key into a string and keeps extra keys as they came, so the imported columns (`EXTRA_COLUMNS` in `server/tmdbRow.ts`) and any hand-added ones are already on the row object, untyped. Numbers go through `movieNumbers()` (`revenue`/`budget` are `null` when ≤ 0 or unparseable). Comma lists go through `splitNames()`. The drawer is also opened from the Dashboard.

## Goals / Non-Goals

**Goals:** show every stored field, grouped and readable at 480 px; links that can't be abused by a hand-edited cell; one place that knows which columns are "known".

**Non-Goals:** editing fields (dropped on review), drill-down from fields (`movie-drawer-navigation`), derived money figures (decided: raw only), new table columns (P2.6 dropped).

## Decisions

1. **Column lists live in `src/types/movie.ts`.** Move `EXTRA_COLUMNS` (and `KEYWORDS_COLUMN`, `DATE_ADDED_COLUMN` names) there as plain string constants; `server/tmdbRow.ts` re-exports them so server code and tests keep their imports. "Other fields" = row keys not in `CATALOGUE_COLUMNS`, not in the extras, not `Date Added`, with a non-blank trimmed value, in the row's key order (the file's column order). *Alternative:* a drawer-local list — rejected, it would drift from the import.
2. **A pure `movieDetails(movie)` helper** (`src/utils/movieDetails.ts`) returns the sections (`{ title, items: { label, value | tags | link } [] }`) with blanks dropped, plus `movieLinks(movie)` → `{ tmdb?, imdb?, trailer? }`. Pure so the rules (blank dropping, original-title rule, link patterns, other-fields) are unit-tested without a browser; the drawer only renders. Sections: *Story* (Tagline, Overview, Original Title, Collection), *People* (Director, Writer, Music Director, Actors/Actresses), *Facts* (Genres, Keywords, Certification, Spoken Languages, Production Company, Country, Streaming (IN), Added), *Numbers* (Vote, Popularity, Revenue, Budget, Movie ID), *Other fields*.
3. **Link patterns are allow-lists, built from parts.** TMDB: `/^\d+$/` id → `https://www.themoviedb.org/movie/<id>`; IMDb: `/^tt\d{1,10}$/` → `https://www.imdb.com/title/<id>/`; trailer: parse with `URL`, require `https:` + host `www.youtube.com` + path `/watch` + a `v` matching `/^[\w-]{1,20}$/`, then rebuild the URL from that key (never echo the stored string). Rendered as antd `Button type="link" href target="_blank" rel="noopener noreferrer"` with visible text and an `aria-label` that contains it ("TMDB (opens in a new tab)"). Navigations need no CSP change.
4. **Overview** uses antd `Typography.Paragraph ellipsis={{ rows: 4, expandable: true }}` (already in the drawer's antd closure via `Typography`), so long overviews don't push the facts below the fold.
5. **Money**: `formatRevenue(n)` only for known values (`movieNumbers().revenue/budget !== null`), else "Unknown" — the single-movie rule from CLAUDE.md; Revenue/Budget rows always shown (Unknown is information), the other new rows only when non-blank.
6. **Glass drawer styles**: `glassDrawerStyles()` returns the `styles` object (header/body/mask) using CSS variables; the per-theme rgba pairs move into `index.css` as `--drawer-header-bg` / `--drawer-body-bg` (plus the label/content cell backgrounds the movie drawer uses). No `isDark` branch left in either drawer; `themeTokens.test.ts` unaffected (not text colours). Title colour → `var(--text-primary)`.

## Risks / Trade-offs

- [Long drawer on phones] → sections + clamped overview; blank rows dropped. Checked at 375 px in the mobile e2e test.
- [Hand-added column named like an antd-sensitive string] → values are rendered as text only, never HTML or href.
- [Chunk size] → no new dependency; `check:bundle` route budget for `MovieDrawer` is re-checked.
- [e2e template rows lack extended columns] → tests mock rows with `mockMovies()` that carry them.
