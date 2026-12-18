# Changelog

All notable changes to this project are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.27.2] - 2026-12-18

Dependency updates and one e2e fix. CI is still red on the WebKit phone smoke test: B322 (a second tap on a Dashboard chart bar doesn't drill down on CI's Linux WebKit) is open. Narrowed local runs: WebKit smoke passed; of the 104 Chromium tests in the four specs that use `closeFiltersDrawer`, 3 time out on this machine with or without the fix (they pass in CI).

### Changed

- Dependencies: minor and patch updates (Dependabot group, 17 packages). chart.js 4.6 types tooltip and parsed coordinates as `number | null`: `MatrixChart` skips a cell label without a position, `ScatterChart`'s tooltip prints `—` for a missing value. antd 6.7.3 no longer puts focusable controls in the table's hidden measure row, so the B231 accessibility allowlist entry is removed (`A11Y_ALLOWLIST` is empty).

### Fixed

- **B321:** e2e `closeFiltersDrawer()` now waits until the drawer has finished closing (no `dialog` left), not just until it starts closing: on CI WebKit the drawer took focus back during the next `fill()`, so the Movies search was never cleared and the mobile smoke test failed.

### Known issues

- **B322 (open):** on CI's Linux WebKit, a second tap on a Dashboard rating bar doesn't drill down. The suspects are chart.js 4.6.3 or Playwright 1.65.2's WebKit; this release doesn't fix it.

## [0.27.1] - 2026-12-12

The seven bugs open at 0.27.0, fixed directly (no OpenSpec change); the fixes went through `/simplify`, `/code-review` (high) and `/security-review` (no findings), and narrowed runs passed (server 26, unit 27, Playwright 159).

### Fixed

- **B308 (Medium):** light theme sliders (Stats Release Year Range, the Movies Filters drawer) were near-white on the white card; rail, track and handle now come from `LIGHT_SLIDER` (`src/theme/tokens.ts`, antd `components.Slider` in `App.tsx`), each at least 3:1 on the card and the page (`themeTokens.test.ts`).
- **B262:** clicking Stats in the nav no longer adds a duplicate history entry: the link carries the default tab's address (`NAV_ITEMS` `search`), so on Overview the same URL replaces, and Stats now reads its tab from the address on every render, so from another tab (which used to stay put behind a duplicate entry) it moves to Overview in one entry; a crashed Stats page still resets from it.
- **B304:** Top 15 Directors leaves out films with no director (they ranked first as "Unknown") and says so ("Based on N of M movies with a known director").
- **B305:** the People tab's "Movies by Production Company" doughnut (about 90 % "Other" on a real catalogue) is now "Top 15 Production Companies", a ranked bar chart that drills down by company, with a coverage line when some films name none.
- **B306:** Budget vs Revenue's guide labels ("Break-even", "2.5× budget") are drawn after the points on a page-coloured plate, so the dot cloud no longer hides them.
- **B318:** a bulk delete no longer fills the 20-entry Undo trash, so it can't evict a single delete whose Undo notice is still open; a bulk delete is recovered from its pinned backup.
- **B319:** count charts (Overview language, country and year; Dashboard trend and rating buckets; Ratings vote distribution; Runtime distribution; People top actors, directors, companies and pairs; Explore genre bar) start at zero and tick whole numbers only, via an opt-in `countAxis` on `BarChart`, `LineChart` and `HorizontalBarChart`.

## [0.27.0] - 2026-12-12

IDEAS.md open-ideas index: seven changes proposed 2026-12-12 (`template-starter-cleanup`, `repo-hygiene-files`, `docs-truth-pass`, `release-routine-checks`, `agent-context-slim`, `screenshot-script`, `backups-pin-operation-start`); all seven implemented, tested (narrowed runs) and archived.

### Changed

- **Starter template** (`template-starter-cleanup`): `public/movies.template.csv`'s five fictional rows use ids 9000001–9000005 (outside TMDB's range, so Add Movie never shows a real film as added), `, `-joined keywords like an import writes, and no poster URLs (no more 404s to `image.tmdb.org`). Server tests no longer read it (only its header): `FIXTURES.basic` is built in code. The e2e guard answers every TMDB image request with a local stub PNG. New `tests/unit/template.test.ts`.
- **Repository hygiene** (`repo-hygiene-files`): new `.gitattributes` pins LF for every text file; `src/main.tsx`, committed with CRLF and stray CRs (so git treated it as binary), is LF now. Existing Windows clones whose working copies are CRLF may show files as modified after pulling; `git rm --cached -r . && git reset --hard` re-checks them out. `.gitignore` covers every CSV/Excel copy and Excel lock file under `src/` and every `.env*` variant except `.env.example`, and drops the dead `.vscode` lines. `.env.example` ships `TMDB_API_KEY=` blank (a forgotten edit now reads "not configured" instead of a TMDB 401), says which TMDB credential to paste, and lists `API_RATE_LIMIT`.
- **Docs truth** (`docs-truth-pass`): README's stale facts fixed (the API routes the browser uses, formula prefixes incl. tab and CR, 17 core + optional columns, `retryableLazy()` routes, ~316 kB landing JS); Project Structure trimmed to folders and key files; test counts kept only in Highlights; a new **Known limits** section. `features.txt` retired: its few unique items (top-bar refresh spinner, template download, the 404 page) are in README. CLAUDE.md names the real server route files and lists `CHANGELOG.md`; the two `docs/` reports carry a historical-snapshot banner (and the review's `unify-chart-colors` is marked as shipped in 0.9.1). The `movie-browsing` and `server-resilience` spec Purposes describe what they cover.
- **Agent context** (`agent-context-slim`): CLAUDE.md is split by folder — the root (loaded every session) goes from ~150 KB to ~24 KB with a **Hard rules** block at the top and a map; `src/CLAUDE.md`, `src/components/Charts/CLAUDE.md`, `server/CLAUDE.md` and `tests/CLAUDE.md` load only when work touches those folders. Bug IDs, change names, dates and before/after figures were taken out of the guidance (they live here and in BUG_BACKLOG). BUG_BACKLOG.md opens with a short status line (its old update log is appended to this file) and §0's stale table is gone. IDEAS.md is now a short index (no open ideas left); every finished batch, A–O and this release's Batch P (data, docs and repo files) with the coverage tables, moved unchanged to `docs/ideas-done.md`.

### Added

- **Release checks** (`release-routine-checks`): `tests/unit/docsDrift.test.ts` fails when README names a missing `npm run` script, a badge version disagrees with `package.json`, the Node.js line disagrees with `engines.node`, or the environment variables in README, `.env.example` and the server's reads differ; `tests/unit/changelog.test.ts` fails when CHANGELOG's newest version isn't `package.json`'s or the versions are out of order. Every "Release x.y.z" commit since 0.9.0 is tagged `vX.Y.Z`. `openspec/config.yaml` gives the OpenSpec CLI the project context and rules. A project skill, `movie-dash-release`, holds the release steps; `.gitignore` commits only `.claude/skills/movie-dash-*/`.
- **Screenshot script** (`screenshot-script`): `npm run screenshots` regenerates the README images (`playwright.screenshots.config.ts`, `scripts/screenshots/`) on the e2e servers from a fictional, seeded 36-film catalogue with coloured SVG posters, dark theme and reduced motion; seven views (Dashboard, filtered Movies, Stats Overview and Box Office, movie details, Add Movie, phone), each with descriptive alt text in README; the seven images in `docs/screenshots/` are regenerated with it. Project skill `movie-dash-screenshots`. Not part of `test:e2e`.
- **Pinned backups** (`backups-pin-operation-start`): a bulk refresh or delete sent in several parts keeps the catalogue file from before its first part — the Movies page sends one `operation` id with every part, and the server pins that first backup (`.backups/movies.<stamp>.<operation>.pinned.csv`, newest 3 kept apart from the ordinary 5; the file names are the only record, so a server restart mid-action pins nothing twice), so a 2,000-film refresh no longer rotates it away. A malformed `operation` is a `400`. The bulk-delete confirmation names the catalogue file and `.backups/` beside it.

### Fixed

- **Backup names** (B320): two pre-rewrite backups in the same millisecond shared one name, so the second overwrote the first; the stamp now only moves forward, so every backup keeps its own file.

## [0.26.0] - 2026-12-12

IDEAS.md Batch O: `page-outline-and-titles`, `theme-focus-and-overrides`, `ci-supply-chain`, `typescript-tighten`, `dev-commands` (proposed, implemented, reviewed and archived 2026-12-12). P3.2 (parallel CI jobs) not proposed.

