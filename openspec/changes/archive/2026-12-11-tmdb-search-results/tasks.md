## 1. Server

- [x] 1.1 `server/routes/tmdb.ts`: result mapping adds `overview` (300-char cut), `voteAverage` (vote_count > 0), `originalTitle` (when different), shared by title, person and lookup paths
- [x] 1.2 `server/routes/tmdb.ts`: `tmdbId` / `imdbId` lookup (validation → 400, `/movie/{id}` 404 → empty, `/find` `movie_results`, `lookup` in the reply, person/year ignored)
- [x] 1.3 `server/__tests__`: new fields present/absent, overview cut, both lookups, invalid ids 400, TMDB 404 → empty, `/find` with no movie results, 502 on failure

## 2. Dialog

- [x] 2.1 `src/utils/tmdbLink.ts` + `tests/unit/tmdbLink.test.ts`: TMDB/IMDb URLs (with slugs, query strings, `www`/mobile hosts), bare `tt` ids, bare numbers and titles → null, other hosts → null
- [x] 2.2 `src/components/AddMovieModal.tsx`: send `tmdbId`/`imdbId` for a parsed link; "Looked up by link" line; results show overview (2-line clamp), vote and original title
- [x] 2.3 `AddMovieModal`: Movie name `aria-label`, error `Alert` id + `aria-describedby`, status announcements for result counts and imports
- [x] 2.4 `AddMovieModal`: "View" next to "Added" (implemented together with `movie-drawer-navigation`, which must be archived first or with it)

## 3. Tests and docs

- [x] 3.1 `tests/app.spec.ts` (Movies Add & Delete): mocked results show overview/vote/original title; pasting a TMDB link sends `tmdbId` and shows one result; `1917` still sends `query`; status text after search and import; View opens the drawer
- [x] 3.2 `tests/a11y.spec.ts`: the Add Movie dialog scan with mocked results (both themes)
- [x] 3.3 CLAUDE.md (AddMovieModal paragraph, search API params), `IDEAS.md` Batch H P2.5 / P1.3 (Add Movie part) marked done, `BUG_BACKLOG.md` §6 row for `tmdbLink.ts`, CHANGELOG entry
- [x] 3.4 Narrowed runs (wait for the go-ahead): `npx tsx --test server/__tests__/<search test file>.test.ts tests/unit/tmdbLink.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npm run type-check:server`, `npx playwright test --grep "Movies Add & Delete"`, `npx playwright test tests/a11y.spec.ts --grep "add-movie"`
