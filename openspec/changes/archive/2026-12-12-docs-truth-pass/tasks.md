## 1. README facts

- [x] 1.1 Fix the client-routes sentence (all routes the browser uses, incl. DELETE, restore, refresh, bulk-delete, `/api/catalogue/file`, `/api/tmdb/*`)
- [x] 1.2 Formula prefixes: add tab and CR
- [x] 1.3 "Expected columns": 17 core columns plus optional columns from `Keywords/Tags` on, 30 in all
- [x] 1.4 `retryableLazy()` routes (chunk-load recovery) instead of `React.lazy`; landing JS about 316 kB
- [x] 1.5 Trim Project Structure to folders plus key files

## 2. Counts and limits

- [x] 2.1 Keep test counts only in README Highlights; replace every other count in README and CLAUDE.md with "the e2e suite" / "the server tests" / "the unit tests"
- [x] 2.2 Add the README "Known limits" section

## 3. Retire features.txt

- [x] 3.1 Move its unique items into README (engineering guarantees `:84/:95/:103`; template download button, refresh spinner, 404 page, DD-MM-YYYY on Dashboard and Top 10)
- [x] 3.2 Delete `features.txt`; remove the README link and the release-routine mention in CLAUDE.md, if any

## 4. CLAUDE.md, docs, specs

- [x] 4.1 CLAUDE.md: name `server/app.ts` / `server/routes/*.ts` for routes and wiring; add `CHANGELOG.md` to "Other repo files"; mark the two `docs/` reports historical
- [x] 4.2 Banner both `docs/` reports; add the audit status line (six groups archived, 14 ungrouped findings listed, spot-checked fixed); correct `unify-chart-colors` to "shipped in 0.9.1 (`54e8cdf`), no separate change"; fix README's "tracked as OpenSpec changes" sentence
- [x] 4.3 Rewrite the Purpose of `openspec/specs/movie-browsing/spec.md` and `openspec/specs/server-resilience/spec.md`; run `openspec validate --specs`
- [x] 4.4 Mark the IDEAS items done; add a CHANGELOG `[Unreleased]` line
