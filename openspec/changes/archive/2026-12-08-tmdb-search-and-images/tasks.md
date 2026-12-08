## 1. Server search

- [x] 1.1 Accept `person` (alias `actor`), `role` (`cast|director`, else 400) and `personId` params
- [x] 1.2 Return `people` (≤5: id, name, knownFor ≤3, department, profileUrl) and the selected `personId` for person searches
- [x] 1.3 Extract `rankCredits()` (dedupe, title/year filter, popularity sort) and use it for cast and director (`crew` with `job === 'Director'`)

## 2. Add Movie UI

- [x] 2.1 Actor/Director `Segmented` for the person field, sent as `role`
- [x] 2.2 "Showing films for X" status line plus candidate chips (real buttons); picking one re-searches with `personId`

## 3. Poster sizes

- [x] 3.1 Add `src/utils/posterSize.ts` (`posterSrc(url, width)` → `{ src, srcSet }`) with unit tests in `tests/unit/posterSize.test.ts`
- [x] 3.2 Use it in `PosterThumb`, `MovieCardGrid` (breakpoint width), `MovieDrawer` and Add Movie results; keep the `POSTER_FALLBACK` `onError` behaviour

## 4. Tests and docs

- [x] 4.1 Server tests: people list, `personId` selection, director role, invalid role 400, `actor` alias still works
- [x] 4.2 E2E (mocked TMDB routes): candidate chip switches person; director toggle sends `role=director`; poster `src` is not `w500` for thumbnails
- [x] 4.3 Update CLAUDE.md (AddMovieModal, poster helper note next to `POSTER_FALLBACK`)
- [x] 4.4 Run lint and tests (when the user allows test runs)
