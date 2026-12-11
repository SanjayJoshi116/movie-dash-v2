## Context

`Movies.tsx` holds `selectedMovie` in state; `MovieDrawer` already renders the catalogue's current copy by id. The page writes its address with a REPLACE effect from one builder (`moviesSearch(filters, search, sort)` after `movies-sort-model`) and applies foreign addresses render-phase (`prevAddress`). `displayedRef` holds the on-screen order (all pages). `useDrillDown()` pushes `/movies?…`. The Dashboard lazy-loads the same drawer with local state.

## Goals / Non-Goals

**Goals:** address-driven drawer on Movies, Back closes, links for new tabs, drill-down buttons everywhere the drawer appears, Previous/Next.

**Non-Goals:** a `/movies/:id` route (decided: query parameter); address for the Dashboard drawer; links from Stats charts (I1 P1.4 / I2 can target `?movie=` later); prefetching neighbours' posters.

## Decisions

1. **The address is the source of truth.** `movieId = new URLSearchParams(location.search).get('movie')`; the drawer's movie = `movies.find(id)` (memoised map). Open = `navigate({ search: moviesSearch(…, id) }, { state: { movieOpened: true } })` (PUSH). Close = `location.state?.movieOpened ? navigate(-1) : navigate({ search: without movie }, { replace: true })`. Step = REPLACE keeping `state`. No `selectedMovie` state left, so Back/Forward/reload need no extra code. *Alternative:* keep state and mirror it into the address — two sources, the `prevAddress` dance twice; rejected.
2. **`movie` in the builder.** `moviesSearch(filters, search, sort, movieId?)` appends `movie` last; the sync effect passes the current id so filter/sort REPLACEs keep it. `filtersFromSearch` ignores it (not a filter), so `?movie=` alone restores the session filters like a bare `/movies`. Validation: `/^[^\s]{1,32}$/` (the server's id rule), else dropped.
3. **Not found**: checked only once the first load has finished without an error (`!loading && !error`); an inline closable `Alert` above the list (no antd `message`, as elsewhere on this page), then REPLACE without `movie`. A movie deleted from the drawer closes it first (existing flow), so it never hits this path.
4. **Name links.** The `.movie-name-button` becomes an `<a className="movie-name-button" href={…}>` with the same name and `aria-describedby`. `onClick`: modified click (`ctrlKey`/`metaKey`/`shiftKey`/`altKey`) → `stopPropagation()` and let the browser act; plain click → `preventDefault()` and let it bubble to the row/card handler (which opens). Middle-click fires `auxclick`, not `click`, so nothing opens on the page. The href is built with the same builder from the current filters/sort. Grid cards stay non-role elements (B229 still holds).
5. **Drill-down controls** in the drawer: antd `Button type="link" size="small"` per value (genre/keyword ones styled as the existing tags), calling `useDrillDown()({ directors: [name] })` etc. On Movies the push lands on `/movies?director=…` without `movie`, so the drawer closes by itself; on the Dashboard the route changes. Labels are the value; an `aria-label` "Show movies with director X" would break name-contains-text, so the group label (the `Descriptions` label) gives context instead.
6. **Browse**: `MovieDrawer` gets optional `browse?: { index, total, onStep(delta) }`; `Movies.tsx` computes it from `sortedMovies` (since `movies-sort-model` both views show exactly that order, so no copy of the reported rows is needed). Keys: a `keydown` listener on the drawer's root, ignored when `event.target` is an input/textarea/contenteditable or a modifier is held. The Dashboard passes nothing.

## Risks / Trade-offs

- [`navigate(-1)` when history was changed outside the page] → only used with the `movieOpened` state flag that this page set on the current entry.
- [e2e selectors for name buttons (`getByRole('button', { name: /View details/ })`)] → updated to `link`; `movieCards()` keeps the class.
- [Drawer chunk on Dashboard grows with drill-down code] → only `useDrillDown` (already on landing) and buttons; `check:bundle` re-run.