### Added
- **One h1 per page, and tab titles that say what is open** (`page-outline-and-titles`). Each page title is the page's only h1 (same look as before); Dashboard sections and Stats chart cards are h2, the Dashboard's call-to-action cards h3, so headings never skip a level. The browser tab reads "Heat (1995) · Movies · MovieDash" while a movie's details are open and "Ratings · Statistics Dashboard · MovieDash" on a Stats tab. The accessibility scans now also run axe's `page-has-heading-one` rule.
- **`npm run verify`** (`dev-commands`): lint, both type-checks, the spec-scenario check and the review-tracker report in one command, the static checks CI runs before its tests.
- **A dev runner that cleans up after itself** (`dev-commands`, replaces `concurrently`). `npm run dev` checks ports 3000 and 5000 first and, if one is held, names the process holding it and starts nothing; Ctrl+C, a closed terminal, either server exiting, or the API not listening within 30 s stops both servers and everything they started (after the API's 10 s write drain).
- **Dependabot and pinned CI actions** (`ci-supply-chain`). Every action is pinned to a full commit SHA (checkout v7.0.1, setup-node v7.2.0, upload-artifact v7.0.2); Dependabot proposes npm and Actions updates weekly; jobs have time limits (45 / 20 min) and a newer push cancels a superseded pull-request run.

### Changed
- **Node 24.20.0, pinned once** (`ci-supply-chain`): `.nvmrc` drives CI and `engines` (`>=24.20.0`, enforced by `.npmrc` `engine-strict`); `@types/node` 24.
- **Focus rings readable on both themes; colours from the theme, not overrides** (`theme-focus-and-overrides`). Every custom focus outline uses one `--focus-ring` colour (3:1 or more on both page backgrounds); the dark tabs' muted labels and divider and the table row hover come from antd theme tokens, a hovered dark tab turns the accent, and `!important` remains only in the glass fallback for browsers without backdrop blur.
- **Stricter TypeScript** (`typescript-tighten`): ES2022 app/test targets and ES2023 on the server, `noImplicitOverride` everywhere, `verbatimModuleSyntax` in the app and tests, `noUncheckedIndexedAccess` on the server; the server build includes its files by glob instead of a hand-kept list.

### Fixed
- Changing the Movies search quickly no longer brings the previous search back (B316): the page applies an address as new filters only when it arrives by a link, a drill-down or Back/Forward, never its own late address update.
- Fast keyboard steps on the Stats year slider no longer lose a step (B317): the slider keeps its pending commits until the address catches up.
- Dev runner review fixes (B312–B315): a failed API start under `tsx watch` stops both servers, orphans of an exited server are stopped, a user stop waits for the write drain before force-killing, and a closed terminal (SIGHUP) stops both servers.

### Tests
- 21 new unit tests (409 in all): the CI config (pinned actions, limits, concurrency, `.nvmrc`), the compiler settings and server globs, the dev runner's decisions, the focus-ring and `!important` rules, `settleCommit`. New e2e tests: the page outline and tab titles (7) and the dark tab hover (298 area tests in 31 suites).

## [0.25.0] - 2026-12-12

### Fixed
- **Dragging a range handle past the other one no longer sets both ends to the old bound** (B311, found by the new `range-slider-bound-rule` unit tests). A drill-down range like vote 2–3.999 with the lower handle dragged above the upper one now commits 3.999–5.0, not 3.999–3.999.

### Changed
- **Bucketed charts say what each bar includes** (`bucket-tooltip-bounds`). The Dashboard rating chart, Ratings' Vote Average Distribution and Runtime's two bucket charts keep their short labels ("4–6") and add an "Includes" tooltip line and data-table column ("4.0 to under 6.0", "9.0 to 10.0", "180 min and over"), built from the same bounds the counts and drill-downs use. Chart extras may now be text (CSV cells formula-guarded).
- **The browser no longer ships axios** (`client-fetch-api`, no visible change). Every API call goes through `src/utils/api.ts` over `fetch`, with one typed error (`ApiRequestError`: http / network / aborted); error texts, retries and aborts read as before. Landing JS 333.3 → 315.7 kB gzip. `check:bundle` fails if axios reaches any chunk again; the server keeps axios for TMDB.
- **The range sliders' untouched-bound rule is a tested pure function** (`range-slider-bound-rule`, no visible change). The rule that keeps a bound the user didn't move exact (a drill-down's 3.999 stays 3.999), even when the handles cross or the track is the order-of-magnitude revenue one, moved from `RangeSlider` into `filterSpans.ts` (`keepUntouchedBounds`, `boundAt`) with unit tests; before, one e2e test touched it. `useLatest` says why it isn't `useEffectEvent`.

### Added
- **Source files without a review row are reported** (`review-tracker-check`). `npm run check:review-tracker` lists source files that no `BUG_BACKLOG.md` §6 row names, and rows whose file is gone; CI runs it after the spec check as a warning that never fails. Its first run found `src/hooks/useLazyMovieDrawer.tsx` (0.21.0) and `tests/unit/fixtures.ts` without rows (now rows 200–201), plus two stale rows (67 struck, 177 given full paths). Archiving a change now adds §6 rows for its new files.

### Tests
- 24 new unit tests (388 in all): the fetch layer, the review tracker, the slider bound rule, bucket texts and text extras, the axios bundle guard. The runtime drill-down e2e test also checks the data table's "Includes" column and the drilled-down chip.

## [0.24.0] - 2026-12-12

### Fixed
- **No React warning when following a nav link** (B309). Moving focus to the new page heading blurred the nav link inside React's commit, and antd's Tooltip around the link reacted with `flushSync`, which React refuses and warns about. The heading now takes focus a moment later (a microtask); nothing visible changes. Found by the new browser-error guard on its first run.
- **Rows with the same Movie ID no longer share a React key** (B310). A hand-edited catalogue can repeat an id; the table and the grid keyed rows by id, so React warned about duplicate keys and could mix the two rows up, and the grid repeated element ids. The catalogue now gives each repeat its own key once (`<id>#2`, …), used by the table, the grid, Top 10 and Recent Releases; rows sharing an id tick and untick together, since bulk Delete and Refresh act on every row with that id, so the table shows exactly what they will change. Found by the guard too.
- **Removing a filter chip no longer drops keyboard focus to the top of the page** (`keyboard-focus-journeys`). The chip's remove button disappeared with the chip, so focus fell back to the page body. Focus now moves to the next chip's remove button, or the previous one, and once no chip is left (also after "Clear all") to the Filters button on Movies or the Release year slider on Stats.

### Changed
- **Archived** the five Batch M changes (`e2e-split-by-area`, `e2e-silent-failures`, `e2e-production-smoke`, `keyboard-focus-journeys`, `filter-pipeline-properties`), synced into `dev-quality-gates` (four requirements) and `accessible-ui` (two).
- **Archived** `spec-scenario-tests` (CI green on e2fd99c, which added the scenario list and the CI step; synced into `dev-quality-gates`).
- **The end-to-end tests are split by area** (`e2e-split-by-area`, tests only). `tests/app.spec.ts` (4,987 lines, 283 tests) was edited by nearly every change, so changes collided and narrowed runs had to find tests by suite name. It is now ten files, one per area, each holding whole suites unchanged: `dashboard`, `movies`, `movies-filters`, `movies-mutations`, `movie-drawer`, `navigation`, `stats`, `charts`, `theme-motion` and `edge-cases` (`.spec.ts`). The canvas text and pointer helpers moved to `tests/canvas.ts`, two shared helpers to `tests/helpers.ts`. `npx playwright test --list` shows the same 283 test titles as before.
- **IDEAS.md:** Batch L (`spec-scenario-tests` archived) and Batch M (all five archived, statuses in its change table, two later decisions noted) moved to the ✅ Done part.
- **Reviewed** the Batch M working tree: `/simplify` (row keys assigned once by the catalogue and used by every movie list, allowlist matching per file inside the pure guard, shared `filtersButton`/`movieNameLink`/`PREF_KEYS` in the specs, one in-scope pass per drill-down scope), `/code-review` high (two B310 follow-ups, both fixed: a disabled repeat checkbox let Delete remove an unticked row, and a generated key could equal a real id such as `77#2`), `/security-review`: no findings. Narrowed runs afterwards: unit 17/17, e2e 28/28, production smoke 4/4, `check:bundle` OK.
- **Tested** all five Batch M changes (2026-12-12): full e2e 308/328 on the first run (17 failures were B309, 1 B310, 1 a keyboard-journey step, 1 the throwaway flaky check, 1 an a11y scan timeout under load); after the fixes every failed test passes (65/65), keyboard tests 15/15, WebKit smoke 1/1, production smoke 4/4 (and 4 skipped without a build), the flaky reporter lists a test passing on retry; unit 12/12 new + 2/2 `rowKeys`, `roundtrip.test.ts` 4/4; the `img-src`, `lang` and drill-down mutations are caught.

### Added
- **Browser errors fail an end-to-end test** (`e2e-silent-failures`, tests only). Only 2 of 283 tests listened for page errors, so a React or antd warning, a key warning or an unhandled rejection never failed a run. Every test now collects the console errors and uncaught errors of every page it opens and fails at the end on any it didn't declare as expected (`allowConsoleErrors(page, /pattern/)`, used by the tests that crash a page or a download on purpose), attaching them to the report. "Failed to load resource" lines don't count: mocked error responses produce them on purpose. Known third-party noise can go in a short `CONSOLE_ALLOWLIST` (empty), whose entries fail the run when they matched nothing while their files ran.
- **The production build is smoke-tested in a browser** (`e2e-production-smoke`, tests only). Every e2e test ran against Vite dev, which sends no Content-Security-Policy and serves unbundled modules, so the policy, the hashed lazy chunks and the client-route fallback were only checked over HTTP. The e2e API now runs in production mode and also serves the built app; a new `chromium-prod` project opens it and checks that every route loads and deep addresses survive a reload, that a movie's address opens its drawer, that the Stats tabs, the movie drawer and Add Movie load, that TMDB posters are allowed (answered by a stub image, no network) and that the dev-only chart registry isn't in the build. Any policy violation fails the test, naming the directive and the blocked address. Locally it needs `npm run build` first and skips without it; CI always builds first.
- **Keyboard-only journeys** (`keyboard-focus-journeys`). New end-to-end tests finish three tasks with keys only: search and open a movie from the table or the grid, then Escape back to its name link; pick a genre in the Filters drawer and remove the chips; add a movie from TMDB with Enter and Escape back to the Add Movie button.
- **Generated filter combinations** (`filter-pipeline-properties`, tests only). The filter pipeline's bugs came from combinations nobody listed (a repeated value in the address, `lang=EN`, a drill-down into a scoped Stats page). A new unit test generates, for 30 fixed seeds, random movies and filter states (every filter, any/all, ranges inside and outside the data, quoted and multi-word searches, names with accents, quotes and commas) and checks that a state survives its address apart from the documented rules, that the chips match the active filters one for one, that a range covering every known value leaves out only unknown values, and that a Stats drill-down merged into its scope never matches a movie outside either. A failure prints the seed and the state; `MOVIE_DASH_SEED=<n>` replays it. The seeded helpers moved to `tests/seeded.ts`, shared with the server's round-trip generator.
- **Flaky tests are listed in CI** (`e2e-silent-failures`). A small reporter writes the tests that failed and then passed on retry to the log and the job summary ("No flaky tests" otherwise). The run stays green; failing it on flaky tests is a later decision.

## [0.23.1] - 2026-12-12

The spec-to-test check runs in CI, `server-test-coverage` is archived, and IDEAS.md Batch M (end-to-end specs and helpers) is proposed as five OpenSpec changes. No app code changes.

### Added
- **Spec scenario check in CI.** `openspec/untested-scenarios.txt` lists the 581 spec scenarios no test names yet (4 are tagged); CI runs `npm run check:spec-tests` after lint, with full history so the list can only shrink against the push's or the PR base's commit.
- **Proposed:** IDEAS.md Batch M as five OpenSpec changes (`e2e-split-by-area`, `e2e-silent-failures`, `keyboard-focus-journeys`, `e2e-production-smoke`, `filter-pipeline-properties`).

### Changed
- **Archived** `server-test-coverage` (its Windows job is green on 3475e87; synced into `app-hosting`, `dev-quality-gates`, `server-exposure`).
- **Tested** `spec-scenario-tests`: unit 14/14, the check passes (585 scenarios, 4 tagged), `--list`, eslint and type-check clean; it is archived once the commit adding the list has a green CI run.
- **Docs:** CLAUDE.md, README (CI steps), features.txt, IDEAS.md (Batch L P1.2 done, Batch M proposals), BUG_BACKLOG (row 189 Fix ☑).

## [0.23.0] - 2026-12-12

IDEAS.md Batches K and L: chart colours measured for colour-blind readers, any category name counted safely, generated and concurrency tests for the catalogue file, shared API types, a spec-to-test check, and server and unit tests on Windows. Six of the eight changes are tested and archived; `server-test-coverage` waits for its first Windows CI run, and `spec-scenario-tests` for its baseline list.

### Added
- **Generated round-trip tests for the catalogue file** (`catalogue-roundtrip-properties`, tests only). Until now every format test used a hand-picked value; the bugs this layer has had (commas inside names, a tab or carriage return before a formula, the byte-order mark, blank header cells) were each one odd input nobody had listed. A new server test file generates values mixing commas, quotes, line breaks, lone carriage returns, tabs, formula characters, a byte-order-mark character, emoji, right-to-left text, blank and 2,000-character values, in files with and without a byte-order mark, LF or CRLF, with and without a trailing newline, and checks through the catalogue store that an appended row reads back as written (apart from the documented `Language` and legacy `N/A` rules), that rewriting a file is a fixed point keeping its byte-order mark and line endings, that a file the app wrote is rewritten byte for byte, that formula escaping happens exactly once, and that `joinNames` keeps every cleaned name. The cases come from fixed seeds, so every run tests the same values; a failure prints its seed, and `MOVIE_DASH_SEED=<n>` replays it. The server test helpers gained a fixture builder (`csvFile()`, `row()`).
- **Random concurrency sequences for the catalogue** (`catalogue-concurrency-model`, tests only). The persistence tests checked a few hand-picked interleavings; restore, bulk delete, refresh and the backup copy joined the write queue since, with few interleaving tests. A new server test runs, for ten fixed seeds, 25 steps of 2–5 concurrent operations against one test server (import, delete, bulk delete, restore, refresh, listing, and another program appending a row or saving the file with a row edited), with every file-system call yielding a seeded number of event-loop turns first. After every step it checks that the listed catalogue equals the file, that no id is there twice, that added rows stay and deleted rows stay deleted unless restored, that no temporary file is left, that no more than five backups are kept, and that every answer is one its route documents. A failure prints the seed, the step and the batch; `MOVIE_DASH_SEED=<n>` replays it. External writers never land between a rewrite's last check and its rename: no stat-based check can see a write there, so that window is a known limit of rename-based saving, not something the test can hold the server to.
- **Server promises with no test now have one** (`server-test-coverage`). CORS: the configured client origin is allowed, any other origin gets the configured one back (never its own, never `*`), and a preflight lists the methods. Compression: a catalogue list over 1 kB comes back gzipped to a client that accepts it, marked as varying by encoding, and plain to one that doesn't. Rate limiting: responses carry the standard `RateLimit-*` headers with a remaining count that goes down, and no legacy `X-RateLimit-*`. Two store paths gained tests: a delete that gives up after three changed-file retries (500, nothing renamed, every row kept) and a failed stat after a delete (still 200, and the next read reloads the file).
- **One declaration per API reply** (`api-contract-types`, types only, no behaviour change). The reply shapes were written up to three times (server, client, tests); the search reply alone gained six fields in 0.20–0.21, and a renamed one would have compiled everywhere and shown "undefined" in Add Movie. They now live once in `src/types/api.ts`: the server types each reply with them, and Add Movie, the Movies page, the movie drawer and the server tests import them. A manual `npm run record:tmdb` records one real TMDB details response (trimmed, never the key) for a test that checks the import fills every column from it.
- **Spec scenarios name the tests that prove them** (`spec-scenario-tests`). Until now each archived change "tested the last spec scenarios" by hand, and nothing recorded which test proves which scenario. A test now names its scenario with a comment line, `// spec: <capability> | <Scenario>`, and `npm run check:spec-tests` fails when a scenario in the specs or in an open change has no tagged test and isn't on the list of older untested scenarios, when a listed scenario has gained a test (delete its line), when the list gained a line the committed one didn't have (it may only shrink), and when a tag names no scenario or several. A renamed requirement's scenarios count once, under the new name. `-- --list` shows which test files prove each scenario. The list itself, and the CI step after lint, come once the other open changes are archived.
- **`npm run test:server:coverage` prints line and branch coverage for the server** (`server-test-coverage`): Node's built-in coverage with source maps, so uncovered lines point at the TypeScript source. Print-only: no threshold, not in CI. First run: 97.7 % of lines, 95.0 % of branches.
- **The server and unit tests also run on Windows in CI**: a second job on `windows-latest` (install, server tests, unit tests; no build, lint or e2e), where rename retries under file locks, CRLF files and paths behave differently.

### Changed
- **Code tidy** (`stats-helpers-tidy`, no behaviour change). The `Bucket` type and its counting and drill-down helpers moved into `chartBuckets.ts` beside the bucket definitions, and `bars`/`makeDoughnut` into a new `chartData.ts`, so `statsHelpers.ts` no longer imports the chart palette. `getCardStyle()` lost the `isDark` argument it had ignored since the glass cards moved to CSS variables, along with the `isDark` props and hook reads that only fed it (`MiniChartCard`, `CtaCard`, `MovieCardGrid`).
- **New chart colours** (`chart-palette-validated`). Measured against both themes' chart backgrounds, the old muted palette failed: neighbouring plum and sky slices were nearly identical for colour-blind readers (ΔE 1.1, target 8), amber and terracotta hard to tell apart even with normal vision (6.8, floor 15), and seven of the eight colours read as grey. The new palette (violet, red, blue, orange, aqua, yellow, magenta, green) passes every check in both themes, including the last-to-first pair a doughnut puts side by side, and a unit test now fails when a later edit breaks that. Profit and loss use aqua and orange instead of sage and terracotta. "Other" in the genre and company doughnuts is a neutral grey per theme instead of the next colour. Overview's "Movies by Language" and "Movies by Country" bars use one colour.

- **Tested.** Narrowed runs on the changed files:

  | Check | Result |
  |---|---|
  | ESLint on the changed files, `npm run type-check`, `type-check:server` | Pass (after the three fixes above) |
  | Unit tests (12 files) | 123/123 |
  | Server tests (12 files), round trips and concurrency run twice, one seed replayed each | 188/188; all server tests 258/258 in the coverage run |
  | Mutation checks | No CR in the quoting rule: seeds 4 and 34 fail with seed, column and value. An append that skips the memory update: all 10 concurrency seeds fail |
  | `npm run build` + `check:bundle` | OK, landing 333/400 kB gzip, unchanged |
  | E2E: `app.spec.ts` (Chromium), `a11y.spec.ts`, WebKit smoke | 280/283, the 3 timeouts under load passed alone; 32/32; 1/1 |
  | Palette screenshots, Dashboard + every Stats tab, both themes, real catalogue | No slice or bar blends in; found B304–B308 (not palette problems) |

- **Recorded** the TMDB details fixture (film 155) for `api-contract-types`; no API key in it.
- **Archived.** `stats-aggregation-safe-keys`, `chart-palette-validated`, `stats-helpers-tidy`, `catalogue-roundtrip-properties`, `catalogue-concurrency-model` and `api-contract-types` moved to `openspec/changes/archive/2026-12-12-*`. Main specs: `analytics-drilldown` gains "Any category name is counted like any other"; `design-system`'s palette requirement is renamed "Bounded, distinguishable chart color palette" with measured limits, plus a neutral "Other"/"Unknown" requirement; `dev-quality-gates` gains the generated round-trip and concurrency-sequence requirements.
- **Docs.** README and features.txt: 258 server tests, 347 unit tests, the palette, the new scripts and files, the Windows CI job; the README's bundle figure is 333 kB. BUG_BACKLOG logs B304–B308 (§3ak). CLAUDE.md lists the two open changes.

### Fixed
- **B297:** a genre, company, country, language, director or actor named `constructor`, `toString` or `__proto__` broke the Stats and Dashboard figures. Its count turned into text, or the name vanished, and per-name averages dropped it. The counting helpers now use a `Map` (`stats-aggregation-safe-keys`).
- **B298:** a hand edit or Excel save landing right next to an in-app add, restore or delete could be taken for the app's own write. The server then trusted its in-memory list, which lacked the other program's row, and the next delete saved the file without it. The server now records only what it is sure it wrote itself; anything else makes it re-read the file before the next operation.
- **Lint and type errors in the new test code:** a useless `= null` in the store's rewrite (`no-useless-assignment`), `pausingFsHooks` typed as full `FsHooks` (the option is `Partial`), and an ambiguous union in `specTests.ts`'s stale-baseline list.

## [0.22.1] - 2026-12-11

Batches I2 and J tested and archived. The six changes from 0.22.0 passed their narrowed test runs and were synced into the main specs.

### Fixed
- **B264:** the WebKit phone smoke test timed out under load. It ran out of its 30 s budget beside the Chromium tests, although every step passed. The one test now walks through eight flows, including the new two-tap Dashboard step, so it calls `test.slow()` (90 s).

### Changed
- **Tested.** The narrowed runs covered the changed files only:

  | Check | Result |
  |---|---|
  | Unit tests (15 files) | 165/165 pass |
  | ESLint on the changed files, `@media` check | Pass |
  | `npm run type-check` | Pass |
  | `npm run build` + `check:bundle` | OK. Landing 333/400 kB gzip; first visit Stats 53.3/60, Movies 167.6/200, MovieDrawer 35.9/50 |
  | E2E: Dashboard, Stats, Chart, Reduced motion, Theme and Drill-down suites, `a11y.spec`, WebKit smoke | 182/183; the WebKit smoke then passed alone after B264's fix |

- **Archived.** `chart-test-registry`, `stats-honest-averages`, `stats-film-clicks`, `stats-tabs-regroup`, `dashboard-chart-access` and `chart-readability` moved to `openspec/changes/archive/2026-12-11-*`. The main specs gained 19 requirements and 4 were updated:
  - `accessible-ui`: person rankings use the 50-vote rule; chart tables open films; Dashboard data tables.
  - `analytics-drilldown`: coverage lines, sample sizes, the category minimum, film clicks, people and company drill-downs, the vote band, the Runtime tab, country on Overview, the language bar, flops and budget vs revenue, median revenue, director × actor pairs, two-tap touch, click hints, the heatmap key and ramp, doughnut shares and labelled bars.
  - `design-system`: one chart font; one sequential colour ramp.
- **Docs.** README and features.txt test counts are now 283 e2e tests in 27 suites and 337 unit tests. The README lists the five new e2e suites, and its chart folder no longer names the deleted Radar and PolarArea wrappers. BUG_BACKLOG Batch X Fix is ☑. CLAUDE.md lists no open changes. IDEAS.md: Batches I2 and J have every kept idea marked ✅ Done and are moved into the Done part, after Batch I1.

## [0.22.0] - 2026-12-11

IDEAS.md Batches I2 and J: the OpenSpec changes `stats-honest-averages`, `stats-film-clicks`, `stats-tabs-regroup`, `chart-test-registry`, `dashboard-chart-access` and `chart-readability`.
- Implemented and reviewed: `/simplify`, `/code-review` high (B293–B296, all fixed) and `/security-review` (no findings).
- **Not yet tested or archived.** Each change has only its narrowed-runs task left.

### Added
- **Stats charts say what they stand on (`stats-honest-averages`).** A chart that leaves movies out shows "Based on N of M movies <condition>" under its title, on its PNG and in its data table's caption; every average (person, genre, language, year, runtime bucket, decade, revenue by genre) shows the films behind it as a tooltip line and a "Films" column. The four tabs' figures come from unit-tested pure modules (`peopleFigures`, `ratingsFigures`, `runtimeFigures`, `boxOfficeFigures`).

- **Charts of films open the film (`stats-film-clicks`).** Top 50 Longest, Top 20 Gross / Budget / Profit / ROI bars and vote-scatter points (and their data-table rows) open the film in the Stats drawer, by the row itself, so same-named films never mix. Actor bars and production-company segments drill down to Movies ("Other" isn't a target). The vote scatter has a log vote-count axis and shades "Fewer than 50 votes" while the 50-vote rule applies (`ScatterChart`: clicks, `xScale`/`yScale`, `xBand`; `LogarithmicScale` registered).

- **Regrouped Stats tabs (`stats-tabs-regroup`).** "Runtime" (was "Runtime & Geography") opens with a Runtime Distribution whose bars drill down to exactly the films they count; "Movies by Country" moves to Overview as a bar; Box Office gains Biggest Flops (largest losses, budgets $100K+), Budget vs Revenue (log–log scatter with break-even and 2.5× budget lines; points open the film) and a median revenue by genre (mean and films beside it); People gains Frequent Director × Actor Pairs (a bar opens the films both made together).

- **Readable charts (`chart-readability`).** Horizontal bar charts size themselves to name every bar (`autoBarHeight`, no auto-skip; labels over 28 characters end in "…", full in the tooltip and table), so Top 50 Longest Films lists all 50. Doughnut tooltips read "Drama: 412 (21%)" and their tables gain a Share column. The Decade × Genre heatmap uses one solid 7-step indigo ramp per theme (`SEQUENTIAL_RAMP`, contrast-tested), draws empty cells unfilled, writes values in cells of 36 × 20 px or more and shows a colour key in the current mode's unit. Charts, antd and the page share one font stack (`FONT_STACK`, also Chart.js's default and the PNG title band).
- **Dashboard chart data and touch (`dashboard-chart-access`).** The Dashboard's three mini charts get "Show data" (one shared `ChartDataTable` with Stats; no CSV/PNG there), so their drill-downs work from the keyboard. On touch every clickable chart takes two taps: the first shows the tooltip, a second on the same element acts (`clickHandlers`; a mouse click still acts at once). Clickable charts say so under their title ("Click a bar to see those movies", "Tap a segment twice to see those movies", "… to open the film").
- **Exact chart clicks in e2e (`chart-test-registry`).** In dev builds every chart wrapper registers its Chart.js instance under its card title (`window.__charts`, `src/components/Charts/chartRegistry.ts`); `chartElementPoint`/`clickChartElement` (`tests/helpers.ts`) click an element's exact centre. `check:bundle` fails if `__charts` reaches a production asset (`findForbiddenStrings`). A Dashboard smoke test keeps the pointer-cursor contract checked.

### Changed
- **BREAKING (UI): radar and polar charts removed.** Average Vote by Language is now a bar ranked by average (up to 15 languages, a bar drills down); the Movies by Genre polar is gone (Explore's genre bar and the Dashboard doughnut remain). `RadarChart`, `PolarAreaChart`, `makePolar` and the radial Chart.js registrations are deleted. Bundle sizes: see `npm run check:bundle` once the narrowed runs are done.
- **Cleanup after `/simplify`.** These shared helpers replace copies made in the six changes:
  - `bars()`, `topFilms()` and `filmSeries()` in `statsHelpers.ts`. The 13 hand-built bar datasets and their `as number[]` casts are gone.
  - `useOpenFilmAt()` in `statsMovie.ts`, for the click that opens a film.
  - `extraTooltipLines()` and `extrasOf()` in `chartTable.ts`, for the "Films" tooltip lines and table column.
  - `useChartDataPanel()` in `chartTitle.ts`, shared by `ChartBlock` and the Dashboard chart cards.
  - `mediaQueryHook()`, behind `useReducedMotion` and `usePrimaryPointerCoarse`.

  Also: heatmap cell text colours are cached per colour, `withAlpha` and `luminance` share one hex parser, and the dead `topAverages` is removed. The new e2e chart tests click exact elements (`clickChartElement`) and use the shared `statsChartCard`/`chartDataTable` helpers.
- **Highest Rated Directors / Actors** average only films with 50+ votes (the Top 10 rule, dropped for small catalogues), so a director whose films have one vote each no longer tops the list. **Average Vote by Genre / Language** and **Average Box Office Revenue by Genre** need 5 films per category (all kept when fewer than 3 categories have that); a note says when categories were left out.

### Fixed
- **B293:** on touch, the first chart tap of a visit acted at once instead of only showing the value. The `pointerdown` listener only started on the first click, so that tap counted as a mouse click.
- **B294:** the Biggest Flops coverage line read "a budget of 100K+", missing its `$`. It now shares one coverage with Top 20 by ROI.
- **B295:** `npm run build` failed type-checking. The heatmap's cell-value plugin called `getCenterPoint()`, which the matrix element's types don't declare. It now uses `tooltipPosition()`, which returns the same cell centre.
- **B296:** `npm run lint` failed with `react-hooks/preserve-manual-memoization` in Bar, Line and HorizontalBar charts. Their table builders read `latest.current.extras` directly. They now read it through `extrasOf(latest)`.

## [0.21.1] - 2026-12-11

IDEAS.md Batches I2 (People / Ratings / Runtime / Box Office tabs) and J (chart wrappers) reviewed against the code and the real catalogue, and proposed as six OpenSpec changes. This release records the reviews and the proposals only. **No application code changed.**

### Added
- **Six OpenSpec changes, none applied yet.** Suggested order: `chart-test-registry` → `stats-honest-averages` → `stats-film-clicks` → `stats-tabs-regroup` → `chart-readability`; `dashboard-chart-access` can go any time after `chart-test-registry`.

  | Batch | Change | Ideas | What it proposes |
  |---|---|---|---|
  | I2 | `stats-honest-averages` | P1.1, P1.2, P3.1 | Coverage lines ("Based on 919 of 1,989 movies with known revenue"); film counts per average; person rankings use the 50-vote rule; category averages need 5 films; unit-tested figure modules per tab |
  | I2 | `stats-film-clicks` | P1.3, P1.4 | Film bars and scatter points open the film; actor and company charts drill down; log vote-count axis with a "Fewer than 50 votes" band |
  | I2 | `stats-tabs-regroup` | P2.1–P2.5 | "Runtime" tab with a runtime distribution; country moves to Overview; language radar → ranked bar; Biggest Flops, Budget vs Revenue, median revenue by genre; director × actor pairs; radar and polar wrappers removed |
  | J | `chart-test-registry` | P2.4 | Dev-only chart registry and exact-click e2e helpers, kept out of production by `check:bundle` (test infrastructure, no spec delta) |
  | J | `dashboard-chart-access` | P1.1, P1.2 | Dashboard chart data tables (keyboard drill-downs), two taps to drill down on touch, a "Click/Tap … to see those movies" hint |
  | J | `chart-readability` | P1.3, P2.1–P2.3 | Heatmap key, empty cells and a per-theme colour ramp; horizontal bars that label every bar; doughnut shares; one chart font |

### Changed
- `IDEAS.md`: Batch I1 moved to the Done part; Batches I2 and J each carry a review table (kept, trimmed, removed and why), the real-catalogue figures behind the I2 decisions, and the proposed changes. Removed on review: inflation adjustment, junk-value filter, "lead roles only", career view, rolling averages, rating quadrant, decade small multiples (I2); post-Back highlight, matrix chunk move, separate annotation plugin, sparklines, pattern fills (J).
- `BUG_BACKLOG.md`, `CLAUDE.md`, `README.md` (Roadmap) and `features.txt` name the proposed changes.

### Notes
- **Real-catalogue findings that shaped the proposals:** the #1 "Highest Rated Director" averages 9.3 from films with 1–5 votes each; Kannada has 265 rated films but only 5 with 50+ votes, so the vote rule applies to person rankings only; 46% of films have a known revenue; Chart.js's default `autoSkip` hides about half the names on "Top 50 Longest Films"; one tap on a phone both shows a tooltip and drills down.
- **The proposed changes overlap.** `dashboard-chart-access` and `stats-honest-averages` both edit `ChartBlock.tsx`; `chart-readability` and the I2 changes edit the same wrappers. Rebase whichever lands second.
- No new B-IDs; §6 rows 39–51 stay ☑.

## [0.21.0] - 2026-12-11

IDEAS.md Batch I1 (reviewed 2026-12-11): the OpenSpec changes `stats-scope-in-address`, `stats-explore-tab`, `stats-overview-honest` and `stats-chart-data`.
- Implemented and reviewed: `/simplify`, `/code-review` high (B283–B291, six of them in 0.20.0's code), `/security-review` (no findings).
- Tested with narrowed runs, which found B292 (tests only).
- All four archived 2026-12-11, with their delta specs synced into `analytics-drilldown` and `accessible-ui`.

### Added
- Stats scope in the address (`stats-scope-in-address`): `/stats?tab=ratings&year=1990-1999&genre=Drama` — the Release Year Range and any Movies filter, in the Movies address format. Back, reload and shared links keep the scope; edits replace the history entry.
- Movies: "Stats for these N movies" opens Stats scoped to the current filters and search.
- Stats shows the non-year scope as removable chips (with Clear all); the movie count beside the range opens Movies with the same scope.
- Stats hosts a movie details drawer (`stats-explore-tab`): a Top 10 name opens it; its tag drill-downs ignore the Stats scope.
- Top 10: Lowest Rated, Most Voted and Shortest Runtime; the chosen ranking is kept for the session.
- Stats chart cards (`stats-chart-data`): "Show data" shows the chart's figures as a table whose drillable rows are buttons (keyboard drill-downs), and "Download data as CSV" saves them; PNG exports carry the chart title and the Stats scope.
- The Decade × Genre heatmap shows counts, % of the decade or % of the genre, and a cell with movies drills down to that genre and decade.

### Changed
- Stats drill-downs carry the whole scope (`mergeDrilldown`); a click Movies filters can't express (a value outside a two-or-more-value "any" scope) shows an alert instead of navigating.
- The Stats empty state covers any scope: "No movies match this scope" with "Clear scope".
- Top 10 is an ordered list with formatted values ("7.3 / 10", "142 min", "36,110 votes"); Most Recent leaves out future-dated films; a blank director or genres leaves no stray separator.
- Stats Overview (`stats-overview-honest`): no count-up — the numbers show their final values at once; "Watch Time" is "Total runtime" (Minutes / Hours / Days / Years); unknown runtimes show "—", not 0; Longest/Shortest Runtime open their film (or Movies on a tie), Earliest/Latest Release open Movies for that year within the scope.

- The Dashboard and Stats share one lazy details drawer (`useLazyMovieDrawer()`), one CSV download (`downloadCsvText()`) and one preference reader (`readPref`/`writePref`, now also for the session). Chart data tables are built only when shown or downloaded.

### Removed
- Top 10 "Most Popular" (popularity is recorded at import and isn't comparable); a saved choice falls back to Highest Rated.

### Fixed
- Drawer tags list a repeated name once. A cast listing the same actor in two roles no longer clashes (B283).
- A drawer opened without an address closes when one of its tags filters the list (B284). Closing a drawer no longer goes Back from an entry that no longer names a movie (B285). The "Movie not found" notice clears when another movie opens (B286). An expanded overview no longer stays expanded on the next movie (B288).
- The Stats "can't be opened as Movies filters" notice is dropped, not just hidden, when the scope changes (B287).
- An IMDb lookup no longer offers an untitled result (B289).
- Top 10 "Most Recent" leaves out undated films with a future release year (B290).
- The horizontal bar chart reads its formatter at build time, per the chart wrapper rule (B291).

### Tests
- Unit 283 (new: `drilldownScope`, `topNMetrics`, `heatmap`, `overviewFigures`, `chartTable`).
- e2e 254 in `app.spec.ts`, 22 suites. New suites: Stats scope, Stats Explore tab, Stats Overview, Stats chart data.
- a11y 30 (15 views; new: scoped Stats, the Stats drawer, a chart data table).
- Narrowed runs 2026-12-11: unit 115/115, server routes 32/32, lint, type-check, build and `check:bundle` OK (landing 332.20 kB gzip, Stats first visit 50.60 kB), e2e 196 Chromium. The failures were B292 test bugs (fixed) or load flakes that passed alone.

## [0.20.0] - 2026-12-11

IDEAS.md Batch H (reviewed 2026-12-10): OpenSpec changes `movie-drawer-details`, `movies-sort-model`, `movie-drawer-navigation` and `tmdb-search-results`, implemented, reviewed (`/simplify`, `/code-review` high: B274–B279, `/security-review`: no findings) and tested (narrowed runs found B280–B282); all four were archived 2026-12-11, their delta specs synced into `movie-browsing`, `accessible-ui` and `movie-import-search`.

### Added
- **The details drawer shows everything the catalogue knows** (`movie-drawer-details`): tagline, overview (a long one folds behind "more"), original title when it differs, collection, writer, music, keywords as tags, certification, spoken languages, streaming, the day it was added, and box office and budget ("Unknown" when the catalogue has none, never "$0"), grouped into Story, People, Facts and Numbers. A column you added to the file yourself (say "Notes") is listed under "Other fields". Links to the movie on TMDB, IMDb and its trailer open in a new tab; each is built only from a value of the expected form, so a hand-edited cell can't become a script or a link to another site.
- **Each open movie has its own address** (`movie-drawer-navigation`): opening a movie on the Movies page adds `movie=<id>`, so Back closes the drawer, a reload or bookmark reopens it with the same filters and sort, and Ctrl-click or middle-click on a movie name opens it in a new tab. A link to a movie no longer in the catalogue says "Movie not found".
- **Browse and explore from the details drawer** (`movie-drawer-navigation`): Previous / Next (or ← / →) step through the list in its on-screen order with "2 of 42" in the header; the director, cast, genres, keywords, company and country are buttons that open the Movies list filtered to that value, from the Movies page and the Dashboard alike.
- **Add Movie tells same-name films apart** (`tmdb-search-results`): each result shows a short overview, its TMDB rating (when it has votes) and its original title when that differs. Pasting a TMDB or IMDb link (or an IMDb id like `tt0133093`) looks up exactly that film; a plain number such as "1917" is still a title search. Result counts and imports are announced to screen readers, and an added film offers "View", which opens its details on the Movies page.

### Changed
- **Sorting puts unknown values last** (`movies-sort-model`): "Rating (Low–High)" no longer opens with every unrated film, and blank runtimes, years, release dates or names come after the known ones whichever way you sort. Names sort numbers by value ("Part 2" before "Part 10"), ignoring case and accents.
- **One sort for the table and the grid** (`movies-sort-model`): the grid's "Sort by" offers the same fields as the table's columns, with a direction button; switching views keeps the sort, and it is in the address (`sort=vote-desc`) and kept for the session like the filters, so leaving Movies, reloading or bookmarking keeps it.
- Both side drawers share one glass style (`src/utils/glassDrawer.ts`, colours as `--drawer-*` theme variables); the details title uses the theme's text colour. The import's extra column names (`EXTRA_COLUMNS`, `KEYWORDS_COLUMN`, `DATE_ADDED_COLUMN`) moved to `src/types/movie.ts` with a `movieField()` reader; `server/tmdbRow.ts` re-exports them.

### Fixed
- Add Movie's "View" button and the light theme's green "Added" tag now meet 4.5:1 text contrast (B280, B281).

## [0.19.0] - 2026-12-10

IDEAS.md Batch G (reviewed 2026-12-10): OpenSpec changes `movies-filter-facets`, `movies-search-feedback` and `movies-revenue-and-view`, implemented, reviewed (`/simplify`, `/code-review` high: B266–B272, `/security-review`: no findings) and tested; all three were archived 2026-12-10, their delta specs synced into `movie-browsing` and `accessible-ui`.

### Added
- **More ways to filter the Movies list** (`movies-filter-facets`).
  - New filters in the Filters drawer: Actor, Country, Company and Keyword (every name in those columns, co-productions counted for each country), and a "Data quality" section with Missing data (poster, director, runtime, rating, release date) to find rows worth a "Refresh from TMDB".
  - Genre, Actor, Country, Company and Keyword each have an Any / All switch: "All" lists only films with every selected value ("Action and Comedy"). The chips say "(all of)".
  - Every option shows how many films it would list with the other filters applied; an option that would list none is disabled unless it is already selected.
  - The address carries the new filters (`actor`, `country`, `company`, `keyword`, `missing`, `all`); older bookmarks open exactly as before.
- **The Movies page remembers your view and page size** (`movies-revenue-and-view`): Table/Grid and each view's rows per page are kept in this browser once you change them; until then phones still open the grid.
- **The Movies page says how many films match** (`movies-search-feedback`): "42 of 1,989 movies" under the filter chips, announced politely to screen readers, and the Filters drawer's button reads "Show 42 movies" while you filter.

### Changed
- **The revenue filter can be aimed** (`movies-revenue-and-view`): its slider is spread by order of magnitude ($1M, $10M, $100M, $1B evenly spaced), so "$10M–$100M" is about a third of the track instead of 3 %; moved bounds round to two significant figures, the ends are still the data's exact span, and the handles announce dollar amounts. A key press now moves about 8 % ($1M → $1.1M) instead of a hundredth of the span.
- The Dashboard's Movies card reads "Search and filter every movie" (there is no compare feature), and the Filters "active" dot uses the theme's accent text colour, visible on the light theme (about 2:1 before, 3:1 needed).
- **Multi-word search** (`movies-search-feedback`): every word must match, each in any field and in any order, so "nolan 2010" or "tom hanks drama" now find their films; text in double quotes (`"star wars"`) is matched as one phrase. Single-word searches list what they listed before.
- The Movies filters are declared once (`src/utils/filterFacets.ts`) and applied by a pure `filterMovies()` (`src/utils/filterMovies.ts`); unit tests now check that every rating, vote and runtime bucket count equals the list its drill-down opens. `RUNTIME_BUCKETS` moved to `src/utils/chartBuckets.ts`.
- `/simplify` pass: the Filters drawer reads each filter's label, placeholder and section from `LIST_FACETS` (no second table), its option lists are built only once it has been opened and aren't rebuilt while you type in the search; the Movies list refilters from one `appliedFilters` value (no hand-kept dependency list); the "N movies" text comes from `formatMovieCount`; page sizes share `usePageSizePref` (`src/hooks/usePageSizePref.ts`); the range sliders share one commit rule (`clampRange`).
- The search's word rules moved to `src/utils/searchTokens.ts` (re-exported by `search.ts`), so the address encoding on the landing route can use them without the language table.
- Tests: 207 Movies/app e2e (was 197; new suite "Movies view and page size are remembered"), 222 frontend unit (was 184). `selectInDrawer` now checks the picked option's own tag (a second pick in a multi Select reported the first), and three drawer tests that run 25–30 s under a loaded parallel run are `test.slow()`.
- Narrowed runs 2026-12-10: unit 90/90 (7 files), lint and type-check clean, build + `check:bundle` OK (landing 330.59 kB gzip, Movies first visit 163.18 kB), e2e 98/98 (Movies, Filter Persistence, Filters in the address, Drill-down consistency and Mobile suites, 10 a11y scans, WebKit phone smoke) plus the Dashboard suite 31/31. The first run failed 27 tests: B273 below, plus the test faults above.

### Fixed
- **B266** — After an import, delete or background re-check moved the revenue span, the revenue slider's handles, tooltip and spoken amounts could point at the wrong dollars (or snap to the left end when the track turned linear); the slider now resyncs when its scale changes.
- **B267** — The new e2e test "options show their counts; a dead one is disabled…" tried to pick a disabled option and could never pass; it now makes the selected option dead with a search.
- **B268** — The Any/All switch worked with nothing selected, creating a hidden mode that reset the page and the ticked rows; it is now disabled until a value is picked.
- **B269** — The option count's description promised "films listed if chosen"; it is the films with that value given the other filters (wording fixed, numbers unchanged).
- **B270** — Quoted searches with extra spaces inside, or typed with curly quotes (iPhone Smart Punctuation), matched nothing.
- **B271** — A search of only quotes was written to the address as `q=""`, so a new tab dropped the saved session filters.
- **B272** — A repeated address value (`?genre=Drama&genre=Drama`, `?lang=EN&lang=en`) showed two chips that one Remove cleared together; repeats are now kept once.
- **B273** — Opening the Filters drawer crashed the Movies page ("Cannot read properties of undefined (reading 'map')"): the drawer built its option counts in the same render that first marked it opened, before the option lists existed. Never released; found by the narrowed e2e run.

## [0.18.0] - 2026-12-10

Gates closed 2026-12-10: `theme-system-choice` task 1.2 (`themeInit.test.ts` fails when `theme-init.js`'s fallback default is changed to light, passes once restored) and `hermetic-e2e-runs` 3.2/3.3. A clean full local e2e run on its own servers: 221/221 in 13.1 min (retries 0, Playwright's default workers, template catalogue); CI took 5 m 51 s for 211 tests with 2 workers (run 48349196590), and the real-catalogue run 9.7 min for 186 (`E2E_CSV`, 2026-12-09). No wall-clock time was recorded before the hermetic servers, so there is no before figure to compare; starting Vite and the API costs a few seconds per run.

IDEAS.md Batch F (reviewed 2026-12-10): OpenSpec changes `stat-value-contrast`, `dashboard-honest-highlights` and `dashboard-starting-points`. All five open changes (these three, `theme-system-choice` and `hermetic-e2e-runs`) were archived 2026-12-10, their delta specs synced into `dev-quality-gates`, `design-system`, `movie-browsing`, `accessible-ui` and `dashboard-layout`.

### Added
- **Two ways in from the Dashboard** (`dashboard-starting-points`).
  - A fourth highlight, "Last Added": the film added to the catalogue most recently (its last row), with the day it was added when the row records one, else "Latest in catalogue". Click opens its details.
  - "Pick something to watch" in the Highlights header opens the details of a random well-rated film (rated 7+, with Top Rated's vote-count rule, already released); pressing it again picks a different one. It's hidden when no film qualifies.

### Changed
- **Dashboard highlights say what they mean** (`dashboard-honest-highlights`).
  - "Most Voted" replaces "Most Popular": it ranks by vote count and shows it ("36,110 votes"). TMDB popularity is recorded when a film is imported, so the old card mostly showed the latest imports.
  - Films dated after today (announced films from Add Movie) no longer appear as Newest Release or in Recent Releases, and the release trend never runs past the current year. They still count in Total Movies and everywhere else.
  - Every stat card now opens the Stats tab behind its figure: Total Movies → Overview, Average Rating → Ratings, Average Runtime → Runtime (Total Box Office → Box Office, as before).
  - Recent Releases' empty text reads "No released movies yet".
  - All Dashboard figures come from one pure `computeDashboard(movies, today)` (`src/utils/dashboardData.ts`) with unit tests.

### Tests
- 63 unit tests (121 → 184: `statAccents.test.ts` 45, `dashboardData.test.ts` 18); 11 e2e tests (186 → 197 in `app.spec.ts`): three stat-card destinations, future-dated films, Most Voted, Last Added (2), the random pick (3). Narrowed runs 2026-12-10: unit 74/74, lint and type-check clean, build + `check:bundle` OK (landing 329.65 kB gzip), e2e 63/64 (the WebKit phone smoke test timed out under load and passed alone, B264).

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **Stat values readable on the light theme** (`stat-value-contrast`). The Dashboard stat cards and the Stats Overview metric values were painted in bright accents that reached only 1.5:1–3.0:1 on the light glass. On light each value now uses a darker shade of the same hue (4.5:1–7.1:1); dark is unchanged, and borders and icons keep the bright accent. The pairs live once in `STAT_ACCENTS` (`src/utils/chartTheme.ts`); an accent without a shade is a type error, and `tests/unit/statAccents.test.ts` checks every ratio (the WCAG helpers moved to `tests/unit/contrast.ts`, shared with `themeTokens.test.ts`).

## [0.17.0] - 2026-12-09

IDEAS.md Batch E (reviewed 2026-12-09): OpenSpec changes `catalogue-load-resilience`, `theme-system-choice`, `movie-numbers-layer` and `filters-in-url`, all implemented. A `/simplify` pass, a `/code-review` (high) and narrowed test runs (the changed unit files; the affected e2e suites) found B253–B263 (`BUG_BACKLOG.md` §3ad): all fixed but B262 and B263, which are open. The four changes stay open until their full-suite runs and CI pass on this release. `bundle-composition-guard` and `e2e-a11y-and-webkit-smoke` (0.15.0) were archived 2026-12-09 after CI went green on `ca17799`; `hermetic-e2e-runs` still waits on its gate (reworded: a green CI run with 0 flaky tests plus one clean full local run) and its timings.

### Added
- **Filters live in the address** (`filters-in-url`). The Movies page's URL always shows its active filters, e.g. `/movies?q=nolan&genre=Drama&year=2010-2015&vote=7-10`; no filters = bare `/movies`.
  - A filtered view can be bookmarked, reloaded or opened in a new tab; filters survive a reload even with site storage blocked.
  - Editing filters rewrites the address without adding history entries, so Back leaves the page.
  - Drill-downs (Dashboard, Stats) open such an address as a new history entry: Back returns to the chart, and a reload keeps the filter. They no longer pass filters in router state (lint now bans that everywhere).
  - An invalid parameter (`year=banana`) is ignored and the others still apply; ranges are clamped to the data, and the address is corrected to match.
  - A bare `/movies` still restores the session's filters, and a new tab still starts clean.
- **Theme follows the system again on request** (`theme-system-choice`). The theme button cycles System → the opposite of the OS theme → the OS theme → System, so the first click still switches theme. Its name says the current setting and the action ("Theme: follows system (dark). Switch to light mode"), and its icon shows the next setting. Choosing System removes the saved choice. A theme change in one tab reaches the app's other open tabs at once.
- **Quiet re-check when you come back** (`catalogue-load-resilience`): when the tab becomes visible and the last load is over a minute old, the catalogue is re-checked in the background, with no spinner and no error if the server is down. New rows from another program appear with sort and page kept; an unchanged catalogue (same `ETag`) redraws nothing.
- Tests: 26 unit tests (95 → 121: `filterUrl.test.ts` 9, `movieNumbers.test.ts` 7, `moviesLoad.test.ts` 7, `themeInit.test.ts` 3); 16 e2e tests (195 → 211):
  - a new "Filters in the address" suite (9 tests);
  - theme cycle, button name and cross-tab sync (3 tests);
  - server start-up retry, unreachable message, stopped server on refresh, tab-return re-check (4 tests).

### Changed
- **A server that isn't running is retried, then named** (`catalogue-load-resilience`). A first load that gets no answer, a proxy `502`/`504`, a `500` with no error text or a `503` is retried after 0.5, 1, 2 and 4 s (about 7.5 s in all) with the skeleton up, replacing the single `503` retry. If it still fails, the page says "Can't reach the catalogue server" and names `npm run dev` / `npm start`, also when a background refresh fails. A server error with text still shows at once. The decisions live in one pure module (`src/contexts/moviesLoad.ts`).
- **One parser for catalogue numbers** (`movie-numbers-layer`): `movieNumbers(movie)` (`src/utils/movieNumbers.ts`) parses year, vote, vote count, runtime, revenue, budget, popularity and release date once per row, with one rule for unknown values. No visible change; pages, charts and filters can no longer parse a field differently.
- The theme rule (saved choice, else OS, else dark) is one function (`src/theme/resolveTheme.ts`); a unit test runs `public/theme-init.js` against it for every saved value × OS setting, so the pre-paint script can't drift.
- `/simplify` follow-ups: Box Office and the vote averages on Dashboard, Ratings, Runtime and People read `movieNumbers()` too; both Movies views sort numbers through one `compareByNumber()`; the address → filters step is one `filtersFromAddress()`; the e2e storage-blocking setup is one `blockStorage()` helper.
- E2E checks that the Movies page opened now accept a query string (`expectMoviesPage()` in `tests/helpers.ts`).

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **Clicking Movies in the navigation on a filtered Movies page** no longer adds a duplicate history entry (the first Back did nothing); the filters stay (B253).
- **A runtime bar and its drill-down list the same films** again: runtimes are read in whole minutes, so a 59.5-minute film counted in "< 60 min" is no longer hidden by `runtime=0-59` (B254).
- Back/Forward between two filtered Movies views no longer writes the previous search into the entry for 300 ms (B255); `?lang=EN` in the address now matches English films (B256); the Movie ID column sorts through the shared number parser (B257); clearing another storage area no longer resets the theme to System (B258).
- Found by the test runs before any commit: the address sync lost its `?` after the `/simplify` pass (B259); `selectInDrawer` could see the previous dropdown still closing (B260); an e2e test expected a range covering all the data to stay a filter (B261).
- **The WebKit phone smoke test hung in CI** (B250). Headless WebKit on Linux can stop firing `requestAnimationFrame`, which stalls Playwright's "stable" check. CI now runs the WebKit project headed under `xvfb-run`; CI is green again.
- CLAUDE.md lists every open OpenSpec change again (B240). Open in `BUG_BACKLOG.md`: B262 (Stats nav link on `/stats?tab=…` adds a duplicate history entry, older than this release) and B263 (one e2e timeout under load).

## [0.16.0] - 2026-12-09

IDEAS.md Batch D (app shell): OpenSpec changes `shell-theme-contrast`, `sidebar-nav-links`, `reduced-motion` and `tmdb-attribution`, all archived 2026-12-09. A `/simplify` pass, a `/code-review` (high) and the first test runs found B245–B252 (`BUG_BACKLOG.md` §3ac): all fixed but B250, which is open, and B246, which is accepted.

### Added
- **Reduced motion** (`reduced-motion`). The app follows the OS "reduce motion" setting, live, with no in-app toggle:
  - antd transitions are off (drawers, modals, tabs);
  - charts drawn after the setting turns on don't animate (charts already on screen keep their animation until redrawn, B246);
  - the hover lift on stat and grid cards doesn't move (the shadow and border still change);
  - Stats Overview shows its final numbers at once instead of counting up.
- **TMDB credit in the Add Movie dialog** (`tmdb-attribution`): "This product uses the TMDB API but is not endorsed or certified by TMDB", with a link to TMDB, as TMDB's terms require.
- **Shell colours have one source** (`shell-theme-contrast`, `src/theme/tokens.ts`): the antd theme, Sidebar and TopBar read them, and `tests/unit/themeTokens.test.ts` fails if `index.css` or `index.html` drifts from them, or if a shell text colour drops below 4.5:1.
- Tests: 11 unit tests (84 → 95: `themeTokens.test.ts`); 9 e2e tests (186 → 195):
  - a new "Reduced motion" suite (4 tests);
  - sidebar links: roles, keyboard, a collapsed tooltip on focus, and focus kept when the sidebar collapses (4 tests);
  - the TMDB notice (1 test).

### Changed
- **The sidebar's sections are a list of links** (`sidebar-nav-links`), not an antd `Menu` (`role="menu"` is for command menus):
  - Tab moves between links, and the current one is marked `aria-current`;
  - collapsed, each link is an icon with its name as the accessible name and in a tooltip on hover and keyboard focus;
  - the dark theme keeps the current link's 3 px accent bar;
  - Menu left the landing page: `vendor-antd-shell` 107.43 → 101.23 kB gzip (−6.2 kB), landing JS 333.04 → 327.48 kB gzip (−5.6 kB);
  - Movies' first visit grows 155.60 → 161.74 kB gzip, because antd Table's filter dropdown still uses Menu there.
- **A page that failed to download** says the app may have been updated and puts "Reload page" first.
- Sidebar and bottom nav share one list of sections (`src/components/navItems.tsx`).

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **The whole-app error screen was unreadable in dark mode** (B243, 1.08:1). It is plain HTML now (`AppCrashBoundary`, no antd), styled from the theme variables, with one "Reload page" button.
- **The top bar's movie count failed contrast on the light theme** (B244, 2.57:1). It uses the theme's accent text colour now (5.4:1).
- A focused sidebar link no longer loses keyboard focus when the sidebar collapses or expands (B248).
- Dev only: hot-reloading `App.tsx` under reduced motion could switch chart animation off for good (B247).
- Tests:
  - the reduced-motion Overview test can now fail (B245);
  - the flaky "90-minute movie" drill-down test is fixed (B251);
  - the Stats refresh tests no longer time out under load (B252).

### Known issues
- The WebKit phone smoke test fails in CI but passes locally (B250). Until it is fixed, CI is red at the e2e step; every step before it passes.

## [0.15.0] - 2026-12-09

IDEAS.md Batch C (dev tooling and test quality): OpenSpec changes `hermetic-e2e-runs`, `bundle-composition-guard`, `lint-codebase-rules` (archived 2026-12-09) and `e2e-a11y-and-webkit-smoke`. A `/simplify` pass, a `/code-review` (high) and `npm audit` on the diff found B227–B240 (BUG_BACKLOG §3aa); all are fixed except B240, a docs note that closes when the last three changes are archived. Verified: lint, type-check, 84 unit tests, 227 server tests, and full e2e runs on Chromium and WebKit. The first full run had 3 failures of 186: two grid-card selectors this release had renamed, and a flaky trend-click test; all three were fixed. Two later full runs passed 186/186: one with `npm run dev` running alongside (`src/movies.csv` unchanged), one on a copy of the real catalogue (`E2E_CSV=src/movies.csv`, 9.7 min, original unchanged). A third found the WebKit smoke test's genre pick failing (B242), fixed and re-checked on its own. The last fixes (B241, B242, the trend-click test) have had targeted checks only, no full run since. `hermetic-e2e-runs` tasks 1.3 and 2.3–2.6 are done; still open: 3.2 (three clean full runs in a row), 3.3 (timings) and green CI for the three open changes. `build` and `check:bundle` were not re-run after the accessibility fixes.

### Added
- **Accessibility scans in the e2e suite** (`tests/a11y.spec.ts`, 24 tests): axe (`@axe-core/playwright`, WCAG 2.1 A/AA) scans the Dashboard, the Movies table, grid, movie drawer, filters drawer and Add Movie dialog, and every Stats tab, in dark and light. A serious or critical violation fails the run unless `A11Y_ALLOWLIST` (`tests/helpers.ts`) covers it. Each entry names the scans it applies to, and a scan fails on its own entry once that entry stops matching. Each test attaches the full axe report.
- **Phone smoke test on WebKit** (`tests/smoke.mobile.spec.ts`, Playwright project `webkit-mobile`, iPhone 13 profile): Dashboard, bottom nav, search, a movie's drawer, a genre filter, a Stats tab, theme toggle. CI installs WebKit next to Chromium.
- **Hermetic e2e runs.** `npm run test:e2e` starts its own API (port 5100, `scripts/e2e-api.mjs`) and Vite (3100), and never reuses a running server. The API serves a fresh copy of `public/movies.template.csv`, or of the file `E2E_CSV` names, from `<os temp>/movie-dash-e2e`. The copy is deleted by the run's `globalTeardown` and wiped again when the next run starts. A busy port fails the run at once. `vite.config.ts` reads the proxy port from `API_PORT` (default 5000). Tests run fully parallel; a local failure keeps its trace. CI no longer seeds a CSV.
- **Bundle composition guard.** `npm run check:bundle` (now `scripts/check-bundle.ts`, with its checks in `scripts/bundleChecks.ts`) also fails if any of these happens:
  - a Movies/Stats-only module or the entry of a heavy antd component (table, drawer, modal, slider, segmented, popconfirm, message, notification) lands on the landing route;
  - a named vendor chunk is missing;
  - chunks import each other in a cycle;
  - the Movies (200 kB), Stats (60 kB) or movie-drawer (50 kB gzip) first visit goes over its budget.

  The build writes `dist/.vite/chunks.json` (chunk → modules); `-- --list <chunk>` prints one. In CI the size table goes to the job summary.
- **Lint enforces the codebase rules** (`eslint.config.mjs`, each message gives the reason):
  - in `src/`: no antd `List`, no bare `React.lazy`, no `presetFilters` in `navigate` state, no comma `split` outside `statsHelpers.ts`;
  - in `server/`: no `isAxiosError` outside `tmdb.ts`, no global `fetch`, no raw error object passed to `console`/`logger`;
  - in specs: no `nth-child` and no antd-5 tab class names;
  - `npm run lint` also fails on any `@media` in `src/**/*.css` (`scripts/check-no-media.mjs`).

  `tests/unit/lintRules.test.ts` proves each rule fires.
- `API_RATE_LIMIT`: requests per minute per client on `/api` (default 300; anything other than a whole number ≥ 1 stops the server at startup). The e2e API raises it, because every test worker reaches the API through Vite's proxy as one client (B233).
- Tests: 20 unit tests (64 → 84: `bundleChecks.test.ts`, `lintRules.test.ts`), 8 server tests (219 → 227: `parseRateLimit`), 25 e2e tests (161 → 186: 24 accessibility scans, 1 WebKit smoke test).

### Changed
- **Accessible names follow the visible text** (B229). Stat cards, Highlight cards and Recent Releases are named by their content (icons hidden, posters decorative, ", view details" added for stat cards) instead of an `aria-label` that read differently. A Movies grid card is no longer one big button. Its movie name is the button ("View details for X"), described by the card's other details, and a click anywhere on the card still opens the movie.
- **Every chart canvas is an image named by its card title** (B228): `useChartA11yProps()` in each chart wrapper, with the title provided by `ChartBlock` and the Dashboard's mini-chart card.
- **Contrast meets WCAG AA in both themes** (B230). Visible changes:
  - light-theme primary buttons use `#4f46e5`;
  - dark-theme primary buttons keep `#818cf8` with dark text;
  - light-theme danger colour is `#dc2626`;
  - placeholders and `Empty` text use darker tokens;
  - light-theme secondary and muted text are darker (opacity 0.78 / 0.66, was 0.6 / 0.4), and so is dark-theme muted text (0.52, was 0.4);
  - the drawer's revenue colour has a darker light-theme variant;
  - the dark-theme purple genre tags and light-theme gold/green rating tags get readable text colours.
- `.gitignore` ignores every `*.tmp.*` throwaway, the pattern ESLint already skips.
- README, CLAUDE.md, features.txt and IDEAS.md updated. The main spec `dev-quality-gates` gains "Lint enforces the documented code rules".

### Removed
- `scripts/check-bundle.mjs` (replaced by `check-bundle.ts`); the e2e launcher's 24-hour sweep of stale temp folders (B232 made it unnecessary).

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **A full copy of the catalogue could be left in the temp folder** (B232). Playwright force-kills its web servers, so the e2e launcher's own cleanup never ran. With `E2E_CSV=src/movies.csv`, the user's whole catalogue stayed in `%TEMP%`.
- **`npm audit` failed CI** (B239): `cross-spawn` (critical, Windows command injection) and `react-router` 8.0–8.5.0 (high). `npm audit fix` moved the lockfile to `cross-spawn` 7.0.6 and `react-router` 8.5.3.
- Two lint rules missed cases: an error object passed as a `?:`/`&&`/`||` branch (B235, how B234's raw error print passed lint), and a comma `split` written as a regex or a variable (B236).
- The a11y spec's unused-allowlist warning was unreliable and forced the spec into one worker (B237): replaced by per-scan allowlist entries.
- The server's boot catch printed a raw error object (B234). README/CLAUDE.md drift from the Batch C work (B238).
- **A busy e2e web port left the catalogue copy behind** (B241): the API started first and copied the catalogue, then Vite failed and Playwright skipped `globalTeardown`. Vite now starts first, so a busy web port fails before anything is copied.
- **The WebKit phone smoke test sometimes failed to pick a genre** (B242): on touch-emulated WebKit the option click didn't always register. `selectInDrawer` now picks by keyboard (arrow to the exact option, then Enter) and skips antd's "+ N ..." overflow tag when reading the result.
- The "click well above a release-trend point" e2e test aimed at estimated pixels and hit a neighbouring year under a loaded parallel run. It now aims at the "2020" axis label's drawn position (`canvasTextX()`).

## [0.14.0] - 2026-12-08

IDEAS.md Batch B, OpenSpec changes `import-extended-columns`, `retire-python-tools` and `movies-csv-path`, all archived 2026-12-08. Verified: lint, type-check, build, `check:bundle`, 219 server tests, 64 unit tests and the full e2e suite (161, against the template through `MOVIES_CSV`; e2e ran before the review fixes below, which touch only server code it mocks). Checked by hand: the import's new columns against 5 rows the Tk app stored (29 of 30 values equal; one `Writer` list differs only in order, following TMDB's current crew order) and `MOVIES_CSV` set to a file, a directory, a missing folder and unset. A `/simplify` pass and a `/code-review` (high) of the diff followed; its findings are B221–B226 (BUG_BACKLOG §3z), all fixed.

### Added
- **Import and Refresh fill the 12 optional catalogue columns.** `IMDb ID`, `Original Title`, `Overview`, `Tagline`, `Collection`, `Spoken Languages`, `Writer`, `Music Director`, `Trailer URL`, `Certification` and `Streaming (IN)` are built from the same single TMDB request (`append_to_response=credits,keywords,videos,release_dates,watch/providers`); the import also stamps `Date Added` (local time, `YYYY-MM-DD HH:mm`), which a refresh never changes. Each column is stored only when the file's header has it. A missing or malformed part of the response leaves only its own columns blank.
- **`MOVIES_CSV`**: optional path of the catalogue file (default `src/movies.csv`; a relative path is resolved against the working directory). Backups, temp files and the raw download follow it. A directory, or a file in a folder that doesn't exist, stops the server at startup with a one-line message; a file that doesn't exist yet is an empty catalogue. The server logs the resolved file when the variable is set. `data/` is gitignored as the suggested in-repo location.

- 31 server tests (188 → 219): the new `tmdbRow.test.ts` (row builder, column set, template header), `MOVIES_CSV` path checks in `bootstrap.test.ts`, and extended-column cases in the import, refresh and restore tests.

### Changed
- A catalogue file the app creates now has all 30 columns (`NEW_FILE_COLUMNS`, `server/catalogueStore.ts`) instead of the 17 UI columns plus `Keywords/Tags`; `public/movies.template.csv` has the same header. Existing files are not changed.

### Removed
- **The Python tools are retired; the web app is the only catalogue writer.** Deleted: `movie-search.py`, `backfill_posters.py`, `catalogue_io.py`, `tests/python/` (43 tests), `requirements.txt`, `requirements-dev.txt`, `server/__tests__/printImportRow.ts`, and CI's Python setup, `ruff` and `unittest` steps. Add Movie and Refresh from TMDB cover their jobs; the scripts stay in git history (0.13.0). Not carried over: the language-filtered TMDB scan and saving several results from one listing.
- Specs: the 12 offline-tool requirements in `catalog-persistence`, the two-writer parity requirement in `catalog-data-format` (its keyword rules remain) and the Python half of the formula-rule gate in `dev-quality-gates`.
- The server's reload-if-changed, fingerprint and BOM/line-ending handling are unchanged: hand edits and Excel still change the file under it.

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **On Linux and macOS a `MOVIES_CSV` under a regular file got past the startup check** (B221). `stat` reports `ENOTDIR` there (`ENOENT` on Windows), which was treated as an unknown error, so the server started and the catalogue routes answered 500. It is now a one-line startup error naming the file that should be a folder.
- **`Writer`, `Music Director` and `Streaming (IN)` could repeat a name** (B222): names were de-duplicated before being trimmed, so `"Ann"` and `"Ann "` both took one of the three `Writer` slots. Names are now cleaned the way the cell stores them (`cleanName()`, `server/catalogueStore.ts`) before de-duplicating.
- `IMDb ID`, `Original Title`, `Tagline` and `Collection` are stored on one line, like `Overview`, so a TMDB value ending in a line break no longer makes a two-line CSV cell (B223). The trailer key is URL-encoded (B224). `MOVIES_CSV` errors quote the trimmed value (B225).
- Two new tests asserted the wrong thing (B219, B220): the backup-name regex had lost its backslashes, and the malformed-part test treated a string as malformed for plain-text fields.
- Docs: BUG_BACKLOG §6 no longer tracks the deleted `printImportRow.ts` and `test_catalogue_io.py` and gains row 116 (`tmdbRow.test.ts`); the server test count is updated (B226).

## [0.13.0] - 2026-12-08

Six feature changes from `IDEAS.md` Batch A (server runtime), each an OpenSpec change archived 2026-12-08: `split-catalogue-store`, `catalogue-safety-net`, `import-keywords-parity`, `server-access-control`, `tmdb-search-and-images`, `catalogue-maintenance-ops`. Verified by a targeted run: lint, type-check, all server, unit and Python tests, and 36 of the 161 e2e tests (Add/Delete/Bulk/Refresh/Export/Grid). `build`, `check:bundle` and the full e2e suite were **not** re-run for this release, and the new modules have had no `/code-review` or `/security-review` yet (BUG_BACKLOG §6 Batch P).

### Added
- **Undo for delete.** After a delete the drawer's notice offers **Undo** for 10 seconds. The server remembers the last 20 deleted rows in memory (lost on restart); `POST /api/movies/:id/restore` appends the row again (`404` nothing remembered, `409` already back).
- **Backups before every full rewrite.** A delete, bulk delete or refresh first copies the catalogue to `src/.backups/movies.<timestamp>.csv` and keeps the newest 5. If the copy fails, the rewrite is refused and the file is left as it was. `src/.backups/` is gitignored.
- **Download catalogue file** (Movies toolbar, `GET /api/catalogue/file`): `src/movies.csv` byte-for-byte, unlike the filtered Export CSV. Works even while the file can't be parsed.
- **Refresh from TMDB.** Tick rows in table view (or use the drawer's button) to re-fetch votes, revenue, posters and the other TMDB values. `POST /api/movies/refresh` takes 1–50 ids, fetches 4 at a time and does one rewrite; `Movie ID`, columns the import doesn't produce and any stored value TMDB returns blank are kept. Each id reports `refreshed`, `not_found` or `failed`.
- **Bulk delete.** `POST /api/movies/bulk-delete` removes 1–200 ticked movies in one rewrite (one backup); each can still be undone. A closable summary under the toolbar reports the outcome of a bulk action.
- **Search by director, and choose between people with the same name.** Add Movie has an Actor/Director toggle. A person search says whose films are listed ("Showing films for X") and lists up to 5 other matching people to switch to. `GET /api/tmdb/search` takes `person`, `role=cast|director` and `personId`; the old `actor` parameter still works.
- **Posters load at a suitable size.** Thumbnails, cards and search results request the smallest TMDB size that fits plus a 2x variant (`posterSrc()`, `src/utils/posterSize.ts`) instead of the stored `w500` file. The stored `Poster URL` is unchanged; the drawer's preview opens the stored full size.
- **The in-app import fills `Keywords/Tags`**, as `movie-search.py` does, when the file has that column (the column is never added). The import now makes one TMDB request (`append_to_response=credits,keywords`) instead of two, and whole-number `Popularity Score`/`Vote Average` keep their `.0`. A Python test runs both row builders on the same response and compares them.
- 70 server tests (118 → 188), most in four new files: `catalogueStore.test.ts`, `recovery.test.ts`, `maintenance.test.ts`, `hostCheck.test.ts`. 8 e2e tests (153 → 161), 4 unit tests (60 → 64, `posterSize.test.ts`), 1 Python test (42 → 43, `WriterParityTests`).
- Three new main specs: `catalogue-recovery`, `catalogue-maintenance`, `movie-import-search`; requirements added to `catalog-data-format`, `server-exposure` and `movie-browsing`.

### Security hardening
- **Host-name allowlist (DNS-rebinding guard).** A request whose `Host` header isn't `localhost`, `127.0.0.1`, `[::1]`, the listen address or an `ALLOWED_HOSTS` entry gets `421 Misdirected Request` before any route runs. A hostile page whose name is pointed at `127.0.0.1` would otherwise be same-origin with the API. On by default; off only for `HOST=0.0.0.0` without `ALLOWED_HOSTS`, which logs a warning at startup. This reverses the 2026-11-04 decision to leave DNS rebinding unfixed.

### Changed
- `server/app.ts` is split: `catalogueStore.ts` owns the CSV file and the in-memory rows (load, op queue, append, rewrite, an `id → row` index), `routes/catalogue.ts` and `routes/tmdb.ts` hold the routes, `hosting.ts` the static app, `tmdbRow.ts` the TMDB → row mapping. `app.ts` only wires them together. Only the store's transaction handle can write, so routes no longer assign catalogue state.
- `MovieDrawer` shows the catalogue's current copy of the selected movie, so a refresh appears without re-opening it.
- README, CLAUDE.md, features.txt and `.env.example` (`ALLOWED_HOSTS`) updated; `IDEAS.md` marks the ideas now built.

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **A malformed TMDB list during import was reported as a TMDB outage** (B216). Building the row ran inside the TMDB `try`, so a non-array `genres` answered `502 "TMDB request failed"` instead of the generic `500`. Introduced and fixed within this release; the existing hardening test caught it.
- Two new tests asserted the wrong thing (B217, B218): a request with no `Host` header is answered `400` by Node before the app sees it (the test now also calls the guard directly for its `421`), and Express sends the download's `filename` unquoted.

## [0.12.1] - 2026-11-23

Review of §6 Batch O (rows 86–101): the modules added in 0.11.11–0.12.0 plus config and entry files that were never tracked. `/code-review` (high) found B201–B208 (BUG_BACKLOG §3w), all fixed or documented; `/security-review` found nothing at ≥ 8 confidence. All 101 tracked modules are now reviewed. The last spec scenarios with no test (BUG_BACKLOG §4) are covered, so §4 is empty.

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **A failed first load left the tab title stale and announced no page change** (B202). Each page now renders its heading above `LoadingError`, so the heading, tab title and focus behave the same while loading, on a load error and with data (the skeleton's placeholder title bar is gone).
- **The selected Stats tab was hard to read on the light theme** (B203, about 2.8:1 contrast). It is `#4f46e5` there; dark keeps `#818cf8`. The colour comes from antd's `Tabs` tokens in `ConfigProvider`; the `!important` tab rules in `index.css` are gone.
- **More light-theme navigation text was low contrast** (B209, B210): the selected Sidebar item and mobile bottom-nav item, and a hovered Stats tab, now use `#4f46e5` on light (a light `Menu` token, a `--accent-text` CSS variable, `itemHoverColor`).

### Security hardening
- The CI workflow's token is read-only (`permissions: contents: read`, B204).
- `robots.txt` asks crawlers to stay out (`Disallow: /`, B205): a personal dashboard with no login.

### Changed
- `EmptyState` drops its unused `isDark` prop (B208).
- `/simplify` pass over the 0.12.1 diff:
  - e2e canvas sweeps are cheaper: `findPointer` stops at the first hit again (via `pointerRuns`' new `limit`), `isPointerAt` reads the cursor in the same round trip as its frame wait, large targets sweep in 8 px steps, and the 90-minute test re-checks the bar it already found instead of sweeping again.
  - New `mockDelete()` helper in `tests/helpers.ts` replaces 7 copies of the `DELETE /api/movies/:id` route mock; `yearRows()` moved to module level and reused; the slider drag uses Playwright's `steps`.
  - The Stats crash wrapper asserts it was served, so a route that stops matching fails instead of testing nothing.
  - `allowScripts.test.ts` checks every esbuild copy in the lockfile, not only the top-level one.
  - A follow-up `/code-review` found B209–B215 (BUG_BACKLOG §3x), all fixed: the two contrast items above; the export column test moved to a unit test of the new pure `moviesToCsv()` (the e2e version couldn't fail, since `normalizeMovie` fills every column), with a quote-aware CSV split (B211); `mockDelete` gives a non-2xx status an error body by default (B212); the Other-slice and Unknown-bar tests click only where the element is drawn (`firstPaintedX`, B213); the light-tab test uses a role query (B214); features.txt says `robots.txt` stops crawling, not indexing (B215).
  - Skipped: an `exportCsvRows()` helper (the other export tests parse differently on purpose), a shared "not drillable" assertion for the Other/Unknown tests (two short copies), a theme-dependent `colorPrimary` for every accent use (a visual change across the app), a route-level title/focus map (bigger redesign), and the remaining `isDark` props that only feed `getCardStyle` (outside this diff).
- A module that throws while loading is still reported as a failed download (B201, the same as B192, kept by choice). This is now documented in `retryableLazy` and CLAUDE.md, whose claim that every drawer crash reaches the error view is narrowed to render crashes.
- README, CLAUDE.md and features.txt updated; `BUG_BACKLOG.md` §3w added, §6 Batch O ticked, §4 emptied, the stale "Suggested grouping" diagram removed and the §3 headings updated to their archived changes.

### Added
- 18 e2e tests (135 → 153): the light-theme tab colour (B203); a failed first load still naming the page; and for the §4 gaps: navigating away from / re-opening a crashed page, all site storage blocked, a first visit on a light-mode OS, delete from page 3 keeping sort and page, a slider drag applied once, two imports in flight, the 90-minute and "> 180 min" runtime buckets, a decade partly outside the year range, an "Unknown" bar not navigating, a co-production counted per country, Dashboard sections in order, Total Movies emphasis, a genre slice drill-down and the Other slice not clickable. `findPointer` moved to module level beside a new `pointerRuns` canvas sweep.
- 4 frontend unit tests (56 → 60): `tests/unit/exportCsv.test.ts` (columns from every row incl. a first row without Poster URL, guarded header names; B211); 7 + Other categories get distinct colours (`makeDoughnut`/`makePolar`); `tests/unit/allowScripts.test.ts` fails if the lockfile's esbuild moves without `package.json`'s exact `allowScripts` entry (B206). `search.test.ts` gains accented language-name cases (B207).

## [0.12.0] - 2026-11-23

Clears the rest of `BUG_BACKLOG.md` §1–§3: every remaining item is fixed or closed. A `/simplify` pass and a `/code-review` (high) of the result follow; that review's findings (B194–B200, §3v) are fixed too. Full e2e 135/135.

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **A page whose code failed to download couldn't be recovered without a full reload** (B10). React.lazy caches a rejected import, so "Try Again" re-threw the same error. Movies, Stats and the Dashboard movie drawer now load through `retryableLazy()` (`src/utils/retryableLazy.ts`): a failed download is wrapped in `ChunkLoadError` and a fresh lazy is queued, applied when the error view clears. The route error view shows a connection message plus **Reload page** for it; its Try Again retries at once, without waiting on the catalogue (B197).
- **"Try Again" re-rendered before the catalogue reloaded** (B11). `refetch()` now returns a promise; after a crash the error view (button spinning) stays up until the reload finishes. A late reload can no longer clear a newer error (B196).
- **The outermost error view couldn't recover** (B23): its Try Again reloads the page, and the crashed tree is no longer re-rendered before the reload (B198).
- **Search didn't ignore accents** (B20): `amelie` finds *Amélie*. Each movie's folded text is cached and the term folded once per search.
- **Names containing a comma split into fake categories** (B147). The in-app import and `movie-search.py` replace a comma inside one name with a space before joining (`joinNames()` / `catalogue_io.join_names()`); existing rows aren't rewritten.
- **Language case/whitespace variants counted as separate languages** (B146). The server trims and lower-cases `Language` when it loads the CSV, so `EN` and ` en` are `en` in the API and every chart. The next in-app delete persists the normalised codes.
- **White flash before first paint, light browser chrome in dark theme** (B35). `public/theme-init.js` applies the saved/OS theme before React mounts, with an inline base colour and `color-scheme`.
- **Recent Releases could show a heading over an empty list** (B195): "No dated releases" when no movie has a parseable date.
- **The browser tab kept the previous page's name** (B33, B200). Each page names the tab ("Movies · MovieDash"); a failed route shows "Something went wrong".

### Accessibility
- Page headings take focus after an in-app navigation so screen readers announce the new page (B33); the first page of a visit keeps normal focus, even after Stats rewrites `?tab=` or a reload (B194, `src/utils/firstPage.ts`). New `PageTitle` component, also on the 404 page.
- The Sidebar collapse toggle is a real keyboard-operable button named "Collapse/Expand sidebar" with `aria-expanded` (B12); the desktop menu is a `<nav aria-label="Main">` landmark (B32).
- Filter chips are a named list, each with a real "Remove <chip>" button instead of antd's unfocusable "Close" icon (B28).
- Range-slider handles are named ("Release year minimum/maximum", B29).

### Changed
- antd `List` (deprecated in v6) replaced by plain lists on the Dashboard and in Add Movie (B49).
- Create React App leftovers removed: `favicon.ico`, `manifest.json`, `logo192/512.png` (B36), replaced by `favicon.svg`; the CRA entries are gone from `.gitignore`.
- Chart wrappers take their text/grid/tick colours from `chartInk(isDark)` instead of hardcoding them (B40).
- Shared stats helpers `splitNames`, `topN`, `topBy`, `topAverages`, `averagesBy` replace duplicated aggregation code across the Stats tabs, drawer, grid and filters (B41); `Actors/Actresses` joins `MULTI_VALUED_FIELDS`.
- `docs/screenshots/` regenerated from the template CSV (B47).
- e2e selectors moved off layout and antd internals onto helpers (`filterChip`, `columnCells`, `searchResult`, `exportCsv`) (B50).
- Server tests are type-checked (`server/tsconfig.test.json`, run by `type-check:server`) (B38).
- `DEFAULT_FILTERS` lives in `src/types/movie.ts`.
- `/simplify` pass: one `clearError()` in `ErrorBoundary` with a generic `onClear` prop; Language normalisation moved from the client to the server; shared e2e helpers; skipped items are listed in BUG_BACKLOG.
- The "Added" tag's margin override in Add Movie is now a documented exception (B199).
- Landing JS is about 332 kB gzip (was ~364).
- Closed without a fix: B39 (stat-card accents, by design), B75, B191, B192 (won't fix).
- README, CLAUDE.md, features.txt and `openspec/specs/catalog-data-format` updated; `BUG_BACKLOG.md` §3v added (B194–B200), §6 rows 87–90.

### Added
- 18 e2e tests (117 → 135): chunk retry and Try Again behaviour, theme pre-paint, keyboard chip removal, slider names, sidebar keyboard and landmark, page title and focus (incl. first page), 404 heading, accent search, empty Recent Releases and other §4 spec scenarios. The client Language test moved to the server.
- 3 server tests (115 → 118): commas in names, missing director, Language normalisation.
- 17 frontend unit tests (39 → 56): `tests/unit/search.test.ts`, `persistedFilters.test.ts`, more `statsHelpers` and `chartTheme` cases (B15).
- 2 Python tests (40 → 42): `join_names` and its parity with the server.

## [0.11.12] - 2026-11-23

Fixes from a `/code-review` (high) of the staged 0.11.8–0.11.11 diff (BUG_BACKLOG §3u). Of its 7 findings, 5 are fixed, B191 is accepted (no fix planned) and B192 stays open pending a design choice.

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **Dashboard trend and rating charts let you click empty years/bars** (B187). A zero-filled trend year or an empty rating bucket showed the pointer and drilled down to an empty Movies list; both charts now pass `isClickable` (count > 0), like the Stats charts.
- **Crossed slider handles could round an untouched bound** (B193). rc-slider lets range handles cross (`allowCross` defaults to `true`) and reports sorted values, so an untouched bound such as a drill-down's `3.999` could arrive at the other index and be saved as `4.0`. `RangeSlider`'s `keepUntouched` now matches by index first, then the other bound, using each committed bound once.
- **Export filename could disagree with the exported rows** (B188). The name used the live search while the rows used the debounced one; it now uses the debounced search too.
- **Recent Releases read "released , rated …" for an undated movie** (B189). The accessible name leaves out the release part when the date is blank.

### Changed
- e2e write-guard lint (B190): `browser.newPage()` (a new, unguarded context) is banned in `tests/`, and computed access such as `request['post']` is caught alongside `request.post`.
- CLAUDE.md, README and features.txt updated; `BUG_BACKLOG.md` §3u: B187–B190 and B193 fixed, B191 accepted, B192 open.

## [0.11.11] - 2026-11-23

Batch N fixes (modules added after the per-module sweep): OpenSpec `fix-batch-n-review` is applied and archived, and its requirements are synced into the `dashboard-layout`, `catalog-persistence`, `movie-browsing`, `accessible-ui` and `dev-quality-gates` main specs. With it, all 85 tracked modules are reviewed (CR + SR) and fixed. The `/security-review` found nothing at ≥ 8 confidence.

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **A drawer crash was reported as a failed download** (B178). `ChunkErrorBoundary` caught every error, so a render crash in the movie drawer showed "Couldn't open movie details" and crashed again on each reopen. `loadDrawer` now wraps an `import()` rejection in `ChunkLoadError`; the boundary handles only that and rethrows anything else, so the route error view shows real crashes.
- **The drawer retry could keep failing in some browsers** (B179). Chromium downloads a failed module again, but other browsers may cache the failure, so the alert now also offers **Reload page**.
- **Typing a language name in the Filters drawer found nothing** (B177). The Language picker searched ISO codes; it now searches the names it shows ("Tamil").
- **A blank server error showed no message** (B180). `serverErrorMessage` treats blank text as none, so Add Movie and the drawer's delete fall back to "Request failed" / "Delete failed".

### Security hardening
- **The formula guard now also escapes a leading tab or carriage return** (B181), as OWASP lists. The server, Export CSV and the Python tools are changed together; stored values still read back unchanged. The real catalogue had no value this affects.

### Changed
- `statsHelpers.test.ts` imports `RATING_BUCKETS` instead of keeping a copy (B182); a chart that stops being clickable resets the pointer cursor (B183, latent); `ChunkErrorBoundary`'s doc comment now matches how it's keyed (B184).
- The Python backfill "file untouched" test checks that the rewrite was never called, instead of comparing mtime (B186).
- `/simplify` pass over the staged 0.11.8–0.11.11 diff (reuse, simplification, efficiency, altitude reviews), with no behaviour change:
  - The ~20 `useCallback` wrappers on Dashboard/Stats chart click handlers are gone (with the `yearLabels` memo and the misleading `formatRoi` comment): the chart wrappers read callbacks through `useLatest` at event time, so identity never mattered. The year-click handlers no longer repeat the `isClickable` check that `clickHandlers` already enforces.
  - New `drillableLabelAt()` and `continuousYears()` in `statsHelpers.ts` replace 8 copies of the label cast-and-check and 3 hand-built year axes; OverviewTab counts years and finds the span in one pass, with a `for` loop instead of a cast.
  - Stats uses `computeFilterSpans` for its year bounds and the now-exported `clampRange(..., true)` for its range clamp; RuntimeTab's open bucket ends at `computeFilterSpans().runtimeMax`, the Movies slider's own max.
  - Dashboard uses `parseVote` for every vote read, and one `Tag` instead of two branches for rated/not rated.
  - New `src/components/EmptyState.tsx` replaces three copies of the empty-state card.
  - `TopNExplorer` computes each movie's metric once instead of on every sort comparison (~46k calls → 2k).
  - `ChunkLoadError` drops its unused `original` field and `onError` its unused argument; `filterChips` trims the search once.
  - e2e: `chartCanvas`, `dashboardChartCanvas`, `confirmDrawerDelete`, `codesByLanguageName` and `FILTERS_STORAGE_KEY` in `tests/helpers.ts`, a local `failDrawerChunkOnce`, and one `isPointerAt` probe shared by the canvas sweeps.
  - Skipped (deeper than this diff, or changing test mechanics): shared `parseRuntime`/known-revenue helpers, a shared vote tag for `MovieDrawer`, `TopNExplorer` NaN-for-unknown, typing in `selectInDrawer`, chart-geometry clicks.
- CLAUDE.md documents `ChunkLoadError` and the Reload action, the tab/CR prefixes and their parity test, the blank-message rule and the Language picker's label search; README and features.txt updated.
- `BUG_BACKLOG.md`: new §3t with B178–B186, B177 fixed; §6 Batch N rows 76–81, 83–85 set to ☑ (reviewed and fixed); Progress 85 of 85.

### Added
- 4 e2e tests (113 → 117): the Reload page action, a drawer crash reaching the error view, the language picker found by name, and a blank server error on search and delete.
- 1 server test (114 → 115): a tab-led formula title stored escaped once and served unchanged after a rewrite.
- `tests/unit/csvEscape.test.ts` and 2 cursor tests in `chartHelpers.test.ts` (30 → 36), then 3 for the `/simplify` helpers (36 → 39).
- 2 Python tests (38 → 40): the Python and TypeScript formula prefixes must match (B185), and an append → read round trip.

## [0.11.10] - 2026-11-23

Batch L and M fixes (server tests, e2e spec + helpers): OpenSpec `fix-server-tests-review` (archived 2026-11-22) and `fix-e2e-review` (archived 2026-11-23) are applied, and their requirements are synced into the `dev-quality-gates` main spec. All eleven review-fix changes from the 2026-11-20 per-module review are now archived. These are test fixes; the only production changes are a test seam and moved constants, with no behaviour change.

### Fixed — server tests
- **Tests that waited by sleeping** (B153, B157): the duplicate-in-queue and `drain()` tests now wait for a `reached()` promise that a stub or fs hook resolves, instead of `sleep(30)`/`sleep(50)`, so they still reach the state they describe on a loaded runner.
- **Injected faults never checked to have fired** (B154): `armedStat` exposes `fired`, and both tests assert it, so a server change that moves the fault point fails the test instead of passing untested.
- **Write-failure test relied on `chmod`, which root ignores** (B158): failures are injected through `fsHooks` (`rename`, plus a new `appendFile` hook for the import's append), so the suite passes in a root container.
- **Tests that passed with nothing tested** (B152, B155, B156): the apostrophe round-trip now really reloads, the deadline test requires at least two attempts, and shutdown is also tested with drain finishing first.
- Test names, a stale comment and a 502 stub that the real client can't throw (B159–B161).

### Fixed — e2e
- **Director, runtime and revenue filter tests checked only the chip** (B162), and **"multiple filters combined" never checked the count** (B163). They run on mocked rows and assert the exact total; the combined test requires a non-empty AND result first. Each was confirmed to fail with its filter removed.
- **The e2e write guard covered only `page`** (B164). It's now on the browser context (any page the test opens), the `request` fixture is GET-only, and lint bans `.request.post/put/patch/delete/fetch` and `newContext` in `tests/`. Nothing misused the gap.
- **Bucket bounds copied into the test** (B166): `RATING_BUCKETS` and `VOTE_BUCKETS` moved to `src/utils/chartBuckets.ts`, shared by the Dashboard, Ratings tab and the e2e drill-down tests.
- Fragile helpers (B165, B167–B169, B171): `yearSpan()` returns `null` with no years and both callers skip the same way; the language test counts by code; `selectInDrawer` matches the option title exactly; `chooseOption` uses `getByTitle(…, { exact: true })` instead of an unescaped CSS selector; duplicate JSDoc removed.
- Two tests named for more than they checked (B170): the pagination visibility test is merged into "second page of pagination loads", and the rating-colour test checks the tag colour of a mocked 8.5-rated movie.

### Added
- `src/utils/chartBuckets.ts`; `fsHooks.appendFile` in `createApp()`; `reached()` and `isPending()` in `server/__tests__/helpers.ts`.
- 2 server tests (112 → 114): drain finishing first at shutdown, and a network-error 502.

### Changed
- e2e tests 114 → 113 (pagination tests merged); still 13 suites.
- `dev-quality-gates` spec: the write guard also covers pages the test opens and API requests that skip page routing.
- CLAUDE.md documents the context-level guard, the GET-only `request` fixture and its lint bans, `chartBuckets.ts`, `reached()`/`isPending()` and the fault-fired rule; README and features.txt test counts updated.
- `BUG_BACKLOG.md`: B152–B171 fixed; §6 rows 62–68, 70, 71, 73 and Batches L, M set to Fix ☑. New open B177 (§3s): typing a language name in the Filters drawer finds nothing. §6 now tracks 85 modules: rows 82–85 add `catalogue_io.py` (reviewed with Batch B), `csvEscape.ts`, `test_catalogue_io.py` and `chartBuckets.ts`, and the last three join Batch N, which still needs a CR + SR pass.

## [0.11.9] - 2026-11-22

Batch F, I1 and I2 fixes (Dashboard, Stats page, Stats tabs): OpenSpec `fix-dashboard-review`, `fix-stats-review` and `fix-stats-tabs-review` are applied and archived, and their requirements are synced into the `accessible-ui`, `dashboard-layout` and `analytics-drilldown` main specs. Nine of the eleven review-fix changes are now archived; `fix-server-tests-review` and `fix-e2e-review` (tests only) are still open.

### Fixed — Dashboard
- **"Top Rated" ignored vote count** (B108, same as B7): a 1-vote 10.0 beat The Godfather. Dashboard and Stats › Explore "Highest Rated" now share `ratingPool()` (at least 50 votes, dropped when fewer than 10 movies qualify), so they pick the same movie.
- **A failed movie-details download broke the Dashboard until reload** (B109). A local `ChunkErrorBoundary` keeps the page up, shows an inline error, and the next click downloads the details again. It's an `Alert`, not antd `message`, which would have added ~9 kB gzip to the landing page.
- **Negative revenue lowered Total Box Office** (B110); **unrated movies showed "⭐ 0" and empty averages showed 0** (B114): revenue ≤ 0 is skipped, unrated movies get a "Not rated" tag, and Average Rating/Runtime show "—" when nothing is known.
- **Screen readers didn't hear card values** (B111) and **Recent Releases lost its list role** (B112). Stat, highlight and recent-release names now include what's shown; each list item holds a real `<button>` (`.recent-release-button`). Section headings are h4 under the page's h3 (B116), at the same visual size.
- Memoized chart click handlers (B113), hero tint built with `withAlpha` (B115).

### Fixed — Stats page
- **"Movies Released per Year" had an "Unknown" point and skipped gap years** (B4). It now runs from the first to the last year, ascending, with 0 for empty years (not clickable).
- **Earliest/Latest Release showed 0 with no dated movies** (B24, Stats part; B135): shown as "—", computed in one loop.
- **No empty states** (B25): an empty catalogue shows "Go to Movies"; a year range with no releases shows "Reset range" in place of the tabs and keeps the tab.
- **The Release Year Range wasn't re-checked when the data changed** (B131): it's clamped to the new span, or reset when it no longer overlaps or covers everything.
- **Top 10 Explorer**: the metric select no longer shrinks to 87 px at 320 px (B132); "Oldest" ranks by release date and leaves out undated movies (B133); text uses the theme colours, readable in light theme (B34).
- Language bars get hover feedback again (B134); Overview/Explore chart callbacks memoized (B13).

### Fixed — Stats tabs
- **Unrated movies dragged rating averages down** (B6). New `parseVote()` (`null` for missing/NaN/≤ 0) is the one rule for every Stats rating chart; `MIN_FILMS` counts rated films only, and an empty runtime bucket has no bar instead of 0.
- **The language radar could plot an "Unknown" 0.0 spoke** (B18): the top 8 come from languages with rated films.
- **"Average Vote by Year" skipped gap years** (B136): continuous axis, the line breaks at years without rated films, which aren't clickable.
- Radar point borders and the scatter hover colour are no longer hardcoded (B137, B138); People/Ratings/Runtime/BoxOffice chart callbacks memoized (B13).

### Added
- `src/components/ChunkErrorBoundary.tsx`; `ratingPool()`, `MIN_VOTES_FOR_RATING`/`MIN_QUALIFYING_FOR_CUTOFF` and `parseVote()` in `statsHelpers.ts`.
- 14 e2e tests (100 → 114): Dashboard Top Rated vs Explore, the drawer chunk retry, unknown values, accessible names/list/headings; Stats per-year gaps, empty range, empty catalogue, range clamp after a refresh (two cases), Oldest ordering, the 320 px toolbar; director averages without unrated films, radar spokes, the average-by-year gaps and drill-down.
- 1 unit test (29 → 30): `parseVote`.

### Changed
- CLAUDE.md documents the drawer boundary, `ratingPool`, `.recent-release-button`, Dashboard/Stats unknown values, Stats empty states and range clamp, the continuous per-year charts, the Top 10 changes and `parseVote`; README and features.txt updated.
- `BUG_BACKLOG.md`: B108–B116, B131–B138 fixed; B4, B6, B7, B18, B24, B25, B30, B34 closed; the last caller parts of B13 done; B10 stays open (route chunks). §6 rows 23, 25, 33–43 and Batches F, I1, I2 set to Fix ☑; new row 81 for `ChunkErrorBoundary.tsx`.

## [0.11.8] - 2026-11-21

Batch G fixes (Movies page and filtering): OpenSpec `fix-movies-filtering-review` is applied and archived, and its requirements are synced into the `accessible-ui`, `analytics-drilldown` and `movie-browsing` main specs. Six of the eleven review-fix changes are now archived; five are still open.

### Fixed — filters
- **Moving one vote handle after a rating drill-down rounded the other bound** (B117). The vote slider steps by 0.1, so it showed and committed the "2–4" drill-down's `3.999` as `4.0`, and 4.0 films (counted in "4–6") appeared in the "2–4" list. `RangeSlider` now keeps the exact committed value of any end the user didn't move (`alignToStep()` mirrors rc-slider's step alignment). The new e2e test fails without the fix.
- **The revenue slider moved $1 per key press** (B118). Its step is now about 1/100 of the span, rounded to 1/2/5 × 10^k (`niceStep()`), e.g. $20M for $1M–$2.8B.
- **Runtime 0 counted as a real runtime** (B119, same as B5). TMDB stores an unknown runtime as `0`. It is now unknown, like an unrated vote or unknown revenue: left out of the slider span, excluded while a runtime filter is active, and skipped by the Runtime tab's runtime-bucket chart, so "< 60 min" counts what its drill-down lists.
- **Surrounding spaces broke the search** (B120, the trim part of B20). "The Matrix " matched nothing, and a lone space showed a blank "Search:" chip and the active-filters dot. Search is trimmed at match time; the box still shows exactly what was typed.
- **A saved genre filter on a catalogue without a Genres column** (B121) no longer crashes. It was already fixed by 0.11.6's row normalisation, so no per-site guard was added; a new e2e test covers it.

### Fixed — export
- **The Export CSV explanation was mouse-only** (B122). The info icon is gone: the tooltip is on the button (hover and focus), and the button's accessible description carries the same text.
- **The export was always named `movies-filtered-N.csv`** (B123). It is `movies-N.csv` unless a search or filter is active (sorting alone isn't filtering).

### Added
- 6 e2e tests (94 → 100): a drill-down bound kept when the other vote handle moves, the revenue keyboard step, search ignoring surrounding spaces, a saved genre filter without a Genres column, runtime 0 as unknown, and the Export button's hint and filtered filename.
- `tests/unit/filterSpans.test.ts`, 3 unit tests (26 → 29): `alignToStep`, `niceStep`, and runtime 0 left out of the slider span.

### Changed
- "CSV export triggers download" now expects `movies-N.csv`, since it runs with no filters.
- CLAUDE.md documents the slider, unknown-runtime, search-trim and export-filename rules; README test counts and descriptions updated.
- `BUG_BACKLOG.md`: B117–B120, B122, B123 and B5 marked fixed, B121 resolved, B20's trim part fixed (accent folding still open); §3j marked fixed; §6 rows 24, 30–32, 54, 55, 74 and Batch G set to Fix ☑; §0 checks re-run.

## [0.11.7] - 2026-11-21

`/simplify` and `/code-review` (high) pass over the staged Batch D/E/H/J/K fixes (0.11.3–0.11.6). The review logged B172–B176, all fixed here. The simplify pass changes no behaviour except trimming in `formatDateDDMMYYYY`.

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **Clicking a crashed Movies or Dashboard page's own nav link didn't clear the error** (B172, a gap in the B97 fix). React Router turns a link to the URL already shown into a REPLACE navigation, and the boundary skipped every REPLACE. Now it skips only a REPLACE that keeps the path and changes the query string (Stats' `?tab=` sync).
- **A navigation that itself crashed the page rendered and logged it twice** (B173). The boundary records the `resetKey` the crash happened under (`errorKey`) and clears only on a newer one.
- **The hidden-column sort check used `.some` on the column's breakpoints** (B174). antd shows a column when any listed breakpoint matches, so the check now uses `.every`. This was latent, since every column lists one breakpoint.
- **Screen readers read each grid card's title twice** (B175). The title in the card body is `aria-hidden`, since it is already in the card's label.

### Changed
- **Chart wrappers:** the click wiring that 5 wrappers each repeated is now one `useClickHandlers()` hook in `Charts/chartHelpers.ts`. It returns `{}` without a handler and changes only when a handler appears or disappears.
- **Server error text:** one `serverErrorMessage()` plus a `hasStatus(err, n)` helper in the new `src/utils/httpError.ts` replace 3 copies (`AddMovieModal`, `MovieDrawer`, `MoviesContext`).
- **`voteColor`** moved to the new `src/utils/vote.ts`. The drawer and the grid share it; the drawer used to inline its own copy.
- **`MovieDrawer`:** the latest-id ref uses `useLatest`. Delete has one `refetch()` and one close-or-error step; a 404 counts as success.
- **`AddMovieModal`:** a 409 is turned into success in one place. The unused `alreadyImported` field is gone from the client result type.
- **`ThemeContext`:** it stores the saved choice and the OS preference, and derives `isDark`/`hasChoice` from them (was three state values).
- **`formatDateDDMMYYYY`:** trims its input, so a blank value gives `''`. The drawer's own `.trim()` guard is gone, and the unit test checks blank and padded input.
- **e2e:** `tmdbResult()`/`openAddMovie()` are reused by the Add Movie tests, one `CanvasTextWindow` type replaces a repeated cast, and the existing `nextFrames()` replaces an inline copy. The grid-description test also checks the title isn't repeated.
- **CLAUDE.md:** documents `useClickHandlers`, the new `resetKey` rule, the new utils, and the grid tags' `margin: 0` as the one exception to the global Tag margin (B176).
- `BUG_BACKLOG.md`: new §3r with B172–B176, all fixed.

## [0.11.6] - 2026-11-21

Batch H fixes (Movies views, mutations and export): OpenSpec `fix-movies-views-review` is applied and archived, and its requirements are synced into the `accessible-ui`, `catalog-persistence` and `movie-browsing` main specs. Five of the eleven review-fix changes are now archived; six are still open.

### Fixed — Add Movie
- **A search typed while another was running was silently dropped** (B125), so the list showed results for the old text. A new search now replaces the running one: its request is aborted and a late reply is ignored. This also resolves a contradiction in the `catalog-persistence` spec.
- **Importing a movie already in the catalogue showed an error** (B126). A `409` now marks the row "Added" and refreshes the catalogue.
- **"Added" stuck to a movie deleted afterwards** (B37). "Added" now follows the current catalogue, so Import comes back after a delete.
- **Starting an import hid an earlier import's error** (B128). Only a new search clears the error, and the alert can be dismissed.

### Fixed — movie details and views
- **A delete still running acted on a different movie's drawer** (B19). It closes the drawer or shows its error only if the drawer still shows the movie it was started for, and switching movies clears the loading state.
- **The drawer heading's 🎬 was read aloud** (B31). It is now `aria-hidden`.
- **Blank or zero values showed as real ones** (B24, drawer and grid parts). Runtime 0 shows "—" (and no "0 mins" on cards), a blank date or year is left out instead of "Release  ()", and a vote of 0 shows a "Not rated" tag instead of a red "⭐ 0".
- **The Language column sorted by ISO code** (B124). It sorts by the language name it shows (de/el/en → English, German, Greek).
- **A hidden column kept sorting the rows and the export** (B21). A sort on a column hidden at the current width is cleared and stays cleared when the window widens again.
- **Grid cards announced only the movie name** (B30, grid part). Cards keep their label and add their visible details as an accessible description.
- **Missing fields crashed the grid, drawer, table sorters and Stats tabs** (B129, B17). Each fetched row is normalised once in `MoviesContext`: every catalogue column becomes a string (`''` when missing), so no view needs its own guard.

### Fixed — export
- **Excel garbled accented titles** (B14). The CSV starts with a UTF-8 BOM.
- **Column names skipped the formula guard** (B130). Header cells are guarded like data cells.
- **The download link was released straight after `click()`** (B127), which can cancel the download in some browsers. It is now released after 1 s.

### Added
- 11 e2e tests (83 → 94): rapid successive searches, `409` shown as Added, Import offered again after a delete, an earlier import error kept visible, a delete finishing after switching movies, unknown values in the drawer, Language sort, a sort cleared when its column is hidden (table and export), a row missing Genres/Release Date in every view, grid-card accessible descriptions, export BOM and guarded header names.

### Changed
- The Add Movie e2e test's already-imported result is now a catalogue row, since "Added" no longer comes from the search result's `alreadyImported` flag.
- `BUG_BACKLOG.md`: B14, B17, B19, B21, B31, B37 and B124–B130 marked fixed; B24/B30 drawer and grid parts noted; §6 rows 26–29, 52 and Batch H set to Fix ☑; §0 checks re-run.

### Notes
- `fix-movies-filtering-review`'s B121 guard (Genres filter without a `Genres` column) is now redundant but harmless, since missing fields are normalised to `''`.

## [0.11.5] - 2026-11-21

Batch D (app shell) and Batch J (chart wrappers) fixes: OpenSpec `fix-app-shell-review` and `fix-chart-wrappers-review` are applied and archived, and their requirements are synced into the `accessible-ui`, `analytics-drilldown` and `frontend-performance` main specs. Four of the eleven review-fix changes have now landed; seven are still open.

### Fixed — app shell
- **Tablet-width loads showed the sidebar expanded** (B94). antd 6.7's `useBreakpoint()` is real on the first render, so the old collapse-on-change never ran; `collapsed` now starts from the first-render breakpoint.
- **A failed first load showed "0 movies in catalogue"** (B95, same as B27). The count badge is hidden while the first load has failed.
- **Load errors showed axios's generic text** (B96). The error shows the server's `{ error }` message, and a first-load `503` ("still loading") is retried once after 1 s.
- **A crashed page stayed crashed when its own nav link was clicked** (B97). The error boundary also resets on PUSH/POP navigations within a section; REPLACE navigations (Stats' `?tab=` sync) don't, so tab switches never remount Stats.
- **Back/Forward forced the page to the top** (B98). `ScrollToTop` skips POP navigations. (Chromium already restored the position after the old reset, so this matters for other browsers.)
- **The refresh spinner was never announced** (B99). TopBar has an always-mounted `role="status"` region with "Refreshing catalogue…" text; new `.visually-hidden` utility in `index.css`.
- **The collapsed sidebar logo was announced as "play-circle"** (B100) and **BottomNav icons leaked into link names** (B101). The logo link is named "MovieDash – Dashboard"; nav icons are `aria-hidden`.

### Fixed — chart wrappers
- **Charts redrew on every unrelated parent re-render** (B13). Callback props are read at event time through a new `useLatest()` hook, so the options memo no longer depends on callers' function identities. Measured on the Stats Overview: about 50 redraws per chart while the counters animate before, about 10 (the end of the first animation) after. The per-caller `useCallback` tasks in `fix-dashboard-review`, `fix-stats-review` and `fix-stats-tabs-review` are now optional.
- **Count tooltips showed `23.00`** (B26). Integers print as-is, other values with at most 2 decimals, and a missing value shows "—" instead of throwing.
- **Line points were hard to hover or click** (B139). Line charts use index-mode interaction: anywhere in a year's column targets it, and the pointer cursor still matches what a click does.
- **Smoothed lines bent past the data** (B140). Monotone interpolation keeps them smooth without overshooting.
- **The scatter tooltip hardcoded "votes" and "/10"** (B141). It names values by the chart's axis labels.
- **Single-series charts showed a legend whose only entry hid all the data** (B142). The legend is shown only with more than one dataset.

### Added
- 10 e2e tests (73 → 83) and 3 unit tests (23 → 26, `formatNumber`). Every new e2e test except two guards was confirmed to fail on the previous code; the guards are "Stats tab switches don't remount" and "Back keeps the scroll", which Chromium can't reproduce. Canvas-drawn text (tooltips, legends) is checked by recording `fillText` calls.

### Changed
- E2E nav-link lookups use `exact: true`, since the logo link's name now contains "Dashboard".
- `BUG_BACKLOG.md`: B94–B101, B27, B13, B26 and B139–B142 marked fixed; §6 rows 9–16, 44–51 and Batches D and J set to Fix ☑; §0 checks re-run.

### Notes
- The pending check from `fix-contexts-hooks-review` is done: "Unexpected response from the server" passes through the new `errorMessage` helper unchanged and doesn't trigger the 503 retry.

## [0.11.4] - 2026-11-21

Batch E fixes (contexts and hooks): OpenSpec `fix-contexts-hooks-review` is applied and archived, and its requirements are synced into the `movie-browsing` main spec.

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **The theme followed the OS only on the first visit** (B102, same as B22). The OS-derived default was saved on mount as if the user had chosen it. Now only the theme toggle saves a choice, and until then the theme follows `prefers-color-scheme`, including changes while the app is open.
- **A 200 response that isn't a list crashed every page** (B103). It is now a failed load: the first load shows the load error with Retry, and a refresh keeps the last data and shows the refresh error.
- **The old search kept filtering for 300 ms after it was cleared** (B104). Clearing the search (Clear all, its chip, or emptying the box) applies at once; typing is still debounced. `useDebounce` takes an optional `immediate` predicate.
- **A drill-down first rendered the filters saved earlier in the session** (B105). The drill-down's filters are now the Movies page's initial state (`usePersistedFilters(defaults, preset)`), and they are clamped to the data like restored filters.
- **Blocked `localStorage` stopped saved filters restoring** (B106). The legacy cleanup has its own `try`.
- **The theme was stored under the bare key `theme`** (B107), which another app on the same origin could read or overwrite. It is now `movieDash_theme`.

### Added
- 8 e2e tests (65 → 73): theme follows the OS until a toggle, a toggled choice wins after reload, another app's `theme` key is ignored, filters restore with `localStorage` blocked, a non-list response shows the load error, Clear all skips the debounce (Playwright clock), a drill-down never renders the saved filters, and a decade drill-down past the data is clamped. Each one was confirmed to fail on the previous code.

### Changed
- `BUG_BACKLOG.md`: B102–B107 and B22 marked fixed; §6 rows 17–22 and Batch E set to Fix ☑ (the Batch E row had an extra cell, now repaired).

### Notes
- **Existing users see their OS theme once.** The old `theme` key is neither read nor removed: every value in it was written on mount, so it can't be told apart from a real choice. One toggle saves the preference again.
- The planned "vote drill-down clamped to the data" test was replaced by a decade (year) drill-down: vote ranges are never clamped, because the vote slider is fixed at 0–10 by design.
- When `fix-app-shell-review` lands, check that its `errorMessage` helper passes "Unexpected response from the server" through unchanged and that the error doesn't trigger its 503 retry.

## [0.11.3] - 2026-11-21

Batch K fixes (utilities and types): OpenSpec `fix-utils-types-review` is applied and archived, and its requirements are synced into the `analytics-drilldown` and `dev-quality-gates` main specs. This is the first of the 11 review-fix changes from 0.11.2 to land.

### Added
- **Frontend unit tests:** `npm run test:unit` (`tsx --test tests/unit/*.test.ts`, Node's `node:test`, no new dependency). 23 tests cover `formatRevenue`, `withAlpha`, `formatDateDDMMYYYY`, `getLanguageName`, `groupByField`, `topNWithOther` and `bucketToRange`/`countIntoBuckets`. CI runs them after the server tests, and Playwright ignores `tests/unit/` (B15, part).
- Compile-time check that `CATALOGUE_COLUMNS` lists every `Movie` field: it is now `as const satisfies`, and a missing field fails the build (B149).

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- Revenue labels at unit boundaries: 999,600 now reads `$1.0M` instead of `$1000K`, and 999,960,000 reads `$1.0B` instead of `$1000.0M` (B143).
- Doughnut charts no longer set `hoverBackgroundColor`, so Chart.js derives the hover colour (B144). Polar-area fills use `withAlpha(c, 0.8)` instead of appending `'cc'` to the hex (B145).
- `formatDateDDMMYYYY` reformats only an exact `YYYY-MM-DD` value and returns anything else unchanged; a missing value gives `''` instead of throwing (B148).
- `withAlpha` accepts `#RGB` as well as `#RRGGBB` and throws a `TypeError` for any other format, so a bad colour no longer renders silently wrong (B150).
- `getLanguageName('constructor')` (and other inherited keys) returns the code instead of a function (B151).

### Changed
- `.gitignore`: `*.tmp.test.ts` for ad-hoc unit tests.
- `BUG_BACKLOG.md`: B143–B145 and B148–B151 marked fixed, B15 partly fixed, §6 rows 53, 56–61, 75 and Batch K set to Fix ☑, §0 checks re-run.

### Notes
- B146 (language case variants) and B147 (commas inside names) stay open, as planned in 0.11.2.
- `getLanguageName` uses `Object.prototype.hasOwnProperty.call`, not `Object.hasOwn` as the design first said: the root tsconfig's `lib` is ES2020.

## [0.11.2] - 2026-11-20

Per-module review finished: every one of the 75 source modules in `BUG_BACKLOG.md` §6 now has a `/code-review` (high) and a `/security-review`. This release records the findings and the proposed fixes only. **No application code changed.**

### Added
- **11 OpenSpec changes proposing the review fixes**, one per batch. None is applied yet.

  | Batch | Area | Change | B-IDs |
  |---|---|---|---|
  | D | App shell | `fix-app-shell-review` | B94–B101 |
  | E | Contexts and hooks | `fix-contexts-hooks-review` | B102–B107 |
  | F | Dashboard | `fix-dashboard-review` | B108–B116 |
  | G | Movies page and filtering | `fix-movies-filtering-review` | B117–B123 |
  | H | Movies views, add/delete and export | `fix-movies-views-review` | B124–B130 |
  | I1 | Stats page, Overview and Explore tabs, Top 10 | `fix-stats-review` | B131–B135, plus older B4, B13, B24, B25, B34 |
  | I2 | People, Ratings, Runtime and Box Office tabs | `fix-stats-tabs-review` | B136–B138, plus older B6, B13, B18 |
  | J | Chart wrappers | `fix-chart-wrappers-review` | B139–B142, plus older B13 and B26 (fixed inside the wrappers) |
  | K | Utilities and types (adds `npm run test:unit`) | `fix-utils-types-review` | B143–B151 |
  | L | Server tests | `fix-server-tests-review` | B152–B161 |
  | M | End-to-end tests and helpers | `fix-e2e-review` | B162–B171 |

- `BUG_BACKLOG.md`: B94–B171 logged in §3g–§3q, with rejected findings and the reason for each. Older items covered by a proposed change are marked ◐ and point to the new ID.

### Changed
- `BUG_BACKLOG.md` §6: code review and security review are ticked for all 75 modules. The Fix column stays ☐ until each change is applied.

### Notes
- **No exploitable vulnerability found.** The security review of Batches I1–M found nothing at HIGH or MEDIUM confidence.
- **Two findings are logged but left open:**
  - B146: `'en'` and `'EN'` show as separate languages. The fix belongs with the row clean-up planned for B129.
  - B147: names that contain a comma are split into separate categories. This needs a CSV format decision first.
- **The proposed changes overlap.** Several edit the same files, so whichever is applied second needs a rebase.
- **B13 needs a decision.** The fix inside the chart wrappers makes the per-caller `useCallback` tasks in the Dashboard and Stats changes optional.

## [0.11.1] - 2026-11-14

Batch B (Python CSV writers) closed out: a high-effort re-review of `fix-python-csv-writers` (B79–B86, OpenSpec `harden-python-catalogue-io`), a `/simplify` pass, and a follow-up review (B87–B93). Both OpenSpec changes are archived, and their requirements are synced into the `catalog-persistence` main spec. The parked `upgrade-typescript-7` change was dropped; re-propose it once typescript-eslint supports TypeScript 7.

### Added
- Python unit tests: 19 → 38 (headers, escaping, column order, append races, backfill stops, non-UTF-8 files).
- Server tests: 111 → 112 (blank header cell in the middle of the header).

### Changed
- **`movie-search.py` keeps the window responsive.** Every TMDB fetch and the save's CSV writes run on a worker thread. Search, Save, Next Page and the language box are disabled until the result arrives. (B84, B90)
- A language-filtered search reads at most 10 TMDB pages per view, and Next Page continues from there. A rare language can show only a few matches per view. (B85)
- A save makes one TMDB request per movie (`append_to_response=credits,keywords`) instead of three.
- `catalogue_io.py` owns the shared rules: the TMDB GET (`get_tmdb_object`), formula escaping on append, the server's column order for a new file (`CATALOGUE_COLUMNS`, kept equal to `src/types/movie.ts` by a test), and one `CatalogueError` family with readable messages. (B86)
- A rejected TMDB key (401) is reported as an API-key problem in `movie-search.py`, not as a connection error. (B93)

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **A header name with stray spaces (`Poster URL `) no longer makes the Python tools add a duplicate column**, which then made the server refuse every add and delete. Python reads headers like the server: names trimmed, blank cells ignored. (B79)
- A header that repeats a column is refused by the Python tools too, instead of rewritten with one column's data lost. (B80)
- **A blank header cell in the middle of the header no longer shifts appended values one column left**, in both the server's import and the Python tools. (B87)
- `movie-search.py` builds a saved row only from the details fetched for that save, so a movie whose details failed while listing is no longer stored with a blank language, runtime and year. (B81)
- The backfill saves the posters it found when it is interrupted (Ctrl+C exits 130) or hits an unexpected error. A failed checkpoint (disk full, unreadable file) is retried instead of ending the run, and a failed final save says the posters were lost. (B82, B92)
- The Python duplicate check runs again right before appending and after adding a column, so a movie imported in the app at that moment isn't stored twice. (B83, B88)
- A title like "1917" no longer crashes the save summary in `movie-search.py`. (B89)
- A failed or empty search keeps the paging of the list still on screen. (B91)
- With the network down, a title search shows one error instead of "Connection Error" followed by "No Results".

## [0.11.0] - 2026-11-07

Results of the per-module review (`BUG_BACKLOG.md` §6) of Batch A (server runtime), Batch B (Python CSV writers) and Batch C (build/lint/test config). OpenSpec: `fix-server-batch-a-review` and `harden-build-test-config` (archived), `fix-python-csv-writers`. New main spec: `dev-quality-gates`.

### Added
- **`catalogue_io.py`**, one shared module for the Python tools' CSV I/O and TMDB session, following the same file rules as the server.
- Python unit tests: 19 stdlib `unittest` tests in `tests/python/`, run in CI after `ruff`, which now also lints the new module.
- Server tests: 95 → 111.
- **CI quality gates** (`harden-build-test-config`):
  - A committed `test.only` fails the e2e run in CI (`forbidOnly`). (B68)
  - Lint rejects specs that import `test` from `@playwright/test` instead of `tests/helpers.ts`, since only the helpers' fixture keeps e2e from writing the real CSV. (B69)
  - Lint bans `waitForTimeout` in tests. (B74)
  - `npm run build` also type-checks the e2e specs, helpers and build configs, through the new `tsconfig.node.json`. (B70)

### Changed
- **BREAKING: `TRUST_PROXY=true` is refused at startup.** It trusted any client-supplied `X-Forwarded-For`, so a client could pick its own rate-limit key (`express-rate-limit` 8 flags it). Use a hop count (usually `1`) or an address list. (B53)
- TMDB calls have a 15 s total deadline each, enforced by an abort signal (previously about 31.5 s, or about 63 s for an actor search). Only network errors and `429`/`5xx` are retried, and `Retry-After` is honoured. (B58)
- An import whose TMDB details response isn't a movie with a title (null, HTML, missing `title`) returns `502` and stores nothing. A null credits body still imports. (B54)
- Unexpected server errors and startup load failures are logged as one line. (B59)
- CSV escaping lives in one place, `src/utils/csvEscape.ts`, shared by the server and CSV export. A brand-new catalogue file gets its header in `CATALOGUE_COLUMNS` order. (B60)
- `movie-search.py`:
  - Result details are fetched in parallel and reused on save.
  - One error dialog per listing, and one summary dialog per save.
  - The CSV is read once per save. (B63)
- `npm run lint` fails on any warning (`--max-warnings 0`), and skips gitignored `*.tmp.*` throwaway files. The ESLint config uses `defineConfig` from `eslint/config`, replacing the deprecated `tseslint.config()`. (B72, B73, B77)
- The Vite dev server uses `strictPort`: if port 3000 is taken, `npm run dev` fails at once instead of moving to 3001 while Playwright waits on 3000. (B71)
- The bundle budget gzips at the default level, the same as the server's `compression()`, instead of level 9. Landing JS is still about 362 kB of 400. (B76)
- `backfill_posters.py` can be run while the app is open: each checkpoint re-reads the file and merges posters by `Movie ID`. (B61)

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **The Python tools handle Excel-saved (BOM) CSVs.** Before, duplicate checks never matched, the header migration added a second `Movie ID` column, and the backfill skipped every row. (B3)
- `movie-search.py` no longer saves a near-empty row when a TMDB request fails, which then blocked re-adding the movie. (B8)
- `movie-search.py` no longer glues a new row onto a last line that has no trailing newline. (B9)
- Backfill checkpoints no longer overwrite movies added while the backfill runs. (B61)
- `movie-search.py` Next Page no longer repeats results with a language filter, and no longer errors after an actor search. (B62)
- The backfill stops on a rejected API key (401) instead of requesting every remaining movie, and doesn't rewrite the file when it found nothing. (B64)
- A row with stray extra cells no longer crashes a Python rewrite. (B65)
- A briefly locked file (Excel, antivirus) no longer crashes a Python rewrite. (B66)
- The two scripts no longer share one fixed `.tmp` name. (B67)
- A value that really starts with an apostrophe before `=`, `+`, `-` or `@` (e.g. `'-ism`) keeps its apostrophe after a reload. Both the server and the Python tools now escape it once more on write.
- Two or more blank trailing header cells no longer take the catalogue offline. (B51)
- An import is served exactly as stored, so fields the file has no column for no longer show until a restart. (B52)
- Server rewrites and appends keep the file's BOM and CRLF/LF line endings. Before, Excel garbled non-ASCII titles after an in-app delete. (B55)
- The import's early `409` check sees rows removed by another tool. (B56)
- The docs no longer claim `npm run dev:lan` keeps the API local. Through Vite's `/api` proxy, devices on the LAN can list, add and delete movies, so only use it on a trusted network. (B78)
- After a failed startup, deleting the broken CSV recovers to an empty catalogue without a restart. (B57)

## [0.10.0] - 2026-11-06

### Added
- **One-process production mode.** `npm start` builds the app and the server, then serves the built SPA and `/api` together on port 5000. Client routes like `/movies` and `/stats?tab=people` fall back to `index.html`, so deep links and reloads work. Hashed `/assets/*` files are cached for a year (`immutable`), and `index.html` is `no-cache`, so a redeploy shows up on the next load. Unknown `/api/*` paths return a JSON `404`. `server:prod` takes a `--production` flag, which works in cmd, PowerShell and bash. (`prod-deploy`)
- `TRUST_PROXY` setting: behind a reverse proxy, rate limiting counts each original client instead of putting everyone in the proxy's bucket. It is off by default.
- `npm run dev:lan` opens the web app to your LAN (for testing on a phone). The API stays on loopback either way.
- **Bundle budget.** `npm run check:bundle` (`scripts/check-bundle.mjs`, also run in CI) fails if the landing page's initial JavaScript goes over 400 kB gzip, or if any chunk goes over 500 kB minified. (`reduce-bundle-size`)
- e2e tests for Add Movie, Delete, the Stats year slider and Reset, chart PNG download, the Dashboard empty state, the mobile bottom nav and grid sort. Every write and TMDB call is mocked, so e2e can't change `src/movies.csv`. CI also runs `ruff` on the Python tools. (`e2e-hardening`)
- Server tests: 62 → 95 (`bootstrap.test.ts`, `hosting.test.ts`).

### Changed
- **Dependencies on current majors** (`upgrade-major-deps`):
  - Express 5 and `express-rate-limit` 8
  - Vite 8 (Rolldown) and `@vitejs/plugin-react` 6
  - Ant Design 6 and `@ant-design/icons` 6
  - TypeScript 6.0.3 and `concurrently` 10
  - in-range bumps of the ESLint/Playwright tooling

  TypeScript 7 is blocked: typescript-eslint supports only versions below 6.1. It is parked as the OpenSpec change `upgrade-typescript-7`.
- **Landing page JS: about 517 → 362 kB gzip.** antd is no longer forced into one 988 kB vendor chunk, so each route loads only the components it uses. The Dashboard's movie drawer loads on first open. Chunks are configured through Rolldown's `codeSplitting.groups`, which replaces the deprecated `manualChunks`. Builds take about 2 s instead of 28 s.
- No visual change from antd 6. Tags keep their outlined v5 look through one `ConfigProvider` setting, and deprecated props moved to their v6 names (`Alert title`, `Drawer size`, `Modal destroyOnHidden`, `styles.*`).
- Async route handlers no longer need a wrapper: Express 5 passes their errors to the generic `500` handler. Routes still map storage and TMDB failures to their specific statuses.
- e2e tests use role queries where antd 6 renamed its classes (tab panes, Select value), have no fixed sleeps, and retry only in CI (`retries: 0` locally).
- `tsconfig.json` lists `types: ["vite/client"]`, and the server tsconfig uses `module`/`moduleResolution: "node16"` (TypeScript 6 deprecates `node10` resolution). The server build output is still CommonJS.
- Shared code: the Movies page search is `src/utils/search.ts` (`matchesSearch`), now used by the e2e helpers as well, so expected counts can't drift. Chart file names come from `src/utils/slugify.ts`. Server tests share `serverPool()`, `errnoError` and `sleep`.
- OpenSpec: `e2e-hardening`, `harden-server-entry`, `prod-deploy`, `reduce-bundle-size` and `upgrade-major-deps` are archived. New main specs: `app-hosting`, `frontend-performance`, `server-exposure`, `server-resilience`.

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **A CSV that fails to load no longer looks like an empty catalogue.** Health reports `error` and catalogue routes return `500` until a reload succeeds, retried on every request. Before, the Dashboard said you had no movies. (B42)
- A port already in use or an invalid `PORT` (`abc`, `5000abc`) prints one line and exits with code 1, instead of showing a stack trace or silently using port 5000. Shutdown waits for in-progress catalogue writes, up to 10 s. An `.env` that exists but can't be read is logged. (B43–B46)
- TMDB posters load in production: the Content-Security-Policy allows `image.tmdb.org` and Ant Design's inline styles.
- The flaky e2e test "director filter applies and shows a chip": the option list could scroll between reading an option and clicking it, so the test selected a different director than the one it checked for. (B48)

### Security
- **Local-only by default.** The API binds `127.0.0.1` (override with `HOST`) and the Vite dev server binds `localhost`, so nobody else on the same Wi-Fi can list or delete movies. (S10)
- `npm audit --audit-level=high` passes again (body-parser, follow-redirects, vite and zod advisories). (B1)

### Removed
- `framer-motion`: the hover lift on stat cards and grid cards is now a CSS transition.
- The unused CRA-era `public/index.html`.

## [0.9.2] - 2026-11-04

### Security
- **The TMDB API key no longer ends up in server logs.** Every TMDB failure (network reset, timeout, 429/5xx after retries, 401) used to log the whole axios error, which printed the key in plaintext about 6 times per entry. The TMDB client now throws a redacted `TmdbRequestError` (HTTP status, error code and request path only), and the server logs one-line messages instead of error objects. (B2)

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **A bad TMDB response can no longer crash the API.** Express 4 ignores errors thrown inside async route handlers, so a TMDB answer with an empty (`null`) body crashed the whole Node process. Every async route now passes errors to the generic `500` handler, and an empty body imports as a row of empty fields.
- **A CSV with a repeated column name can no longer lose data.** When a header names a column twice (e.g. two `Movie ID` columns after a BOM-prefixed file went through `movie-search.py`), the server only ever saw the later, empty column, and the next in-app delete wiped every row's ID for good. The server now refuses to add or delete until the header is fixed by hand, never rewrites the file in that state, and logs which column is duplicated. (Server half of B3; the Python `utf-8-sig` half is still open.)
- After a server restart, the browser can no longer get a "not modified" (`304`) answer for an out-of-date movie list: the `/api/movies` `ETag` now includes a per-process id. (B16)
- An in-app delete no longer overwrites rows that `movie-search.py` or `backfill_posters.py` write while the delete is in progress. The server checks the file again just before replacing it, and if it changed, redoes the delete on the new contents.
- On Windows, a delete no longer fails when antivirus, the search indexer or Excel briefly locks `src/movies.csv`: replacing the file retries `EPERM`/`EBUSY`/`EACCES` for about 750 ms.
- An add or delete whose write succeeded is no longer reported as a `500` when the file check after the write fails. Previously, retrying such an import returned `409`.
- `GET /api/movies/:id` and the Add Movie search now pick up rows another tool added to the file. Search no longer marks those movies as not yet imported, and it returns `503` while the catalogue is still loading.
- Searching by actor no longer lists a film twice when the actor has two roles in it, and results are ordered by popularity before the top-20 cut.

### Changed
- New OpenSpec main spec `server-resilience`, plus 6 new `catalog-persistence` requirements. The `harden-catalogue-server` change is archived (`openspec/changes/archive/2026-11-04-harden-catalogue-server/`).
- Server tests: 44 → 62, including a new `server/__tests__/hardening.test.ts`. `createApp()` takes an optional `fsHooks` test option (`rename`, `stat`) for simulating file-system failures.
- `BUG_BACKLOG.md` is now tracked: the open bug list (B1–B41) plus a per-module code-review/security-review tracker.

## [0.9.1] - 2026-10-28

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **Every chart now uses the shared muted palette.** The Dashboard trend/rating charts and every Stats tab still drew in the old bright hex colours (`#818cf8`, `#34d399`, …) next to the muted category charts. Single-series charts now use one palette colour each, profit/loss bars a semantic positive/negative pair, and line fills and the year × genre heatmap a translucent palette colour. `chartTheme.ts` gains `CHART_PRIMARY`, `CHART_POSITIVE`/`CHART_NEGATIVE` and `withAlpha()`; explicit hover colours are gone (Chart.js derives them).
- Explore's top-20 genre bar no longer repeats colours (bars 1/9/17 used to match). It is one colour now, and counts genres through the shared `groupByField`.
- The Dashboard genre breakdown shows the top 7 genres + "Other" via `topNWithOther`, matching the Stats tabs (it was a hand-rolled top 6).
- Mobile: doughnut legends no longer drop rows. Chart.js caps a bottom legend at half the chart height, so on phones every doughnut uses a compact legend, and the Dashboard genre card is taller (280px).
- Stat cards build their surface from the shared `getCardStyle()` instead of a hand-copied variant. The hero card keeps only its tinted background; its border is now the shared one.

### Changed
- Specs: the `design-system` spec scopes the palette rule to chart colours (stat-card accent colours are out of scope) and adds single-series and profit/loss scenarios. The shell scenario no longer asks for a corner radius on the full-width sidebar/top bar/bottom nav. The `dashboard-layout` spec gains scenarios for every Dashboard drill-down (rating bucket, year trend, recent release, Total Box Office, non-clickable "Other").
- `refine-app-ui` OpenSpec change archived (`openspec/changes/archive/2026-10-08-refine-app-ui/`) with a provenance note on its late-ticked QA tasks. Its specs are now the main `design-system` and `dashboard-layout` specs, and `docs/review-findings-2026-10-15.md` records the review (R1–R7, all resolved).

## [0.9.0] - 2026-10-08

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- **CI green again.** `npm audit --audit-level=high` was failing (11 vulnerabilities: 3 critical, 5 high, 3 moderate) — resolved with in-range bumps (`axios`, `compression`, `express`/`body-parser`/`qs`/`proxy-addr`, `nanoid`, `brace-expansion`, `source-map-js`) plus `"overrides": { "shell-quote": "^1.12.0" }` (a plain `npm audit fix` had downgraded `concurrently` to 9.2.1, which pins the vulnerable `shell-quote@1.8.3`; `concurrently` is kept at `^9.2.4`). e2e tests also stopped matching the Movies search box after its placeholder copy changed in 0.7.0 — the input now has `aria-label="Search movies"` and tests select it by role.
- **Catalogue writes can no longer lose or duplicate rows.** Imports, deletes, and the list reload now run through one serialized op queue, so concurrent deletes or an import landing mid-delete can't clobber each other. Before each write the server re-reads `src/movies.csv` if its `mtime`/size changed, so rows/columns added by `movie-search.py` or `backfill_posters.py` while the server runs are no longer wiped by the next in-app delete. Duplicate imports (double-click, two tabs, or a row added externally while TMDB is fetched) are rejected with `409` and stored once.
- **Just-added/deleted movies show up immediately.** `GET /api/movies` was served with `Cache-Control: public, max-age=60`, so `refetch()` after Add/Delete could show a stale list for up to a minute — now `no-cache` + `ETag` (`304` when unchanged).
- Hand-edited / Excel-saved CSVs: a UTF-8 BOM no longer breaks every `Movie ID` lookup; importing into a file without a trailing newline no longer glues the new row onto the last one; imports refuse (rather than misalign) when the file has no readable header and wait (`503`) until the initial load finishes.
- Titles starting with `=`/`+`/`-`/`@` (e.g. "+1") no longer display with a stray `'` and no longer pick up extra escaping on every rewrite — values are still escaped on disk for spreadsheet safety, but un-escaped on read.
- **Chart drill-downs open exactly what the chart counted.** Every Stats drill-down now carries the page's Release Year Range (a decade/year click is intersected with it) via a new `useDrillDown()` hook (`src/contexts/DrilldownContext.tsx`). Bucketed charts (Dashboard rating, Ratings vote distribution, Runtime length) share one bucket definition between count and click, so a 4.0 rating is no longer in both "2–4" and "4–6" and a 90-min film no longer in both "60–90" and "90–120" (drill-down ranges are tightened to e.g. `[2, 3.999]` / `[90, 119]`; chips show those bounds; the "> 180 min" bucket ends at the dataset's real max runtime). "Other"/"Unknown" slices are no longer clickable and show no pointer cursor (new optional `isClickable` prop on the chart wrappers).
- Range filters exclude unknown values while active: revenue `≤ 0` (1,060 of the 1,961 rows in the real dataset have no recorded revenue and used to pass any range starting at $0) and vote `0` (unrated) — matching how a missing runtime was already handled.
- Stats: an unknown `?tab=` value now shows Overview instead of an empty tab bar, and arriving via a Dashboard link writes `?tab=` immediately so the URL is shareable/reloadable without switching tabs first.
- Money labels: the zero tick on box-office axes and a break-even profit read `$0` (was "N/A"); losses read `-$X`.
- Category charts (language, production company, country, genre polar) cap at 7 named slices + "Other", so the 8-colour palette no longer repeats within a chart; Overview's language chart dropped its leftover 15-colour palette.
- Dashboard "Movies Released" trend is now a continuous 10-year span ending at the latest release year (empty years show 0) — it used to show the last 10 years *that had data*, so the title's range could span gaps.
- **Add/delete no longer resets the Movies page.** A catalogue refresh used to swap the whole page for a loading skeleton, wiping the Add Movie modal's search results and the table's sort/page; refreshes now happen in the background (TopBar spinner; on failure a retry button and the last data stays). Table sort/pagination are kept across refreshes, and both views reset to page 1 only when the search/filters change.
- Export CSV writes rows in the order the table/grid currently shows them (was unsorted despite its tooltip), always includes every catalogue column (was the first row's keys only), and guards formula-like cells.
- Range sliders (filters drawer, Stats year range) apply on release instead of refiltering and re-saving on every drag tick. Restored filters are shape-checked (a corrupted saved value no longer crashes the Movies page) and clamped to the current data span. The theme survives blocked browser storage and, on a first visit, follows the OS light/dark preference.
- **Accessibility & polish.** Icon-only buttons (theme toggle, template download, chart PNG download) have accessible names, and the template download is one link-button instead of a button nested in a link; the Filters button announces "Filters, active" (the badge dot was colour-only); heading/tab emoji are hidden from screen readers. Table rows keep their table semantics — the movie name is now a real button (Enter/Space open the details) instead of overriding the row's role. Light-theme Top-10 ranks 6–10 are readable; "Highest Rated" needs ≥50 votes (no more 10/10-from-one-vote leaders); chart PNG exports have an opaque theme background (dark ones were unreadable); every release date shows as DD-MM-YYYY. Add Movie rejects non-4-digit years with inline feedback (the server silently ignored them) and falls back to the placeholder for broken posters. The mobile bottom nav no longer flashes on desktop at load; `/movies/` highlights its nav item; the error screen fits the content area, clears on navigation, and its "Try Again" reloads the catalogue first; the count badge shows 0 for an empty catalogue.
- Accurate error responses: unknown TMDB id → `404` (was `502`); CSV write failure on import → `500 "Failed to save movie"` (was reported as a TMDB failure); malformed JSON → `400` and oversized body → `413` (were `500`).
- Add Movie: out-of-order search responses can no longer overwrite newer results, and Enter can't fire a second search while one is running; each result row tracks its own import spinner. Movie drawer: delete URL-encodes the id, and deleting a movie that's already gone (e.g. removed in another tab) refreshes and closes instead of showing an error.
- **One CSV value format across all writers.** Missing values are now stored empty everywhere — `movie-search.py` used to write a literal `"N/A"` (79 in the existing dataset: 57 directors, 16 release years), which showed up in charts as a director/year called "N/A"; the server now reads a legacy `N/A` as empty. Production Country/Company are all names, comma-joined (README mapping table and `public/movies.template.csv` previously showed first-entry-only ISO codes like `US`), and the Stats country/company charts split them like Genres — a UK/US co-production now counts toward both countries instead of forming its own "United Kingdom, United States of America" slice.
- `backfill_posters.py` checkpoints and `movie-search.py`'s header migration now write to a temp file and `os.replace()` it into place — interrupting them can no longer truncate `src/movies.csv`.

### Added
- **Server API test suite** — `npm run test:server`: 44 tests on Node's built-in `node:test` (via `tsx --test`, no new framework) covering every route, helmet headers, rate limiting, TMDB retry/backoff, and each catalogue-safety guarantee above (incl. failed-write rollback and import-before-ready). Tests run against per-test temp CSVs with a stubbed TMDB client — they never touch `src/movies.csv` or the network. Runs in CI.
- CI now also type-checks the server (`npm run type-check:server`) — previously `npm run build` only checked `src/`, and `tsx` never type-checks.
- E2E: new "Drill-down consistency" suite (59 tests total) — Dashboard rating bar → list count, scoped Stats drill-down → year + vote chips and count, `?tab=bogus` fallback.
- `docs/audit-findings-2026-10-08.md` — full codebase audit, with the remaining findings queued as OpenSpec changes under `openspec/changes/`; main specs published under `openspec/specs/` (`catalog-persistence`, `catalog-data-format`, `analytics-drilldown`, `movie-browsing`, `accessible-ui`).

### Changed
- Server split for testability: `server/app.ts` exports `createApp({ csvPath, tmdbApiKey, tmdb?, … })` (all routes + catalogue state, no module-level globals), `server/tmdb.ts` holds the retrying axios TMDB client, and `server/server.ts` is now just the entry point (env, `createApp`, `listen`). No behaviour change; the CSV path is still resolved from `process.cwd()`.
- Playwright's `webServer` now waits on the proxied `/api/health`, so tests can't start before Express is up. The config also pins `colorScheme: 'dark'` (the first-visit theme now follows the OS), and heading assertions select by the emoji-free accessible name (`{ name: 'Movies', exact: true }`).
- Delete temp files are uniquely named (`movies.csv.<pid>.<ts>.tmp`); `.gitignore` covers `src/movies.csv*.tmp`.

## [0.8.0] - 2026-08-04

### Changed
- **Design system refinement.** `src/utils/chartTheme.ts`'s `getCardStyle` no longer hardcodes its own per-theme `rgba(...)` values — it now builds from the same CSS custom properties (`var(--glass-bg/border/shadow)`, `src/index.css`) every other glass surface (`StatCard`, `Sidebar`, `TopBar`, `BottomNav`) already used, closing a drift where Dashboard cards looked subtly different from the rest of the app. Token values themselves were also tuned for a calmer look: lower-contrast borders, softer shadows (both themes), and a toned-down hero stat card gradient/border on `StatCard`.
- `CHART_PALETTE` (`chartTheme.ts`) cut from 15 bright/saturated colors to 8 muted ones — every current chart consumer already caps at ≤8 categories via "top N + Other" grouping, so nothing lost distinguishability.
- New `SPACING`/`FONT_SIZE` constants in `chartTheme.ts`, applied wherever a component's existing raw spacing/font-size number already matched one of the new values exactly (`Sidebar`, `TopBar`, `DashboardSection`, `Dashboard.tsx` and its `HighlightCard`/`MiniChartCard`/`CtaCard`) — a light formalization of already-repeated values, not a new scale invented from scratch. `BottomNav.tsx` needed no changes; none of its raw numbers matched.
- Scope was deliberately the app shell + Dashboard only — `Movies.tsx`/`Stats.tsx` page-specific styling untouched. No routing, data-flow, or interactive/drill-down behavior changed.

## [0.7.0] - 2026-07-29

### Added
- **Add Movie year filter.** `AddMovieModal.tsx` gained an optional Year input alongside name/actor. Backend: `GET /api/tmdb/search` accepts `year` (validated `\d{4}`), passed as `primary_release_year` to TMDB's `/search/movie`, and applied as a `release_date` prefix filter when searching by actor credits — narrows results when a common title/actor returns too many hits.
- **Dashboard empty state.** `Dashboard.tsx` now renders an `Empty` (Ant Design, `PRESENTED_IMAGE_SIMPLE`) with a "Go to Movies" CTA instead of stat cards/charts full of zeros when the catalogue has 0 movies.
- **Movies search widened.** `SEARCHABLE_FIELDS` gained `Production Country` and `Release Year`; search also matches the human-readable language name via `getLanguageName` (not just the raw ISO code), so e.g. "french" or "2019" now matches.
- **Stats tab deep-linking via URL.** `Stats.tsx`'s active tab is now synced to a `?tab=` query param (`useSearchParams`, `replace: true`) in addition to the existing `location.state` hand-off from Dashboard/Movies drill-down clicks — the current tab survives a page reload or a shared/bookmarked link.
- **Year Range reset button.** `Stats.tsx`'s Release Year Range slider shows a small "Reset" button next to the current range/count once it's been narrowed from the full dataset span.
- `PosterThumb.tsx` — poster `<img>` (with fallback-on-error) extracted out of `Dashboard.tsx`'s two duplicated inline copies (Highlight cards, Recent Releases) into one shared component.

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- `OverviewTab.tsx`'s count-up animation effect captured `intervalsRef.current` in a local variable at the top of the effect instead of re-reading the ref repeatedly inside callbacks/cleanup — avoids a stale-ref read if the ref's contents changed between the effect running and its cleanup firing.

### Changed
- `useMoviesContext`/`useTheme` hook exports now carry an explicit `eslint-disable-next-line react-refresh/only-export-components` (with a reason comment) instead of silently relying on lint config — both are intentionally co-located with their provider in the same file.
- Movies page toolbar restructured: search stays left-aligned, Filters/view-toggle/Export/Add Movie now grouped in a wrapping flex container on the right (`justifyContent: 'space-between'` on the row) instead of everything jammed into one `flex-end` group — holds up better at narrow widths.

## [0.6.0] - 2026-07-28

### Added
- **Add Movie from TMDB, in-app.** `src/components/AddMovieModal.tsx` (opened via a new "Add Movie" button in the Movies page toolbar) — search by movie name and/or actor, see poster/year/language per result, one-click import. Backend: `GET /api/tmdb/search` and `POST /api/tmdb/import` in `server/server.ts`, using the same `TMDB_API_KEY` env var as `movie-search.py` (loaded server-side via `process.loadEnvFile('.env')`; the key never reaches the client). Import fetches movie details + credits from TMDB, dedupes against the in-memory catalogue, appends a sanitized row (same formula-injection guard as `movie-search.py`) to `src/movies.csv`, and updates the running app immediately — no restart needed. `movie-search.py` is unchanged and still there for bulk/offline use.
- **Delete Movie.** `MovieDrawer` gained a `Delete` button (footer, `Popconfirm`-gated, "This can't be undone"). Backend: `DELETE /api/movies/:id` in `server/server.ts` — removes the row from the in-memory catalogue and regenerates `src/movies.csv` from what's left (`rewriteCsvFile()`, write-to-`.tmp`-then-rename so a crash mid-write can't truncate the file; in-memory removal rolls back if the write fails). `.gitignore` gained `src/movies.csv.tmp`.
- Stats page: a global Release Year Range slider (`src/pages/Stats.tsx`) scopes the movies passed to all 6 tabs at once, instead of each tab always analyzing the full dataset.
- Stats page: every chart card (`src/components/StatsTabs/ChartBlock.tsx`, deduplicated out of all 6 tab files) gained a PNG-download button — queries the card for a `<canvas>` and calls `toDataURL('image/png')`; hidden automatically on non-chart cards (e.g. the Explore tab's Top N Explorer) since none is found.
- Drill-down click-through, extended to most of the Stats page (previously only the Dashboard had this): `HorizontalBarChart` and `PolarAreaChart` gained an `onElementClick` prop matching the pattern already used by `BarChart`/`DoughnutChart`/`LineChart`. Wired up: Overview (language bar, year line), People (top directors), Ratings (vote-average bucket, avg-vote-by-year, avg-vote-by-genre), Runtime (genre polar, runtime-length bucket, avg-runtime-by-decade), Box Office (avg-revenue-by-genre), Explore (genre distribution) — each click navigates to `/movies` pre-filtered. Skipped for actor/production-company/country charts since `FilterState` has no matching field.
- New Stats charts: Box Office gained "Top 20 Most Profitable Films" (revenue − budget) and "Top 20 by ROI" (revenue / budget, floored at a $100K budget to keep tiny-budget outliers from dominating); Ratings gained "Average Vote by Year" (trend line) and a "Vote Count vs Vote Average" scatter plot (new `src/components/Charts/ScatterChart.tsx`, `ScatterController` registered in `src/main.tsx`) to surface few-vote rating outliers; Runtime gained "Avg Runtime by Decade"; People gained "Highest Rated Directors" and "Highest Rated Actors & Actresses" (both floored at 2+ films to avoid one-film outliers dominating).
- `MovieCardGrid` cover image height raised from `180` to `260` to show more of the poster.

### Changed
- `server/server.ts`'s TMDB calls now go through `axios` instead of the native `fetch` (undici) — on some Windows setups undici's TLS connection was getting reset mid-handshake by AV/proxy HTTPS inspection, consistently, not just transiently; axios uses Node's classic `http`/`https` core adapter instead, which isn't affected. Also added a retry-with-backoff (3 attempts, 500ms/1000ms, retrying network errors and `429`/`5xx`) mirroring `movie-search.py`'s `Retry(total=3, backoff_factor=2, status_forcelist=[429,500,502,503,504])` — the Node port had dropped that resilience.

## [0.5.0] - 2026-07-27

### Added
- `MovieCardGrid` gains its own sort dropdown (Name A–Z/Z–A, Year Newest/Oldest, Rating High–Low/Low–High, Runtime Long–Short/Short–Long) — previously only `MovieTable`'s column sorters could reorder results, so switching to Grid view silently dropped sort capability.

- Poster images throughout the app: `MovieCardGrid` cards, `MovieDrawer`, Dashboard Highlight cards, and Dashboard Recent Releases list. CSV gains an optional `Poster URL` column (`src/types/movie.ts`, `public/movies.template.csv`); `src/utils/poster.ts` exports `POSTER_FALLBACK`, a placeholder shown when a movie has no poster or the image fails to load. `movie-search.py` now writes `Poster URL` on new appends and migrates an existing CSV that predates the column (adds the header, backfills blank).
- `backfill_posters.py` — one-off script to fill `Poster URL` for rows already in `src/movies.csv` that predate the column. Looks each row up on TMDB by `Movie ID`, checkpoints every 100 rows, and reports a specific skip reason per row (`not_found_on_tmdb (404)`, `no_poster_on_tmdb`, `request_timeout`, `request_error (...)`, `missing_movie_id`).
- Dashboard: hero-styled "Total Movies" stat card and icons on all Overview stat cards (`StatCard` gained `hero`/`icon` props).
- `LoadingError.tsx` renders a skeleton placeholder layout (Ant `Skeleton`) instead of a bare spinner while movies are loading.
- `MovieCardGrid` gains a 6-cards-per-row layout at the `xl` (≥1200px) breakpoint, with denser card padding/fonts/poster height — previously capped at 4/row on all wide screens.
- `BottomNav`'s active link now sets `aria-current="page"`; Dashboard's Recent Releases list items gained `role="button"`, `tabIndex`, `onKeyDown` (Enter/Space), and `aria-label`, matching the keyboard-accessibility pattern already used by `MovieCardGrid`/`MovieTable`.
- Dashboard drill-down interactivity: Highlight cards (Top Rated/Most Popular/Newest) are now clickable/keyboard-activatable, opening that movie's `MovieDrawer` (`StatCard` and `HighlightCard` gained an `onClick` handler with matching `role`/`tabIndex`/`onKeyDown`). The Total Box Office stat card navigates to the Stats page's Box Office tab. The three "Trends & Breakdown" mini-charts (year trend line, genre doughnut, rating bar) gained an `onElementClick` handler (`src/components/Charts/{LineChart,DoughnutChart,BarChart}.tsx`, wired via Chart.js's native `onClick`/`onHover` options) — clicking a point/slice/bar navigates to `/movies` pre-filtered to that year, genre, or vote range via `react-router`'s `navigate(path, { state })`, consumed once on mount by a new effect in `Movies.tsx` and then cleared from history state. `Stats.tsx`'s `Tabs` is now controlled (`activeKey`) so it can be deep-linked to a specific tab the same way.
- "Movies Released — Last 10 Years" Dashboard chart title is now computed from the actual year span shown (e.g. "Movies Released — 2016–2026") instead of a hardcoded "Last 10 Years" that could be inaccurate for smaller datasets.
- 2 new Playwright tests (53 → 55) covering highlight-card click-to-drawer and Total Box Office click-to-tab; the three chart-drill-down click handlers are exercised only via `tsc` type-checking, not e2e — canvas pixel-coordinate clicks are too fragile for reliable Chart.js element-hit testing in Playwright.
- 1 new Playwright test (55 → 56) for the grid sort control (A–Z vs Z–A produces a different first card).

### Changed
- `FiltersDrawer.tsx` footer dropped its own "Clear all" button (duplicated `ActiveFilters.tsx`'s page-level "Clear all" chip-row button, doing the identical `onChange(DEFAULT_FILTERS)` reset) — footer is now just "Done".
- Movies page search input's `maxWidth` raised from `260` to `360` (`flex-basis` `200`→`240`) — the toolbar is now right-aligned (`justifyContent: 'flex-end'`) with room to spare, and 260px read as unnecessarily cramped.
- Filter persistence (`usePersistedFilters.ts`) moved from `localStorage` to `sessionStorage` — filters now survive in-app navigation within a tab/session but reset on a new tab or browser restart, instead of surviving indefinitely (including across server restarts, which was the reported surprise).
- Chart.js registration (`src/main.tsx`) now imports only the specific controllers/elements/scales/plugins actually used by `src/components/Charts/*`, instead of `registerables` (the entire library) — smaller `vendor-charts` bundle.
- Every `src/components/Charts/*` wrapper memoizes its `options` object via `useMemo`, so an unrelated parent re-render no longer forces the chart to rebuild and re-diff its full options tree on every render.
- CI dependency-audit gate (`.github/workflows/ci.yml`) tightened from `npm audit --audit-level=critical` to `--audit-level=high` — this surfaced 3 advisories the `critical` gate had been masking, all now resolved: `tsx` bumped to `4.23.1` (pulls a patched `esbuild`, fixing a Windows dev-server path-traversal advisory), and `react-router-dom` (frozen at `7.18.1`, itself just `export * from "react-router"`) replaced with `react-router@^8.3.0` directly, fixing a CSRF advisory in react-router's unstable RSC mode (unused by this app, but no non-breaking fix existed on v7). `npm audit` is clean (0 vulnerabilities) as of this release.
- **Node.js floor raised from 20+ to 22.22+** — required by `react-router@8`. `.github/workflows/ci.yml` and `package.json#engines` updated to match.
- All 5 `react-router-dom` imports (`App.tsx`, `BottomNav.tsx`, `ScrollToTop.tsx`, `Sidebar.tsx`, `Dashboard.tsx`) and the `vite.config.ts` `manualChunks` vendor-react entry now reference `react-router` — same APIs (`BrowserRouter`, `Routes`, `Route`, `Link`, `useLocation`, `useNavigate`), no other code changes needed.
- `chartjs-chart-treemap` dependency removed — unused in `src/` (never imported), was still listed in `package.json` and `vite.config.ts`'s `vendor-charts` chunk.
- `MatrixChart.tsx` — `chartData` (not just `options`) now memoized via `useMemo`, closing the gap from the earlier chart-memoization pass.
- `Sidebar.tsx`'s nav `Link`s now set `aria-current="page"` for the active route, matching `BottomNav`.
- `movie-search.py` sanitizes CSV field values starting with `=`, `+`, `-`, or `@` (prefixes a `'`) to prevent formula injection if the CSV is later opened in Excel/Sheets.
- 6 new Playwright tests (47 → 53) across 2 new suites — **Movies Grid View** (poster image renders, card keyboard-activatable, grid page-size changer) and **Movies Advanced Filters** (director filter chip, runtime/revenue range sliders) — closing coverage gaps left by this release's UI additions.

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- `server/server.ts` resolved the CSV path via `__dirname`, which pointed at the wrong directory once compiled (`server/dist/server/`) — the compiled production server silently served an empty dataset. Now resolved via `process.cwd()`, correct under both `tsx watch` (dev) and the compiled build.
- `movie-search.py` was appending to `movies.csv` in the process's working directory instead of `src/movies.csv`, silently diverging from the file the server actually reads. TMDB API key is now always passed via `requests`' `params=` (previously string-interpolated into the URL for 3 of the 5 endpoints); network-error dialogs no longer echo the raw exception back to the user, which could have surfaced the request URL (and key) on-screen.
- `MovieCardGrid` cover image was missing `width: 100%`, so posters could render at their natural width and break card alignment.
- `MovieDrawer` now always renders the poster block (with fallback) instead of omitting it entirely when `Poster URL` is blank, and sets a fixed image `height` to stop layout shift while it loads.

## [0.4.0] - 2026-07-25

### Added
- Mobile bottom navigation (`src/components/BottomNav.tsx`) — replaces `Sidebar` below the `sm` breakpoint (Ant Design `Grid.useBreakpoint()`); Dashboard/Movies/Stats links with active-route highlighting, safe-area padding for notched devices.
- `src/components/LoadingError.tsx` — shared loading spinner / error alert wrapper, factored out of `Dashboard.tsx`, `Movies.tsx`, `Stats.tsx` (each previously duplicated the same loading/error branch).
- `src/utils/formatDate.ts` (`formatDateDDMMYYYY`) — release dates now render as `DD-MM-YYYY` in `MovieTable` and `MovieDrawer`.
- Backend hardening: `helmet()` for security headers, `express-rate-limit` on `/api` (300 req/min), CORS restricted to `CLIENT_ORIGIN` env var (defaults to `http://localhost:3000`) instead of open `cors()`, `Movie ID` param validated (max length) before lookup, and a catch-all error-handling middleware so unhandled route errors return a `500` JSON body instead of leaking a stack trace.
- CI: `npm audit --audit-level=critical` step runs before lint/build/e2e.
- Keyboard accessibility on `MovieTable` rows and `MovieCardGrid` cards — `role="button"`, `tabIndex`, `aria-label`, and Enter/Space activation alongside click.
- `MovieTable` gained sorters on ID, Genres, Actors, Production Company; `Genres`/`Actors`/`Production Company`/`Country` columns hide progressively on narrower viewports (`responsive: ['md'|'lg']`).

### Changed
- `TopBar` no longer renders a per-page title — `Dashboard`, `Movies`, and `Stats` each render their own page heading inline instead, matching the mobile bottom-nav pattern of not relying on the header for page identity.
- Sidebar is now conditionally rendered (`screens.sm`) instead of always-mounted-but-collapsed; its logo links back to `/`.
- `Movies.tsx` defaults to grid view on first load under the `sm` breakpoint (table view remains default on larger screens).
- `MovieDrawer` and `FiltersDrawer` go full-width (`100%`) below the `sm` breakpoint instead of a fixed `480`/`400`px width.
- `MovieCardGrid` pagination switches to Ant's `simple` mode and drops the size-changer/total-count text below `sm`.
- `eslint.config.mjs` ignores `.claude/**`.

## [0.3.0] - 2026-07-25

### Added
- `src/pages/Movies.tsx` (`/movies`) — the filterable catalogue split out of `Dashboard`, with a table/grid view toggle (`Segmented`). `src/components/MovieCardGrid.tsx` is the new card-grid view, alongside the existing `MovieTable`.
- Director multi-select filter, runtime range slider, and box-office revenue range slider, plus removable chips summarizing every active filter. `FilterState` (`src/types/movie.ts`) gained `directors`, `runtimeRange`, `revenueRange`.
- Sidebar gained a "Movies" nav entry; sidebar is now sticky-positioned.
- `src/components/DashboardSection.tsx` — shared title + content wrapper standardizing spacing across all Dashboard sections.
- Dashboard gained a "Trends & Breakdown" section: 10-year release trend (line), top-6 genre breakdown (doughnut), rating distribution (bar), and a clickable Recent Releases list — all compact previews, with a "Full analytics" link to `/stats`.
- `src/components/FiltersDrawer.tsx` — category (language/genre/director) and range (year/vote/runtime/revenue) filters moved into a right-side drawer opened via a "Filters" button (dot badge when active), replacing the inline collapsible filter card. `src/components/ActiveFilters.tsx` renders removable chips + "Clear all" directly on the page; search stays an always-visible toolbar input. Shared chip/active-state logic factored into `src/utils/filterChips.ts`.
- 7 new Playwright tests (40 → 47) covering the Movies page split, table/grid toggle, drawer-from-card, and the Filters drawer open/close flow.

### Changed
- `Dashboard.tsx` (`/`) is now a landing summary — stat cards, highlights, trend/breakdown charts, and CTA cards to Movies/Stats — instead of hosting the movie table directly.
- Express API routes moved under `/api` (`/api/health`, `/api/movies`, `/api/movies/:id`) so Vite's dev proxy can't collide with the client-side `/movies` route. `vite.config.ts` proxy and `MoviesContext`'s fetch updated to match.
- `vite.config.ts` dev server now binds with `host: true` (LAN-accessible during dev).

## [0.2.1] - 2026-07-16

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- Mobile/narrow-viewport layout — `Sidebar` now auto-collapses to icon rail below 768px via Ant Design's `Grid.useBreakpoint()`, instead of staying expanded and squeezing the table unusably narrow. Manual collapse toggle still works within a breakpoint. Implemented as a render-phase state sync (not a `useEffect`) to satisfy `eslint-plugin-react-hooks`'s `react-hooks/set-state-in-effect` rule. (`src/App.tsx`)

## [0.2.0] - 2026-07-16

### Added
- `LICENSE` — MIT.
- `.github/workflows/ci.yml` — GitHub Actions CI: lint, build, and Playwright e2e (seeded from `public/movies.template.csv`) on push/PR to `main`.
- `docs/screenshots/` — dashboard, stats overview, movie drawer, and mobile screenshots, embedded in `README.md`.
- `engines.node` (`>=20`) in `package.json`.
- README overhaul: real CI/license badges, Highlights section, screenshots, no-hosted-demo note, `src/` vs `public/` rationale for `movies.csv`, TMDB attribution note, corrected `movie-search.py` duplicate-handling docs (skips, doesn't update), grouped Scripts table, architecture diagram, documented API error responses (`404`/`503`), Performance/Deployment/Contributing/Roadmap sections.

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- `src/components/Charts/MatrixChart.tsx` — replaced three `as any` casts (flagged by the new CI lint step) with `as unknown as <ConcreteType>` per the pattern in `CLAUDE.md`, since `chartjs-chart-matrix`'s `'matrix'` type isn't in Chart.js's base type registry.

## [0.1.2] - 2026-07-15

### Added
- `movie-search.py` — Tkinter GUI to search TMDB by movie/actor name and language, then append picked results straight to `src/movies.csv`. Handles pagination, retries, and duplicate detection.
- `requirements.txt` — `requests`, `python-dotenv` for the search script.
- `.env.example` — placeholder for `TMDB_API_KEY`.

### Security
- `movie-search.py` reads `TMDB_API_KEY` from a local `.env` (via `python-dotenv`) instead of a hardcoded key; script now exits with a clear error if the var isn't set. `.env` was already covered by `.gitignore`.

## [0.1.1] - 2026-07-14

### Fixed
- **Link buttons readable on the light theme** (B265, found by `/code-review`). "Pick something to watch" and "Full analytics" took antd's link colour (the brand accent, about 2.8:1 on the light page); the light theme now gives link buttons the primary-button indigo `#4f46e5` (6.2:1). An e2e test in the Theme suite checks it.
- Overview stat cards (Total Movies, Average/Longest/Shortest Runtime, Total Time Spent, Hours/Days/Years Watched) could get stuck at `0` and never animate. React 18 StrictMode's dev-only mount → cleanup → remount cycle cleared the count-up `setInterval`s and left a stale "already animated" ref, so the remount saw no change and never restarted the animation. Cleanup now resets that ref, so remounts re-arm correctly. (`src/components/StatsTabs/OverviewTab.tsx`)

### Added
- `CLAUDE.md` — repo guidance for Claude Code sessions (stack, commands, architecture, gotchas).
- `CHANGELOG.md` (this file).
- `features.txt` — plain-text feature list.
- `Thumbs.db` / `desktop.ini` added to `.gitignore`.

## [0.1.0] - 2026-07-03

Initial tracked baseline: React 19 + TypeScript + Vite dashboard with filterable movie table, detail drawer, CSV export, 6-tab statistics page (Overview, People, Ratings, Runtime & Geography, Box Office, Explore), light/dark theme, Express/CSV backend, ESLint, and 40 Playwright E2E tests.

---

## Appendix: BUG_BACKLOG.md update log (2026-10-28 to 2026-12-12)

Moved here from the head of `BUG_BACKLOG.md` by `agent-context-slim`, unchanged.

Last full sweep: **2026-10-28** (v0.9.1, working tree on `main`). Last updated **2026-11-07**, v0.11.0 (Batch A review: B51–B60 added and fixed, §3c, §6 batch column; Batch B review: B61–B67 added and fixed with B3/B8/B9, §3d; Batch C review: B68–B78 added, all but B75 fixed, §3e; §6 Fix column + batch status). Updated **2026-11-14**, v0.11.1: Batch B re-review B79–B86 and follow-up B87–B93 added and fixed, §3f. Updated **2026-11-20**, v0.11.2 (all 75 §6 modules reviewed; fixes proposed, none applied yet): Batch D review (app shell) B94–B101 added, §3g, owned by `fix-app-shell-review`; Batch E review (contexts + hooks) B102–B107 added, §3h, owned by `fix-contexts-hooks-review`; Batch F review (Dashboard) B108–B116 added, §3i, owned by `fix-dashboard-review`; Batch G review (Movies page + filtering) B117–B123 added, §3j, owned by `fix-movies-filtering-review`; Batch H review (Movies views + mutations + export) B124–B130 added, §3k, owned by `fix-movies-views-review`; Batch I1 review (Stats page) B131–B135 added, §3l, owned by `fix-stats-review`; Batch I2 review (Stats tabs) B136–B138 added, §3m, owned by `fix-stats-tabs-review`; Batch J review (chart wrappers) B139–B142 added, §3n, owned by `fix-chart-wrappers-review`; Batch K review (utils + types) B143–B151 added, §3o, mostly owned by `fix-utils-types-review` (B146/B147 open); Batch L review (server tests) B152–B161 added, §3p, owned by `fix-server-tests-review`; Batch M review (e2e spec + helpers) B162–B171 added, §3q, owned by `fix-e2e-review`. Updated **2026-11-21**, v0.11.3: `fix-utils-types-review` applied and archived; B143–B145 and B148–B151 fixed, B15 partly fixed (new `npm run test:unit`), §6 rows 53, 56–61, 75 and Batch K Fix ☑. Updated **2026-11-21**, v0.11.4: `fix-contexts-hooks-review` applied and archived; B102–B107 (and B22, same as B102) fixed, §6 rows 17–22 and Batch E Fix ☑. Updated **2026-11-21**, v0.11.5: `fix-app-shell-review` (B94–B101, B27) and `fix-chart-wrappers-review` (B139–B142, B13 at wrapper level, B26) applied and archived; §6 rows 9–16, 44–51 and Batches D and J Fix ☑ (the Batch D row's extra cell repaired). v0.11.8 (2026-11-21): `fix-movies-filtering-review` (B117–B123, B5, B20 trim part) applied and archived; §3j fixed; §6 rows 24, 30–32, 54, 55, 74 and Batch G Fix ☑; §6 tidied (legend, Batch F/G cells, stale §0/§5 rows, Batch N rows 76–80). v0.11.7 (2026-11-21): `/code-review` + `/simplify` of the staged 0.11.3–0.11.6 changes; B172–B176 added and fixed, §3r. v0.11.6 (2026-11-21): `fix-movies-views-review` (B124–B130, B14, B17, B19, B21, B31, B37; B24/B30 drawer and grid parts) applied and archived; §6 rows 26–29, 52 and Batch H Fix ☑. Same day as v0.11.2: older open items that the Batch D–H entries duplicate were cross-referenced both ways (◐ prefix = owned by an in-flight change). Read-only sweep: four parallel reviewers (server/scripts/CI, Movies page, analytics, shell/tests), then a merge pass. Earlier records: `docs/audit-findings-2026-10-08.md` (S/F/C/T IDs) and `docs/review-findings-2026-10-15.md` (R1–R7, all resolved). Updated **2026-11-22**, v0.11.9: `fix-dashboard-review` applied and archived; B108–B116 fixed (B109's error is an inline `Alert`, not antd `message`, to keep the landing bundle flat), B7 and B30 closed, Dashboard parts of B13/B24 done, B10 still open; §6 rows 23, 33–35 and Batch F Fix ☑; new row 81 (`ChunkErrorBoundary.tsx`, unreviewed). Same day: `fix-stats-review` applied and archived; B131–B135 fixed, B4, B24, B25, B34 closed, OverviewTab/ExploreTab part of B13 done; §6 rows 25, 36–38, 43 and Batch I1 Fix ☑. Same day: `fix-stats-tabs-review` applied and archived; B136–B138 fixed, B6 and B18 closed, the last (People/Ratings/Runtime/BoxOffice) caller part of B13 done; §6 rows 39–42 and Batch I2 Fix ☑. Same day: `fix-server-tests-review` applied and archived; B152–B161 fixed (tests only, plus an `fsHooks.appendFile` seam); §6 rows 62–66, 68, 70, 71 and Batch L Fix ☑. 2026-11-23 (v0.11.10): `fix-e2e-review` archived; B162–B171 fixed (tests only, plus `src/utils/chartBuckets.ts`); §6 rows 67, 73 and Batch M Fix ☑. 2026-11-23 (v0.11.12): `/code-review` (high) of the staged 0.11.8–0.11.11 diff logged B187–B193 (§3u); B187–B190 and B193 fixed, B191 accepted, B192 open. Same day: quick wins B12, B23, B29, B32, B36 fixed. Same day, second pass: B10, B11, B15, B20, B28, B33, B35, B38, B40, B41, B47, B49, B50, B146, B147 fixed; B39 closed as by-design; B75, B191, B192 closed as won't-fix; 10 §4 scenarios covered; rows 87–88 added (unreviewed). Same day, v0.12.0: `/code-review` (high) of the whole uncommitted diff logged B194–B200 (§3v), all fixed; rows 87–88 CR ☑ (covered by that diff review; SR not run), rows 89–101 added (new modules plus config/entry files never tracked) as Batch O, with 86–88; v0.12.1: Batch O reviewed (CR B201–B208, §3w, all fixed or documented; SR nothing at ≥ 8). Same day: the last §4 spec gaps covered (e2e 136 → 153, unit 57 → 58), then a `/simplify` pass (B202 moved to a PageTitle-above-LoadingError layout, B203 to antd tokens, `mockDelete` helper, cheaper canvas sweeps; e2e 154), then a `/code-review` of the staged diff (B209–B215, §3x, all fixed; e2e 153, unit 60); the stale "Suggested grouping" diagram removed (every group in it is done). **2026-12-08**, v0.13.0: six feature changes from `IDEAS.md` Batch A implemented and archived; the first test run of the new code found B216–B218 (§3y, all fixed); their new modules are §6 Batch P (rows 102–116), **not reviewed yet**. Updated **2026-12-08**, v0.14.0: Batch B (`import-extended-columns`, `retire-python-tools`, `movies-csv-path`) archived; its test run and `/code-review` (high) found B219–B226 (§3z, all fixed); row 116 added to Batch P, rows 84 and 114 retired with the Python tools. Updated **2026-12-08** (Batch C changes, uncommitted): `/simplify`, `/code-review` (high) and `npm audit` on the four open changes found B227–B240 (§3aa): 2 fixed, **12 open**. Updated **2026-12-09**: B227–B233, B235–B237 and B239 fixed (B231 allowlisted); B240 open until the four Batch C changes are archived. Updated **2026-12-09**, v0.15.0: B227–B239 fixed (B231 allowlisted, B234/B238 already fixed), `lint-codebase-rules` archived; B241 and B242 found and fixed while running `hermetic-e2e-runs` tasks (13 of 16 done); B240 open until the other three Batch C changes are archived. §6 gains Batch Q (rows 117–127). Updated **2026-12-09**, v0.16.0: IDEAS.md Batch D (`shell-theme-contrast`, `sidebar-nav-links`, `reduced-motion`, `tmdb-attribution`) implemented and archived; B243 and B244 (§3ab) fixed; a `/simplify` pass, a `/code-review` (high) of the diff and its first test runs found B245–B252 (§3ac): B246 accepted, B250 open (the WebKit phone smoke test fails in CI only), the rest fixed. §6 gains Batch R (rows 128–133). Updated **2026-12-09**, v0.17.0: B250 fixed (CI green on `ca17799`, WebKit headed under `xvfb-run`); B240 fixed (CLAUDE.md names every open change); `bundle-composition-guard` and `e2e-a11y-and-webkit-smoke` archived; Batch R Fix ☑. IDEAS.md Batch E (`catalogue-load-resilience`, `theme-system-choice`, `movie-numbers-layer`, `filters-in-url`) implemented, not yet tested; its new modules (`moviesLoad.ts`, `resolveTheme.ts`, `filterUrl.ts`, `movieNumbers.ts`) are §6 Batch S (rows 134–141). Same day: a `/simplify` pass, a `/code-review` (high) and the narrowed test runs found B253–B263 (§3ad): all fixed but B262 and B263. Updated **2026-12-10**, v0.18.0: IDEAS.md Batch F reviewed and proposed as `stat-value-contrast`, `dashboard-honest-highlights`, `dashboard-starting-points`; all three implemented, not yet tested (light-theme stat values were 1.5:1–3.0:1, a defect axe can't see on the glass, B244; fixed inside the change, no B-ID). New modules (unreviewed): `src/utils/dashboardData.ts`; test-only `tests/unit/contrast.ts`, `tests/unit/statAccents.test.ts`, `tests/unit/dashboardData.test.ts`. Same day: the narrowed runs passed (unit 74/74, lint, type-check, build + `check:bundle`, e2e 63/64) and found B264 (flaky WebKit smoke under load, open); the stat test caught `#dc2626` at 4.45:1 on the hero tint (red shade now `#b91c1c`). Then `theme-system-choice` 1.2 (mutation check) and `hermetic-e2e-runs` 3.2 (full local e2e 221/221, 13.1 min, retries 0; B263 and B264 didn't recur) and 3.3 passed. All five changes archived 2026-12-10 (rows 135 and 141 Fix ☑ with `theme-system-choice`); their new modules are §6 Batch T (rows 142–145), not reviewed yet. Same day: a `/simplify` pass (shared unit fixture, `isReleased` moved to `movieNumbers.ts`, one Dashboard memo) and a `/code-review` (high) found B265 (light link buttons 2.8:1), fixed. Updated **2026-12-11**, v0.21.0 (with v0.20.0's Batch H): Batch I1 `/simplify` + `/code-review` (high) found B283–B291 (§3ag), all fixed; narrowed tests found B292 (tests only), fixed. Updated **2026-12-11**, v0.21.1: IDEAS.md Batches I2 and J reviewed and proposed as six OpenSpec changes (`stats-honest-averages`, `stats-film-clicks`, `stats-tabs-regroup`, `chart-test-registry`, `dashboard-chart-access`, `chart-readability`), none applied; no new B-IDs; §6 rows 39–51 stay ☑ (their new modules get rows when the changes land). Updated **2026-12-11**, v0.22.0: all six implemented; `/simplify`, `/code-review` (high) and `/security-review` of the working tree found B293–B296 (§3ah), all fixed; SR no findings; §6 gains Batch X (rows 173–181), CR/SR ☑, Fix ◐ until archived; not yet tested. Updated **2026-12-11**, v0.22.1: narrowed runs passed (unit 165/165, lint, type-check, build + `check:bundle`, e2e 182/183); the one failure was B264 recurring, now fixed with `test.slow()`; all six changes archived, Batch X Fix ☑. Updated **2026-12-11**, v0.22.2 (unreleased): the IDEAS.md Batch K review found B297 (§3ai), fixed by `stats-aggregation-safe-keys` (implemented, not yet tested). Updated **2026-12-11** (Batch L, unreleased): B298 and B300–B303 fixed, B299 open (§3aj). Updated **2026-12-12**, v0.23.0: Batches K/L tested (B297, B298, B300–B303 confirmed fixed) and six changes archived; §6 gains Batch Y (rows 182–191); the `chart-palette-validated` screenshot check found B304–B308 (§3ak, all open; none is a palette problem). Updated **2026-12-12**, v0.23.1: `server-test-coverage` archived (Windows job green on 3475e87; row 189 Fix ☑); `spec-scenario-tests` baseline generated and its CI step added (rows 184/191 Fix ◐ until archived after the next CI run); IDEAS.md Batch M proposed as five OpenSpec changes, none applied; no new B-IDs. Open in §1–§3: B262, B263, B299, B304–B308. This file lists only **open** items. Line numbers are pointers, so re-check them before editing. Updated **2026-12-12**, v0.24.0: Batch M — B309/B310 found by the new browser-error guard and fixed (§3al); §6 Batch Z (rows 192–199) reviewed. Updated **2026-12-12**, v0.25.0 (Batch N): the narrowed runs found B311 (§3am), fixed; §6 Batch AA (rows 202–203), `/code-review` and `/security-review` no findings. Updated **2026-12-12**, v0.26.0: Batch O (§6 Batch AB, row 204) reviewed — B312–B315 (§3an) fixed; narrowed runs found B316/B317 (§3ao, older races), both fixed. Updated **2026-12-12** (triage): every open item re-checked against the code and the real catalogue; B263 (no recurrence), B299 (theoretical) and B307 (ink already 7:1+, unit-tested) closed ✖; B262, B304–B306 and B308 confirmed with fixes sketched (B308 raised to confidence H). Same day, the `IDEAS.md` triage moved two confirmed defects here as B318 and B319 (§3ap). Open: B262, B304–B306, B308, B318, B319.
