# IDEAS — Batch O · Modules added in 0.11.11–0.12.0, plus config/entry files

Scope: `BUG_BACKLOG.md` §6 Batch O, rows 86–101. Covers:
- New modules: `EmptyState.tsx`, `PageTitle.tsx`, `retryableLazy.ts`, `documentTitle.ts`,
  `firstPage.ts`, and the `search`/`persistedFilters` unit tests.
- Config and entry files: the three tsconfigs + `server/tsconfig.test.json`, `package.json`,
  `ci.yml`, `robots.txt`, `index.html`, `public/theme-init.js`, `src/index.css`.

All are CR/SR/Fix ☑ (B201–B208). Explored 2026-12-03; **reviewed again 2026-12-11** against the
code as it is now. **Proposed 2026-12-12** as five OpenSpec changes (below); nothing implemented yet.

Feasibility checked before proposing (2026-12-12): every page scan in `a11y.spec.ts` covers the whole
page, so axe's `page-has-heading-one` can run as a rule-only pass (it is `best-practice`-tagged, so
`withTags` can't add it alone); three e2e assertions select Dashboard sections by `level: 4`. Six
focus outlines are `#818cf8`, two already `var(--accent-text)`; `themeTokens.test.ts` already
parses `index.css`. Latest action releases are v7 (checkout v7.0.1, setup-node v7.2.0,
upload-artifact v7.0.2). Local Node is 24.20.0, CI 22. TypeScript flags measured with `tsc
--noEmit`: app ES2022 and server ES2023 0 errors; `noImplicitOverride` 9 (app, error boundaries
only); `verbatimModuleSyntax` app/tests 0, server 158 (CommonJS emit); `noUncheckedIndexedAccess`
app 77, tests 252, server 9, server tests 80. A glob `include` for the server lists the same 15
files as the hand list. Two tsconfigs carry comments (not plain JSON).

| Change | Ideas | Order |
|---|---|---|
| `page-outline-and-titles` | P1.1, P3.1 (one h1 per page, no skipped levels, axe rule; tab titles name the open movie / Stats tab) | any time |
| `theme-focus-and-overrides` | P1.2, P2.1 (`--focus-ring` at 3:1 on both themes; `!important` only for the glass fallback; dark tab hover = accent) | any time |
| `ci-supply-chain` | P1.3, P2.3 (actions pinned to v7 SHAs, Dependabot, time limits, PR-only cancel; Node 24.20.0 in `.nvmrc`, engine-strict) | any time |
| `typescript-tighten` | P2.2, P3.3 (ES2022/ES2023, `noImplicitOverride`, `verbatimModuleSyntax` app+tests, `noUncheckedIndexedAccess` server; glob include) | after `ci-supply-chain` is nicer (Node 24), not required |
| `dev-commands` | P2.4, P2.5 (`npm run verify`; a dev runner that names a busy port's owner and stops both servers) | any time |

**Not proposed (2026-12-12):** P3.2 *Parallel CI jobs* — each job repeats `npm ci`, and push-to-red
time isn't a problem today; revisit if it becomes one.

Already logged elsewhere (not repeated): review-tracker drift check (N P1.1), `axios` out of the
browser (N P2.2), production-build e2e (M P1.2), Windows CI (✅ `server-test-coverage`).

```
 tsconfig.json ES2020 · tsconfig.node.json ES2022 · server/tsconfig.json ES2020 + 15 hand-listed files
 package.json  no `verify` · dev = bare `concurrently` (Windows orphans) · engines >=22.22.0, no .nvmrc
 ci.yml        build-and-test (serial) + server-and-unit-windows · actions by tag @v4 · no
               concurrency/timeout · no .github/dependabot.yml
 index.css     6 focus outlines hardcoded #818cf8 (light: ~2.8:1) · 8 !important (2 dead Menu rules,
               3 dark Tabs rules fighting the Tabs tokens)
 PageTitle = h3 · DashboardSection h4 · ChartBlock h5 · only h1 is AppCrashBoundary's
```

**Removed on review (2026-12-11):**
- *P3.1 Head metadata (`<noscript>`, `noindex`).* The app is a local/LAN tool, `robots.txt`
  already disallows everything, and nothing links to it publicly; a blank page without JS is fine
  for its users.
- *P3.4 `EmptyState` variants.* No caller needs a second action or icon today (the empty
  Movies result shows the result count line and the empty table); add props when one does.
- *P1.3 as written ("the include list will bite the store split").* The split landed and the
  list was kept up by hand. Reworked as P3.3 below: TypeScript emits every file the entry imports,
  so the hand list is the wrong thing to warn about.

---

## P1 — worth doing next

### P1.1 The page has no h1 ✅ Done (`page-outline-and-titles`)
Every page's main heading is `PageTitle` at h3, sections are h4 (`DashboardSection`), chart
cards h5 (`ChartBlock`, an h3→h5 skip inside Stats tabs), and the only h1 in `src/` is the crash
screen's. Screen-reader users who jump to "heading level 1" find nothing, and the outline starts
at level 3. Make `PageTitle` an h1 with the current h3 size, `DashboardSection` and the Stats tab
sections h2, `ChartBlock` h3. Two e2e assertions use `level: 4` (Dashboard sections) and change
with it; everything else selects headings by role + name. `a11y.spec.ts` doesn't flag this today
(axe's `page-has-heading-one` is a best-practice rule, not in the WCAG tags it runs): add that rule
to the scan.

### P1.2 Focus rings fail contrast on the light theme ✅ Done (`theme-focus-and-overrides`)
Six `:focus-visible` outlines in `index.css` are hardcoded `#818cf8` on both themes
(`.movie-name-button`, `.metric-value-button`, `.tag-drill-button`, `.chip-remove-button`,
`.recent-release-button`, `.chart-data-scroll`); B209 measured
that colour at ~2.8:1 on the light background, below WCAG 1.4.11's 3:1 for focus indicators.
`--accent-text` already holds the right pair (`#818cf8` / `#4f46e5`, and `.side-nav-link` uses it).
Add a `--focus-ring` variable (= `--accent-text`), use it in all of them, and extend
`themeTokens.test.ts` to fail when a hardcoded colour appears in a `:focus-visible` rule or the
ring drops under 3:1 on either background.

### P1.3 Harden the CI supply chain ✅ Done (`ci-supply-chain`)
- Actions are referenced by tag (`actions/checkout@v4`, `setup-node@v4`, `upload-artifact@v4`,
  now in two jobs). A moved tag runs new code with the repo token. Pin each to a full commit SHA
  (tag in a comment).
- No `.github/dependabot.yml`. One for `npm` + `github-actions` (weekly, minor/patch grouped)
  keeps the pins and the lockfile fresh, and surfaces the TypeScript 7 unblock (CLAUDE.md:
  propose it once typescript-eslint allows 7). Mind `allowScripts`' exact esbuild version
  (`allowScripts.test.ts`): a Dependabot esbuild bump must update both, so group them.
- `concurrency: { group: ci-${{ github.ref }}, cancel-in-progress: true }` and a
  `timeout-minutes` per job, so a hung WebKit run (B250-style) can't burn 6 hours.

---

## P2 — clear value, more design needed

### P2.1 Fewer `!important` overrides (three of them fight the theme tokens) ✅ Done (`theme-focus-and-overrides`)
`index.css` has 8 `!important` rules:
- `.ant-menu-dark .ant-menu-item-selected` / `:hover` (2): dead since `sidebar-nav-links`
  removed antd `Menu` from the Sidebar (the Table filter dropdown's menu isn't `ant-menu-dark`).
  Delete.
- `[data-theme="dark"] .ant-tabs-*` (3): the dark Tabs divider, inactive and hover colours. The
  hover rule overrides `components.Tabs.itemHoverColor` (= `accentText`) in `App.tsx`, so the token
  and the CSS disagree about dark-theme hover. Move them to `itemColor` / `itemHoverColor` /
  the divider token in the dark branch, and pick one hover colour.
- Table row hover / odd rows (2): antd 6 `components.Table` `rowHoverBg` covers the hover; the
  zebra row stays a class but may not need `!important`.
- The `@supports not (backdrop-filter)` glass fallback (1): legitimate, keep.

### P2.2 Stricter, more uniform TypeScript ✅ Done (`typescript-tighten`)
- Align targets: the app is ES2020 (which is why `languages.ts` uses
  `hasOwnProperty.call` instead of `Object.hasOwn`), the tests ES2022, the server ES2020 on
  Node 22. Move the app to ES2022 (Vite builds to its own browser target anyway; this changes only
  the type library) and the server to ES2023.
- `verbatimModuleSyntax` + `noImplicitOverride`: cheap, lint covers part today.
- `noUncheckedIndexedAccess`: measure the error count first (`tsc --noEmit` with the flag);
  adopt it per project (server first) only if the number is small. Much of the index-heavy chart
  code now reads through `drillableLabelAt` and the figure modules.

### P2.3 Pin the Node version in one place ✅ Done (`ci-supply-chain`: `.nvmrc` 24.20.0)
`engines` says `>=22.22.0`, CI uses `node-version: 22` (two jobs), and local is whatever is
installed. Add `.nvmrc` with the exact version, use `node-version-file: .nvmrc` in both CI jobs,
and set `engine-strict=true` in `.npmrc` so a too-old local Node fails at install, not at runtime.

### P2.4 One command for the fast checks ✅ Done (`dev-commands`: `npm run verify`)
There's no `npm test`/`verify`, and the user's rule is "test only what changed" (full suites only
on request). So the useful command is the *static* half CI runs, all cheap and whole-repo by
nature: `npm run verify` = lint → type-check → type-check:server → check:spec-tests (once its
list exists). The heavy suites stay narrowed or in CI. README's Contributing section points at it.

### P2.5 A dev runner that doesn't orphan processes ✅ Done (`dev-commands`)
CLAUDE.md's Windows section still documents orphaned Vite / `tsx watch` children holding ports
3000/5000 and folder handles (the Playwright half is gone: e2e uses its own servers). Try
`concurrently --kill-others --kill-signal SIGKILL` first and check on Windows; only if that
leaves orphans, a small `scripts/dev.mjs` that starts both, kills each child's tree on exit
(`taskkill /T /F` on Windows) and refuses to start when 3000/5000 are held, naming the PID.

---

## P3 — nice to have

### P3.1 Richer document titles ✅ Done (`page-outline-and-titles`)
`document.title` is "<Page> · MovieDash". Now that the open movie and the Stats tab are in the
address, the tab title could say so: "Heat (1995) · Movies · MovieDash" while the drawer is open,
"Ratings · Stats · MovieDash", so history and bookmarks are tellable apart. `setDocumentTitle`
takes optional parts; `PageTitle` keeps the page part.

### P3.2 Parallel CI jobs
`build-and-test` runs lint → type-check → build → bundle → server → unit → e2e in series. Split
into `static`, `tests` (server + unit), `build` (uploads `dist`) and `e2e` (needs build; with
M P1.2 it reuses `dist`) so lint failures report in a minute. Each job repeats `npm ci`, so it
costs runner minutes; worth it only if push-to-red time starts to hurt.

### P3.3 Let the server's `include` follow imports ✅ Done (`typescript-tighten`)
`server/tsconfig.json` hand-lists 15 files, and CLAUDE.md warns that a new server file not listed
isn't emitted. TypeScript emits every file an included file imports (within `rootDir`), so a
file `server.ts` reaches is built either way; the list only matters for a file nothing imports.
Replace it with globs (`"./*.ts", "./routes/**/*.ts"`, excluding `__tests__` and `dist`; the
shared `src` files come in through imports), confirm with `tsc -p server --listFilesOnly`, and
drop the CLAUDE.md warning.

## Open questions (Batch O)
- P1.1: real h1 per page (shift everything down), or a visually hidden h1? **Settled 2026-12-12:** a real h1, levels shifted, same look.
- P2.1: in dark theme, should a hovered tab turn accent (the token) or brighter white (the CSS)? **Settled 2026-12-12:** accent, as in the light theme.
- P2.5: `concurrently`'s kill options first, or straight to a custom runner? **Settled 2026-12-12:** a small runner — naming a busy port's owner needs a script anyway.
- P1.3/P2.3 (asked while proposing): pin actions at v7 (latest) and Node 24.20.0 (local, current LTS). **Settled 2026-12-12.**

---

# Modules outside §6 (checked 2026-12-04, status updated 2026-12-04)

All 101 §6 modules (Batches A–O) have an IDEAS section above, so every code module is covered.
`git ls-files` shows these tracked files that no batch owns. None is in the §6 tracker, so none
has had a `/code-review` or `/security-review` pass. They are mostly data and docs, but a few feed
the app, CI or new users directly.

**Status:** ☑ explored (it has its own IDEAS section below) · ☐ not explored yet · — nothing to
explore.

| Status | File | Why it may be worth a pass | IDEAS section |
|---|---|---|---|
| ☑ | `public/movies.template.csv` (6 lines) | The e2e suite and CI run on it, and new users start from it. Its 5 rows decide which branches e2e reaches. | `# IDEAS — public/movies.template.csv` |
| ☑ | `.env.example` | It documents `HOST`, `PORT`, `TRUST_PROXY`, `CLIENT_ORIGIN` and `TMDB_API_KEY`. Nothing checks it against `bootstrap.ts`. | `# IDEAS — .env.example` |
| ☑ | `.gitignore` (49 lines) | It keeps the user's data and secrets out of git. | `# IDEAS — .gitignore` |
| ☑ | `requirements.txt` / `requirements-dev.txt` | Unpinned runtime deps, `urllib3` undeclared, no ruff config (pins/lock/audit already in Batch B P2.6). | `# IDEAS — requirements.txt / requirements-dev.txt` (moot, in ✅ Done) |
| ☑ | `README.md` (508 lines) | The user-facing setup guide and CSV mapping table, the third writer of the data format. | `# IDEAS — README.md` |
| ☑ | `features.txt` (100 lines) | The feature list. It was never compared line by line with what the app does. | `# IDEAS — features.txt` |
| ☑ | `openspec/specs/*` (12 specs) + `openspec/config.yaml` | Never compared with the code as a whole set, only per change. | `# IDEAS — openspec/specs/*` |
| ☑ | `CLAUDE.md` | The agent guide (~72 KB, loaded every session). Drift there misleads every future session. | `# IDEAS — CLAUDE.md` |
| ☑ | `public/favicon.svg` | The app icon. Small, but the icon set around it has gaps (no touch icon, no `.ico`, no `theme-color`). | `# IDEAS — public/favicon.svg` |
| — | `LICENSE` | MIT. Nothing to explore. | — |

**Progress:** 9 of 9 files in this first list are done. The second sweep below finds 7 more.

## Second sweep: files the first list skipped (checked 2026-12-04)

The first list filtered out `*.md`, `*.json`, `*.png` and `openspec/`. A fresh
`git ls-files` + `git status` pass finds these, none of them in §6 and none with its own IDEAS
section yet. Ideas that only *mention* them in passing (README P3.2 screenshots, Batch O P1.3
lockfile, specs P3.3 archive) don't count as explored.

| Status | File(s) | Size | Why it may be worth a pass | Priority |
|---|---|---|---|---|
| ☑ | `openspec/changes/*` (10 open, **untracked**) | 10 changes, 133 tasks, 0 done | Explored: trash vs bulk-delete conflict, write-pipeline order, health/shutdown registries, landing order, new attack surface. See `# IDEAS — openspec/changes/*`. | High |
| ☑ | `BUG_BACKLOG.md` | 678 lines | Explored: 0 open of 215 (it's an archive now), 13 suspected bugs parked in IDEAS, stale header/§0, decisions vs bugs, SR yield. See `# IDEAS — BUG_BACKLOG.md`. | High |
| ☑ | `CHANGELOG.md` | 711 lines | Explored: 0 git tags for 30 versions, 17 versions with no commit, no `[Unreleased]`, buried breaking/data-format notes, non-standard headings. See `# IDEAS — CHANGELOG.md`. | Medium |
| ☑ | `package-lock.json` | 6,025 lines | Explored: **CI audit gate red today** (cross-spawn critical, react-router high), runtime vs build deps mixed, 10 duplicate versions, no license check. See `# IDEAS — package-lock.json`. | Medium |
| ☑ | `docs/audit-findings-2026-10-08.md`, `docs/review-findings-2026-10-15.md` | 136 + 42 lines | Explored: 14 of 49 audit findings in no change and no status (spot checks: fixed), a dangling `unify-chart-colors` name, four ID schemes with no cross-reference. See `# IDEAS — docs/audit-findings…`. | Low |
| ☑ | `docs/screenshots/*.png` (4) | 775 KB total | Explored: two images caught **mid-animation** (wrong Stats numbers, half-drawn doughnut), blank thumbnails, count axes with fractional ticks (suspected bug), no committed capture script. See `# IDEAS — docs/screenshots/*.png`. | Low |
| ☑ | `IDEAS.md` (**untracked**) | ~4,700 lines | Explored: 409 ideas with 116 "P1s" and no global order, no per-idea status, meta in the middle, ~275 KB too big for an agent to load, untracked. See `# IDEAS — IDEAS.md`. | Low |
| — | `openspec/changes/archive/*` (30) | — | Completed history. Read-only by design. | — |

**Suggested order:** open changes (they're about to be implemented, so mistakes cost the most)
→ `BUG_BACKLOG.md` → `CHANGELOG.md` → `package-lock.json` → the rest.

**Progress (second sweep):** all 7 explored (2026-12-04). Every tracked and untracked file now has
an IDEAS section, or is marked as nothing to explore (`LICENSE`, the change archive).

## Redundant ideas merged (2026-12-04, second pass same day)

The later module sections repeated ideas already logged in Batches A–O. Each idea now lives in
**one** entry (the earliest, unless noted). That entry gained the duplicate's new details,
marked *(From …)*. The duplicate became a one-line **→ Merged into** pointer that keeps only what
is specific to its own module. Numbering is unchanged, so old references still resolve.

| Idea | Lives in | Pointers left in |
|---|---|---|
| TMDB status in `/api/health`, key check at boot, masked config log | Batch A P2.3 | `.env.example` P2.2 |
| TMDB v4 bearer token | Batch A P2.6 | `.env.example` P2.3 (B P2.5 already pointed there) |
| Stdlib-only Python tools (no `python-dotenv` / `requests`) | Batch B P3.4 (removed on review 2026-12-08) | `requirements` P3.2 |
| Catalogue path override (`MOVIES_CSV`) | Batch B P3.5 (✅ shipped 0.14.0) | `.env.example` P3.1 bullet, `.gitignore` P1.2 option |
| About / diagnostics / "What's new" panel | Batch D P3.6 *(trimmed 2026-12-09 to the TMDB attribution; panel and "What's new" dropped)* | `features.txt` P3.1 |
| One catalogue column schema (+ shipped data dictionary) | Batch K P2.2 *(removed on review 2026-12-11: parity tests cover the column lists)* | template P2.4 |
| Spec scenario → test traceability (+ feature ids, ratchet) | Batch L P2.1 *(trimmed 2026-12-11: new scenarios only, no feature matrix)* | specs P2.1, `features.txt` P2.2 |
| Rich e2e fixture instead of the template in CI | Batch M P1.3 *(removed on review 2026-12-11: hermetic runs + `mockMovies()` cover it)* | template P2.1 |
| Dependabot / SHA-pinned actions | Batch O P1.3 | `requirements` P2.1 |
| One local "do what CI does" command (`verify`; `py:*` moot) | Batch O P2.4 *(narrowed 2026-12-11 to the static checks)* | README P1.5, `requirements` P2.2 |
| `.env*` ignore + secret scan | `.gitignore` P1.3 / P2.3 | `.env.example` P2.6 |
| Docs/config drift check (scripts, badges, env vars, counts) | README P1.2 | `.env.example` P1.3 |
| Stale `.env.example` description in the README | README P1.1 | `.env.example` P1.2 |
| Stop hand-writing test counts and sizes | README P1.3 | `features.txt` P1.3 |
| Commit IDEAS.md + the open change folders | `.gitignore` P2.4 | open changes P1.4, IDEAS.md P1.3 |
| Identifier/path staleness check for CLAUDE.md | README P1.2 | CLAUDE.md P2.1 |
| §0 "Automated checks" generated, kept as a series | BUG_BACKLOG P1.2 | docs reports P2.4 |
| Cross-reference audit/review/backlog IDs (`aka`) | BUG_BACKLOG P2.1 | docs reports P2.1 |
| Screenshots as visual-regression baselines | screenshots P3.1 *(was Batch C P3.4, moved 2026-12-09)* | — |
| Light + dark README screenshots | README P3.2 | screenshots P2.2 |
| Dependency tree size in PR summary | package-lock P2.4 | package-lock P3.3 |
| Committed screenshot capture script | screenshots P1.3 *(most specific)* | CLAUDE.md P2.3 bullet, README P3.2 note |
| Reduced motion (now also needed for screenshot capture) | Batch D P2.4 | screenshots P1.1 bullet (capture details stay there) |

Related but **not** duplicates (cross-referenced, both kept): template P1.3 ↔ Batch A P1.3
(keywords: template vs writers); template P2.3 ↔ L P1.1 / L P3.2 (one data generator); README
P3.2 ↔ screenshots P3.1 (screenshots vs visual regression); specs P3.2 ↔ C P2.1 / L P3.2 (how the
non-functional numbers get checked); features P2.1 ↔ specs P3.4 ↔ README P2.1 (one docs source).

Second pass (2026-12-04, sections CLAUDE.md → IDEAS.md), related but **not** duplicates: docs
reports P3.1 (one-off full re-audit) ↔ BUG_BACKLOG P3.2 (sweep cadence); BUG_BACKLOG P1.4
(decision notes) ↔ IDEAS.md P2.4 (decision queue); BUG_BACKLOG P2.1 (bug records) ↔ IDEAS.md P2.2
(idea IDs); BUG_BACKLOG P2.3 (Batch P rows) ↔ IDEAS.md P3.4 (Ideas column); CLAUDE.md P1.4 ↔
CHANGELOG P2.1 ↔ BUG_BACKLOG P1.2 (each moves history/process to another file: agree one home
per kind first); CLAUDE.md P3.2 ↔ README P1.3 / P2.1 (generated marked blocks: one generator);
CLAUDE.md P1.2 ↔ IDEAS.md P2.1 (same split pattern, different files); CHANGELOG P2.4 ↔
package-lock P3.2 ↔ screenshots P3.2 (release assets: zip, SBOM, images); screenshots P2.4 ↔
template P3.1 (screenshot data vs starter: two datasets on purpose; e2e uses mocked rows); package-lock P1.2 ↔ Batch B P2.6 / Batch O P1.3 (scheduled audit builds on both).

Rule for new sections: search IDEAS.md for the idea first. If it exists, add a *(From …)*
bullet to that entry and leave a pointer, instead of writing it again.

## Open questions (unexplored)
- ~~Add these files to §6 as tracked rows (a "Batch P · data + docs"), or keep §6 code-only?~~ Proposed: yes, see BUG_BACKLOG P2.3 (and IDEAS.md P3.4 for an Ideas column).
- ~~Should the template CSV gain edge-case rows so e2e covers unknowns?~~ Answered: no. Edge cases go in mocked rows (`mockMovies()`; Batch M P1.3's rich fixture was removed on review 2026-12-11), and the template stays a clean starter (template P2.1).

---

# IDEAS — `public/movies.template.csv`

Scope: the committed sample catalogue. 1 header + 5 rows, 18 columns, LF line endings, no BOM,
trailing newline. It's not in the §6 tracker (no CR/SR). Explored 2026-12-04; nothing implemented.
**(verify)** = from reading the code.

```
                        public/movies.template.csv
   ┌──────────────┬──────────────┬─────────┴────────┬──────────────────┬──────────────┐
   ▼              ▼              ▼                  ▼                  ▼              ▼
 README        CI: cp →       server tests:      docs/screenshots   Vite copies    new users'
 "cp it to     src/movies.csv FIXTURES.basic =   (B47, mocked       public/ →      first look
 src/…"        → whole e2e    the DEFAULT        /api/movies)       dist/ → served at the app
               suite          fixture of                            in production
                              startServer()                         at /movies.template.csv
```

The five rows are the app's starter data, CI's whole e2e dataset and the default fixture for the
server tests, all at once. Those three jobs pull in different directions: a starter wants to look
nice, a fixture wants edge cases, and a default fixture should never change.

What the 5 rows look like **(verify)**:
- Every field is filled in. There's no unknown runtime, revenue or date, no unrated film, no blank
  director, no single-name cell. Every vote count is ≥ 980.
- Years run 2019–2023. There are 5 languages (en, fr, ja, es, ko) and 8 genres (one past the
  7-name cap, so "Other" holds 1). Directors and actors never repeat. Each country appears once.
- `Movie ID`s are 1–5. Those are real TMDB ids (e.g. 2 = *Ariel*, 5 = *Four Rooms*).
- The `Poster URL`s are made up (`/t/p/w500/example-poster-N.jpg`) but point at the real
  `image.tmdb.org` host.
- `Keywords/Tags` holds space-separated words in quotes (`"action hero sequel blockbuster"`), not
  `, `-joined names.
- The header puts `Keywords/Tags` *between* `Poster URL` and `Release Date`, but
  `CATALOGUE_COLUMNS` (`src/types/movie.ts:22`) has no `Keywords/Tags` at all. A brand-new file
  the server creates gets a 17-column header, so the template doesn't match what the app writes.

---

## P1 — worth doing next (correctness, test integrity)

### P1.1 Stop the server tests from depending on the template's contents
`FIXTURES.basic` reads this file (`server/__tests__/helpers.ts:27`), and `startServer()` uses
`'basic'` by default (`helpers.ts:55`). Most of the 118 server tests assume "5 rows, ids 1–5,
'Example Action Film'" (e.g. `routes.test.ts:97`). So any edit to the starter, such as adding
edge-case rows (P2.1) or new samples (P3.1), breaks unrelated server tests. It also breaks the
CLAUDE.md rule that fixtures are built in code.
- Build `basic` in code like the other fixtures (`csvRow(...)`). Keep one
  `template.test.ts` that only checks the file *conforms* (P1.2).
- The template is then free to change, and the server tests stay stable.

### P1.2 A conformance test for the template
Nothing checks that the template follows `catalog-data-format`. A unit or server test could
check that:
- it parses with the server's own `loadCatalogue()`, with no `DuplicateHeaderError`, blank
  header cells or stray cells;
- the header equals `CATALOGUE_COLUMNS` (+ the documented extra columns, in a fixed order);
- every list cell matches `^[^,]+(, [^,]+)*$|^$` (`, `-joined, no blank parts);
- `Production Country` holds full names, not ISO codes; `Language` is lower-case ISO 639-1 and in
  `LANGUAGE_MAP`; `Release Date` is `YYYY-MM-DD` and agrees with `Release Year`;
- there's no `N/A`, no formula prefix, no CRLF, no BOM (or exactly the format the spec names);
- `Movie ID`s are unique.
That makes the template the spec's living example, and a cheap one.

### P1.3 Line up `Keywords/Tags` with the writers
- Format: `movie-search.py` writes `join_names(keywords)` (`, `-joined names). The template's
  space-separated words teach README readers the wrong shape, and a keyword chart or search would
  split them wrongly.
- Column position: decide whether `Keywords/Tags` is part of the catalogue (add it to
  `CATALOGUE_COLUMNS` and the spec, which pairs with the untracked
  `openspec/changes/import-keywords-parity`) or an optional extra (move it to the end of the
  template, after `Release Date`, where an extra column goes).
- Either way, the template header should equal what `appendMovieToCsv` writes for a new file.
- Related: Batch A P1.3 (import fills `Keywords/Tags`) and the `import-keywords-parity` change
  fix the writers; this entry only fixes the template.

### P1.4 Don't use real TMDB ids for fake movies
Ids 1–5 belong to real TMDB films. A user who keeps the sample rows and searches "Four Rooms" in
Add Movie sees it marked **Added** (the `Movie ID` set says so), and import answers `409`. A
"View on TMDB" link (Batch H) would open the wrong film.
- Use ids TMDB can't have: negative (`-1`…`-5`, if the `Movie ID` validation allows it) or a
  reserved high range (`9000000001`…). Check the server's id validation and `slugify` first.
- Or ship *real* rows with their real ids (P3.1), so the ids are true.

### P1.5 Fake poster URLs make real network calls
Each sample row asks `image.tmdb.org` for a file that doesn't exist. Dev, CI e2e and the
screenshot script all make 5 outside requests that 404, and only then show `POSTER_FALLBACK`. The
e2e suite depends on network that it doesn't control (its guard covers `/api` only).
- Use an empty `Poster URL` for some rows (that tests the documented blank case) and real TMDB
  poster paths for the rest (P3.1).
- Or have the e2e context `route('https://image.tmdb.org/**')` to a local image, so CI never goes
  outside the network. That's a `tests/helpers.ts` change, the same kind as the `/api` guard.

---

## P2 — valuable (coverage, onboarding)

### P2.1 Split "starter" from "fixture"
**→ Was merged into Batch M P1.3** (a committed rich fixture for e2e), which was removed on
review 2026-12-11: CI no longer seeds `src/movies.csv` (`hermetic-e2e-runs`) and edge cases live
in per-test `mockMovies()` rows. What's left here: the template becomes the clean **starter** (realistic,
~10–20 rows), and none of its rows exist for test coverage. Edge cases worth covering in mocked
rows: unrated, under 50 votes with ≥ 10 qualifying (so `ratingPool`'s real cutoff
runs), runtime/revenue/budget 0, dated vs year-only vs undated, a blank director, a repeated
director/actor, accents, a gap year, a formula-like title, `EN`/` en`, a legacy `N/A`.

### P2.2 Hand the template out from inside the app
Vite copies it to `dist/`, and the TopBar already has an icon-only **Download CSV template**
link (`TopBar.tsx:77`, `href="/movies.template.csv"`). So it's a deliberate public asset, but it
only appears as a small icon in the top bar. Ideas:
- The empty state (0 movies: Dashboard / Stats `EmptyState`) offers **"Download template"** and
  **"Load sample data"** as real buttons. The second needs a server route that copies the template into
  `src/movies.csv` only when the file is missing or empty, inside `enqueue()`.
- An empty catalogue today means "go read the README", which is the worst first-run experience.

### P2.3 A seed script instead of a hand-edited file
`npm run seed [-- --rows 2000 --seed 42 --edge]` writes a deterministic synthetic catalogue to
`src/movies.csv` (refusing to overwrite unless `--force`). Uses:
- **Scale testing.** The real CSV has 1,989 rows; the template has 5. Grid/table paging, chart
  density, filter-span math and `check:bundle` never get tested at realistic size in CI. A seeded
  2k/10k/50k catalogue would show render cost, the matrix chart's density and Explore's limits.
- **Fuzzing.** The same generator with a "hostile" mode (quotes, embedded newlines, CR, formula
  prefixes, 1 MB cells, emoji, RTL names) feeds the server's load/rewrite round-trip test (Batch L
  P1.1's generated CSV round-trip idea, which this ties into).
- The template then becomes the output of `seed --rows 10 --seed 1 --starter`, checked in, and a
  test proves the two are equal (no drift).
- Related: Batch L P3.2 (benchmarks; removed 2026-12-11) and L P1.1 (generated
  round-trip tests). Build one generator and use it for all three.

### P2.4 Header documentation travels with the file
**→ Merged into Batch K P2.2, which was removed on review 2026-12-11** (parity tests in `tmdbRow.test.ts` cover the column lists) (one column schema; that entry now includes shipping the generated
reference next to the template, and generating the README table from it).

### P2.5 Consistent, honest sample naming
The names mix "Example Action Film" with genre-plus-country labels ("French Drama", "Korean
Romance"). People are invented, with real-looking names ("Jane Smith", "Kim Ji-young"); a
real-name collision is possible. Pick one pattern (e.g. `Sample: The Lighthouse Keeper`) and
plainly fictional people (`Director A`, `Actor B1`), or go fully real (P3.1).

---

## P3 — nice to have / speculative

### P3.1 A real, licence-clean starter set
Ship 15–25 *real* TMDB films (real ids, poster paths, credits), produced by
`movie-search.py --export` or `seed --from-tmdb <ids>`, so the starter dashboard looks like the
real thing and screenshots are honest. TMDB's terms allow showing their data with attribution; the
README already sends users there. That needs an attribution line (TMDB logo/notice) in the app's
footer or About, which the app may owe already, since it shows TMDB posters. Pick a diverse set:
languages, decades, an unrated one, an undated one.

### P3.2 Theme packs
Several starters: `classics.csv` (pre-1970, tests old-date logic and the 1970 timestamp edge),
`world-cinema.csv` (12+ languages, radar overflow, the "Other" language bucket), `blockbusters.csv`
(revenue and budget extremes, log-scale cases). "Load sample data" (P2.2) offers a picker.

### P3.3 Template version marker
When `CATALOGUE_COLUMNS` grows (a new column), old copies of the template and old user files
lag. A `templateVersion` in the schema (P2.4), plus a server log on load ("catalogue has 17/18
columns; missing: X"), tells users their file is behind. Pairs with Python's header migration.

### P3.4 Golden snapshot of what the template renders
With a fixed dataset, the Dashboard stats are deterministic: 5 movies, average rating 8.06, total
box office $1.34B. A small e2e test pins those exact numbers from the starter rows. It catches
"chart silently changed its aggregation" regressions that dataset-agnostic tests can't (they
derive their expectations from the same data). It only becomes safe after P1.1 and P2.1 separate
the files.

### P3.5 Size and placement
It lives in `public/` so that it ships in `dist/` for the TopBar download link. Moving it out
would break that link. The only open point is P2.1: if the starter and the fixture split, only
the starter belongs in `public/`.

## Open questions (template)
- Is the template's main job onboarding (pretty, real) or testing (edge cases)? P2.1 says split
  them. If they stay one file, which job wins?
- Is `Keywords/Tags` a catalogue column (spec + `CATALOGUE_COLUMNS`) or a tolerated extra? This
  decides P1.3 and touches `import-keywords-parity`.
- Real TMDB rows (P3.1) need TMDB attribution in the UI. Is the app compliant today?
- Negative or high `Movie ID`s (P1.4): does every id check (server param validation, `slugify`,
  the Python duplicate check) accept them?

---

# IDEAS — `.env.example`

Scope: the committed config template (28 lines: `TMDB_API_KEY` plus commented-out `HOST`, `PORT`,
`TRUST_PROXY`, `CLIENT_ORIGIN`, and a note on `NODE_ENV`). It's not in the §6 tracker. Explored
2026-12-04; nothing implemented. **(verify)** = from reading the code. *Since 0.14.0 the Python
column of the diagram and every python-dotenv / Python-anchoring idea below (P2.4 and parts of
P2.1, P3.x) are moot: Node is the only reader of `.env`. `MOVIES_CSV` now exists.*

```
                         .env  (copied from .env.example)
             ┌───────────────────────┴────────────────────────┐
             ▼                                                ▼
  Node: process.loadEnvFile(cwd/.env)          Python: python-dotenv load_dotenv()
  server/server.ts → bootstrap.ts              movie-search.py · backfill_posters.py
  reads TMDB_API_KEY HOST PORT                 reads TMDB_API_KEY only
        TRUST_PROXY CLIENT_ORIGIN NODE_ENV
             │                                                │
   two different .env parsers, two different lookup rules (cwd vs dotenv's search)
```

What's there **(verify)**:
- The documented variables match what `server.ts` reads today (`PORT`, `HOST`, `TMDB_API_KEY`,
  `CLIENT_ORIGIN`, `TRUST_PROXY`, `NODE_ENV`). Nothing checks that they stay that way.
- `TMDB_API_KEY=your_tmdb_api_key_here` is the only line that's set. The value is non-empty.
- The README (`README.md:182`) still says the file "contains a single placeholder line" and shows
  only that line. That's stale: the file has documented 4 more variables since 0.10.0.

---

## P1 — worth doing next (wrong behaviour, drift)

### P1.1 The placeholder key counts as configured
`app.ts:546/611` returns `503 "TMDB_API_KEY not configured"` only when the key is falsy. If a user
runs `cp .env.example .env` and forgets to edit it, the key is `your_tmdb_api_key_here`. The
server then calls TMDB, gets a `401`, and Add Movie shows a generic TMDB failure instead of
"not configured". The Python scripts do the same thing (`api_key` is truthy).
- Easiest: ship the line blank (`TMDB_API_KEY=`), with the instructions in a comment above it.
  Then a forgotten edit means "not configured" everywhere, with no code change.
- Belt and braces: the server and `catalogue_io` treat a known placeholder value as missing, and
  log once at boot: "TMDB_API_KEY looks like the .env.example placeholder".

### P1.2 Fix the stale README section
**→ Merged into README P1.1** (the stale-facts table has this row). The fix: say "copy it and
set `TMDB_API_KEY`; the other variables are optional and documented in the file".

### P1.3 A drift test between code and template
**→ Merged into README P1.2** (one docs/config drift check). The code ↔ `.env.example` direction,
Python included, is listed there.

### P1.4 A v4 token pasted as the key
TMDB's settings page shows two credentials: the v3 **API Key** (32 hex characters) and the v4
**API Read Access Token** (a long `eyJ…` JWT). Pasting the token is a common mistake and gives a
plain `401`. Both readers can spot the shape cheaply (it starts with `eyJ`, has 2 dots, ≥ 100
characters) and say: "This looks like the v4 Read Access Token; use the v3 API Key, or see P2.3."
The comment in `.env.example` should name which credential to copy, and from where (TMDB
Settings → API).

---

## P2 — valuable (one source of truth, diagnosability, secret hygiene)

### P2.1 One config schema that produces the template
Today the knowledge is split three ways: the parsers in `bootstrap.ts`, the comments in
`.env.example` and the prose in CLAUDE.md/README. Instead:
- `server/config.ts` defines each variable once: its name, parser (`parsePort`,
  `parseTrustProxy`…), default, whether it's secret, a one-line doc, and an example.
- `server.ts` reads `loadConfig(process.env)` → a typed, frozen `Config` object (one place, no
  scattered `process.env.X`).
- `npm run gen:env-example` writes `.env.example` from the schema, and the drift test (P1.3)
  becomes "the generated file equals the committed one".
- Python reads a small JSON export of the same schema, or just the `TMDB_*` subset.

### P2.2 Show the effective config at boot (secrets masked)
**→ Merged into Batch A P2.3** (TMDB status in `/api/health`, key check at boot, plus the masked
config line). A "run it first" command (`npm run doctor`) would check the key, the
port and the CSV; Batch B P2.3's catalogue doctor was removed on review 2026-12-08.

### P2.3 Accept the v4 Read Access Token (Bearer)
**→ Merged into Batch A P2.6** (v4 bearer token). What this section adds: `.env.example`
documents both variables, and P1.4's shape check points users at the right one.

### P2.4 Make both parsers read the file the same way
Node's built-in `.env` parser and `python-dotenv` differ on edge cases **(verify each)**: inline
`# comments` after unquoted values, `export KEY=`, quotes, multi-line values, a UTF-8 BOM (a
Notepad-saved `.env`), CRLF, and whether an existing shell variable wins. Write down the safe
subset at the top of `.env.example` ("plain `KEY=value`, no quotes, no inline comments"). Add a
fixture test that feeds tricky `.env` files to both loaders and checks they get the same values.

### P2.5 Find the same `.env` from anywhere
The server loads `process.cwd()/.env`. `load_dotenv()` with no arguments uses python-dotenv's own
search, which starts from the calling script's location **(verify)**. Launch `movie-search.py`
from another directory (the same mistake the `CSV_PATH` fix already guards against) and the two
can read different files, or none. Anchor Python to the repo root (`Path(__file__).parent /
".env"`, like `CSV_PATH`), and log which file was loaded.

### P2.6 Broader `.gitignore` for env files
**→ Merged into `.gitignore` P1.3** (`.env*` + `!.env.example`) and `.gitignore` P2.3 (secret
scan).

---

## P3 — nice to have / speculative

### P3.1 Variables worth exposing — ◐ partly done
*Partly done: `MOVIES_CSV` shipped in 0.14.0; `API_RATE_LIMIT` and `API_PORT` (Vite's `/api` proxy target) in 0.15.0. Still open: `TMDB_LANGUAGE`/`TMDB_REGION`, `LOG_LEVEL`/`LOG_FORMAT`, `VITE_PORT`, and the template entries.*
Hard-coded today, all of them plausible deployment knobs:
- The catalogue path: **already Batch B P3.5** (`MOVIES_CSV`); use that name here too.
- ~~`RATE_LIMIT_PER_MINUTE`~~: ✅ shipped in 0.15.0 as `API_RATE_LIMIT` (`parseRateLimit`).
- `TMDB_LANGUAGE` / `TMDB_REGION`: localized titles and release years for non-English users.
- `LOG_LEVEL` / `LOG_FORMAT=json`: pairs with Batch A P3.8 and the `server-request-timing` change.
- `VITE_PORT` / `API_PORT` for dev: pairs with Batch C P1.1 (hermetic e2e ports) and O P2.5.
  `API_PORT` ✅ shipped in 0.15.0 (`vite.config.ts` proxy target); `VITE_PORT` is still open (e2e
  passes `--port 3100` on the command line instead).
Each one goes through the P2.1 schema, so the template and docs come along for free.

### P3.2 Grouped, profile-style template
Sections with headers (`# ── Required ──`, `# ── Network / deployment ──`,
`# ── Development ──`), and a matching `.env.production.example` for `npm start` behind a
proxy (`HOST=0.0.0.0`, `TRUST_PROXY=1`), so the deployment profile is a copy, not a reading
exercise.

### P3.3 First-run setup helper
`npm run setup` copies `.env.example` → `.env` if missing, asks for the TMDB key (hidden input),
checks it (P2.2 doctor), and seeds `src/movies.csv` from the template if missing (pairs with the
template ideas P2.2/P2.3). That turns the three README steps into one command.

### P3.4 Keep the key out of the repo directory entirely
Fall back to the OS keychain (Windows Credential Manager via `keytar`, or Python `keyring`) or to
`~/.config/moviedash/.env` when no repo `.env` exists. Fewer copies of the secret, and it
survives `git clean -xfd`. Speculative: it adds a native dependency.

## Open questions (.env.example)
- Blank placeholder (P1.1, zero code) or placeholder detection in code? Or both?
- Is the v4 Bearer token (P2.3) worth a second credential path, or should v3 stay the only one?
- Should `CATALOGUE_PATH` (P3.1) exist, given CLAUDE.md's careful reasoning about cwd-anchoring
  and the Python scripts' own anchoring?

---

# IDEAS — `.gitignore`

Scope: the repo's ignore file (49 lines). It's not in the §6 tracker. Explored 2026-12-04;
nothing implemented. **(verify)** = checked with `git check-ignore -v` / `git status --ignored`.

```
                       .gitignore (49 lines)
 ┌──────────┬───────────┬─────────────┬────────────┬────────────┬──────────┐
 deps/build  test output  USER DATA     editor/OS    secrets      throwaway   python
 node_modules coverage    src/movies.csv .claude/    .env + 4     *.tmp.*     caches
 dist        pw-report   …csv*.tmp     .idea        .local       (4 kinds)
 server/dist test-results               .vscode/*
                              ▲
              hand-copied into eslint.config.mjs `ignores` (drift)
```

Every current pattern works as intended **(verify)**. The gaps are what's *missing*.

---

## P1 — worth doing next (lost tooling, data and secret safety)

### P1.1 All of `.claude/` is ignored, including the OpenSpec workflow
`.claude/commands/opsx/` and `.claude/skills/openspec-*` (6 skills) aren't in git
(`git ls-files .claude` is empty **(verify)**). The workflow CLAUDE.md is built on (`/opsx:propose`
→ `apply` → `archive`) is missing from a fresh clone or another machine.
- Ignore `.claude/*`, then un-ignore `!.claude/commands/`, `!.claude/skills/` and
  `!.claude/settings.json`.
- Keep `settings.local.json`, `worktrees/` and `scheduled_tasks.lock` ignored.
- ESLint's `'.claude/**'` ignore stays, since skills may hold scripts.

### P1.2 The user's data is guarded by one exact filename
Only `src/movies.csv` and `src/movies.csv*.tmp` are ignored. These are all committable
**(verify: `src/movies.csv.bak` isn't ignored)**:
- `src/movies.csv.bak`, which is the name Batch A P1.1's backup idea proposes;
- `src/movies (1).csv` or `movies-copy.csv`;
- an Excel save-as `movies.xlsx`;
- Excel's `~$movies.csv` lock file.

Options:
- ignore `src/*.csv`, `src/*.xlsx` and `src/~$*` (the template lives in `public/`, so nothing
  legitimate is lost);
- or move the catalogue to a `data/` directory that is ignored whole (pairs with
  `.env.example` P3.1's `CATALOGUE_PATH`).

Rule: any backup or trash feature (Batch A P1.1/P1.2) updates `.gitignore` in the same change.

### P1.3 `.env` variants are committable
`.env.bak`, `.env.old`, `.env.prod` and `.env copy` don't match. Use `.env*` plus `!.env.example`
(same as `.env.example` P2.6; do it once, here).

### P1.4 Add the missing `.gitattributes` (sibling file, root cause of a recurring workaround)
There's no `.gitattributes`, so `core.autocrlf` decides line endings, and the code works around
that in several places:
- server fixtures are built in code ("autocrlf would rewrite them");
- `FIXTURES.basic` strips `\r\n`;
- the Python tests use bytes-level fixtures.

`* text=auto eol=lf`, plus `*.csv text eol=lf` (or `-text` to keep bytes exact), fixes it at the
source. Then the template P1.1 / fixture files can be checked-in `.csv` files again, if wanted.
Mark `*.png`/`*.svg` as `binary`/`text` explicitly.

---

## P2 — valuable (drift, guards, hygiene)

### P2.1 ESLint reads `.gitignore` instead of a copy
`eslint.config.mjs:11–21` repeats `.gitignore` by hand ("ESLint doesn't read .gitignore").
`includeIgnoreFile()` from `@eslint/compat` reads it, so the two can't drift (e.g. adding
`blob-report/` to only one).

### P2.2 A test that the generated file names are really ignored
A unit test runs `git check-ignore` on the names the code produces:
- the server's temp name (`movies.csv.<pid>.<ts>.tmp`);
- `catalogue_io`'s (`movies.csv.<pid>.<ns>.tmp`);
- `src/movies.csv`, `.env`, and any future backup name.

A rename in code that escapes the pattern then fails CI instead of leaving untracked temp files
(or committed data). `allowScripts.test.ts` is the precedent for a config-guard test. Skip it
when not in a git checkout.

### P2.3 A last line of defence for personal data and secrets
Add a pre-commit hook (`simple-git-hooks`/husky, or a plain `.githooks/` + `core.hooksPath`), or
a CI check on the diff, that rejects:
- any staged `*.csv` outside `public/` / test fixtures;
- a 32-hex string or an `eyJ…` JWT near `TMDB`.

`.gitignore` only covers files never added. `git add -f` or a renamed copy slips past it.

### P2.4 Decide the status of `IDEAS.md` and untracked change folders
`IDEAS.md` and 10 `openspec/changes/*` folders sit at `??` permanently. Either commit them (they
are project knowledge, and the changes reference IDEAS P-numbers) or ignore them as local notes.
The current in-between state risks a `git clean` wiping 2,800 lines of ideas.
- *(From open changes P1.4, IDEAS.md P1.3.)* It's no longer just ideas: `split-catalogue-store`'s
  proposal cites IDEAS.md ("Changes 2–10 from `IDEAS.md`"), so an untracked IDEAS.md leaves the
  open changes with dangling references. The file is now ~4,700 lines / 275 KB. Commit the 10
  change folders and IDEAS.md together, on `main` or a `docs/ideas` branch.

### P2.5 Missing common entries
- `blob-report/`: Playwright's sharded-run reporter, if CI ever shards.
- `*.tsbuildinfo` and `.eslintcache`: needed the moment `incremental` or `eslint --cache` speeds up
  `npm run lint`/`type-check`.
- `*.log` generally (only `npm-debug`/`yarn-*` are ignored): needed for the server-logging ideas
  (`server-request-timing`, `.env.example` P3.1 `LOG_*`).
- `.pytest_cache/` and `.mypy_cache/`: needed if the Python tooling grows past stdlib `unittest`
  and ruff.

---

## P3 — nice to have / speculative

### P3.1 Dead `.vscode` lines
`.vscode/*` + `!.vscode/extensions.json`, but no `.vscode/` exists **(verify)**. Either add
`extensions.json` recommending ESLint, Playwright and Ruff (helps new contributors), or drop both
lines.

### P3.2 OS junk belongs in the global gitignore
`.DS_Store`, `Thumbs.db` and `desktop.ini` are per-user. Keeping them is harmless; a README "dev
setup" note could point to `core.excludesFile` instead. Low value.

### P3.3 Grouped by consequence, with reasons
Reorder into **never commit** (personal data, secrets, with a loud header), **generated**
(build/test output, caches) and **local tooling** (editor, agent, throwaways). Each block gets a
one-line *why*, as the temp-file line already has. Makes a later careless edit less likely.

### P3.4 Agent worktrees inside the repo tree
`.claude/worktrees/` (agent `isolation: "worktree"`) lives inside the repo. `tsc` (`include:
["src"]`) and Vite don't scan it today, but a broad glob, ripgrep, or the Windows watcher
"Permission denied" gotcha could. Ignored either way; consider keeping worktrees outside the
repo directory.

## Open questions (.gitignore)
- Should the `.claude/` OpenSpec tooling be versioned (P1.1)? Recommended: yes.
- `src/*.csv` patterns, or a dedicated `data/` directory (P1.2)?
- Commit `IDEAS.md` and the untracked change folders, or ignore them (P2.4)?
- `.gitattributes` with `*.csv eol=lf` or `-text` (P1.4)?

---

# IDEAS — `README.md`

Scope: the user-facing front door (508 lines, 14 sections). It's not in the §6 tracker. Explored
2026-12-04; nothing implemented. **(verify)** = checked against code / `package.json` today.

```
 README.md (508 lines) — who reads which part?
 ┌──────────────────────────┬──────────────────────────┬───────────────────────────────┐
 │ VISITOR (decide)         │ USER (install + run)     │ CONTRIBUTOR (change it)        │
 │ badges · highlights      │ Getting Started          │ Scripts · Project Structure    │
 │ screenshots · Features   │ data / TMDB / Python     │ E2E (13 suite essays) · API    │
 │ (≈85 lines)              │ Run · Deployment · env   │ Security · Performance         │
 │                          │ (≈150 lines)             │ (≈270 lines, mostly test prose) │
 └──────────────────────────┴──────────────────────────┴───────────────────────────────┘
   one file serves all three, and the facts in it are hand-copied from code, CLAUDE.md
   and CHANGELOG.md, so they drift
```

---

## P1 — worth doing next (it states wrong things today)

### P1.1 Stale facts **(verify, each checked against code)**
| Where | README says | Reality |
|---|---|---|
| `:8` badge | TypeScript **5.8** | `typescript ~6.0.3` (the Tech Stack table on the same page says 6) |
| `:9` badge | Ant Design **5.24** | `antd ^6.7.0` |
| `:182–186` | `.env.example` "contains a single placeholder line" | 28 lines, 5 more variables (see `.env.example` P1.2) |
| `:444` | landing JS "about 362 kB gzip" | CHANGELOG 0.12.x / CLAUDE.md say about **332 kB** |
| `:250` | React talks only to `/api/movies`, `/api/movies/:id`, `/api/health` | also `DELETE`, `/api/tmdb/search`, `/api/tmdb/import` |
| `:429` | formula prefixes `=`, `+`, `-`, `@` | also tab and CR (`csvEscape.ts:6`) |
| `:121–128` vs `:170` | "expected columns" omit `Keywords/Tags` | the template has it, and line 170 tells you to fetch `keywords` (template P1.3) |
| `:443` | "Movies and Stats are `React.lazy` routes" | `retryableLazy()` (chunk-load recovery) |
| `:258–335` tree | lists ~45 files | missing `EmptyState`, `PageTitle`, `ErrorBoundary`, `ChunkErrorBoundary`, `ScrollToTop`, `chartHelpers`, `useLatest`, `retryableLazy`, `documentTitle`, `firstPage`, `httpError`, `vote`, `csvEscape`, `chartBuckets`, `poster`, `App`/`main`/`index.css`, `docs/review-findings-*` |
| ~~`:383`~~ | ~~"118 server tests"~~ | **Correct**: a TAP run on 2026-12-04 counted 118 (some tests are generated in loops). The 107 from `grep` was wrong. |

Fix these in one docs pass. P1.2 and P2.1 stop them coming back.

### P1.2 A docs-drift test
Most of the drift above is mechanically checkable. A `tests/unit/readme.test.ts` (or a
`scripts/check-docs.mjs` in CI) could check that:
- every `` `npm run X` `` in the README exists in `package.json` scripts;
- the badge versions match the major versions in `package.json`;
- the "Requires Node.js X" line matches `engines.node` (it does today: 22.22+);
- every path in the Project Structure tree exists, and every `src/**` file appears, or the tree
  is generated (P2.1);
- every env var in the Deployment table is read by `server.ts` (pairs with `.env.example` P1.3);
- the test counts equal the real counts (P1.3).
`allowScripts.test.ts` is the precedent for a guard over a non-code file.
- *(From `.env.example` P1.3.)* The env check covers both directions and both languages: every
  `process.env.X` in `server/**` and `os.environ.get("X")` in the Python scripts is documented
  in `.env.example`, and every documented variable is read.
- *(From CLAUDE.md P2.1.)* A second mode checks CLAUDE.md: extract every backticked token that
  looks like a path, a `camelCase()` call or an `UPPER_CASE` constant and check it exists
  (`git grep -w`), so a rename fails CI instead of misleading the next session.

### P1.3 Stop hand-writing test counts
"153 / 118 / 60 / 42" appears in **10 places** (lines 11, 98, 269, 271, 273, 274, 341, 383, 391,
400), and again in CLAUDE.md. Every test added makes all of them wrong. Options:
- Say it once (Highlights) and use "the e2e suite" / "the server tests" everywhere else.
- Or have CI write the counts into a marked block (`<!-- counts:start -->`) and fail when stale.
- Or use a dynamic badge (a CI artefact → shields.io endpoint).

### P1.4 Windows-friendly setup commands
The primary dev machine is Windows (CLAUDE.md gotchas), but setup uses `cp` (works in PowerShell
via its alias, not in `cmd`) and `pip install` into whatever Python is active (requirements P1.3).
Either show both shells, or replace the steps with `npm run setup` (`.env.example` P3.3): copy
the template and `.env`, create the venv, install browsers.

### P1.5 Contributing doesn't match CI
**→ Merged into Batch O P2.4** (`npm run verify`). The README's Contributing section (`:495`)
lists 4 of CI's 10 checks; point it at `npm run verify` instead.

---

## P2 — valuable (structure, single sources, first-run)

### P2.1 A short README, with details in `docs/`
508 lines serve three audiences. The E2E section alone is ~15 dense lines of suite-by-suite prose
that reads like a changelog. Proposed layout:
- `README.md` (~150 lines): pitch, screenshots, a 5-command quick start, feature summary, links.
- `docs/data-format.md`: columns, the TMDB mapping and Python tools. It's the README's
  writer-of-record role, so generate it from `CATALOGUE_COLUMNS` + the spec (template P2.4).
- `docs/testing.md`: the suite descriptions, how to run, the Windows port gotchas.
- `docs/api.md`: endpoints and status codes (P2.2).
- `docs/security.md`, `docs/deployment.md`.
Generate the Project Structure tree (`tree`-like script with one-line descriptions taken from
each file's top comment), or drop it: it's the fastest-rotting part.

### P2.2 API reference from one source
The API table (`:408–415`) restates status codes that `server/app.ts` and the server tests
already pin. An OpenAPI file (`docs/openapi.yaml`), checked by a server test that every route and
status in it is real (or generated from route metadata), gives:
- a correct table (rendered from it);
- request examples (`curl` for each route);
- a typed client for the frontend later.
Lighter version: a test that every `app.get/post/delete` path appears in the README table.

### P2.3 A Troubleshooting section
Real problems a user hits, already known and solved in CLAUDE.md, but invisible to users:
- port 3000/5000 in use or orphaned node processes on Windows (`taskkill /T /F`,
  `Get-NetTCPConnection`);
- Add Movie fails → placeholder key / v4 token / AV TLS interception (`.env.example` P1.1, P1.4);
- `/api/health` says `error` → repeated column / broken header, and how to fix the CSV;
- e2e tests quietly reusing a stale server → `CI=1`;
- Excel: the BOM, and saving as CSV UTF-8.
Each entry: symptom → cause → fix, a few lines each.

### P2.4 Diagrams GitHub renders
Replace the one-line ASCII flow (`:253`) with a Mermaid diagram (GitHub renders it): browser →
Vite proxy / Express → op queue → `movies.csv` ← Python tools, plus a second sequence diagram for
"import while `movie-search.py` writes". The concurrency guarantees in `:192` are the project's
most unusual feature, and they're buried in one 8-line paragraph.

### P2.5 Roadmap from the real backlog
The Roadmap (`:482–487`) lists 4 generic items (SQLite, auth, Docker, bulk import). Meanwhile
`openspec/changes/` has 10 open proposals (`catalogue-safety-net`, `live-catalogue-updates`,
`server-access-control`, `tmdb-search-and-images`, …) and IDEAS.md has hundreds of ideas. Make
the Roadmap a short "Now / Next / Later" that links to the openspec change names, or generate it
from `openspec list`.

### P2.6 Python prerequisites stated — *moot*
*Moved to ✅ Done at the bottom of the file (moot since 0.14.0).*

---

## P3 — nice to have / speculative

### P3.1 A live demo with no server
"No hosted demo" (`:13`). The frontend already runs against a mocked `/api/movies` in e2e and in
screenshot generation. A `vite build --mode demo` that serves the template / a seeded catalogue
from a static JSON file (Add/Delete disabled, with a banner) could go on GitHub Pages from CI. The
README then gets a "Try it" link: the single biggest conversion boost for a portfolio-style
project.

### P3.2 Screenshots that can't go stale
Generate `docs/screenshots/` in CI (Playwright, mocked data, fixed viewport and clock): light *and*
dark, desktop and mobile. Commit them via a bot PR, or upload them as artefacts and fail when the
pixel diff exceeds a threshold. B47 (stale screenshots) then can't recur. A short GIF of a
drill-down (click chart → filtered table) shows the main feature better than a still.
- Related: screenshots P3.1 (visual regression snapshots, was Batch C P3.4) can reuse the same
  deterministic, mocked-data views.
- *(From screenshots P2.2.)* Serve the matching theme with `<picture>` + `prefers-color-scheme`
  sources (GitHub supports it). The light theme and its contrast work (B203, B209, B210) is never
  shown today.
- The capture script itself is screenshots P1.3 (waits, checks, mocked data); this entry is
  about running it in CI.

### P3.3 Badges that report, not assert
Replace the static version badges (which drifted, P1.1) with dynamic ones: `package.json`
dependency versions via shields.io's `github/package-json/dependency-version`, plus test count /
coverage endpoints from CI and a bundle-size badge from `check:bundle`.

### P3.4 Link and Markdown lint in CI
`lychee` (or `markdown-link-check`) for broken links and anchors. The README links
`CLAUDE.md#known-gotchas` and `#where-to-get-the-data--tmdb-api`, which break silently when a
heading changes. Add `markdownlint` for consistent headings and tables. Cheap, catches the
"renamed heading" class of drift.

### P3.5 Audience notes
- The README links CLAUDE.md as "aimed at AI coding agents". The Features section, though, sends
  human readers to `CLAUDE.md#known-gotchas` for the "no `@media` queries" rationale. Move user-
  or contributor-relevant rationale into `docs/`, so humans aren't sent into agent notes.
- "Highlights" (`:11`) is a 1-line, 9-item run-on; split it into 4–5 bullets with icons.
- The Accessibility section is a real differentiator; lead with it in the pitch.

## Open questions (README)
- Split into `docs/` (P2.1) or keep one long README with a table of contents?
- Is a static demo (P3.1) wanted, given "local-first" is part of the pitch?
- Who owns the counts: drop them (P1.3), or generate them in CI?

---

# IDEAS — `features.txt`

Scope: the plain-text feature list (100 lines, 7 sections, 22 commits). It's not in the §6
tracker. Explored 2026-12-04; nothing implemented. **(verify)** = checked against code / other
docs today.

```
 one feature change today ──▶ hand-edit 4 places
   README "Features" (+ counts)    features.txt     CLAUDE.md     CHANGELOG.md
   (user prose)                    (user + engineer)  (agent notes)  (history)
 CHANGELOG entries keep saying "README, CLAUDE.md and features.txt updated" (0.11.x, 0.12.x)
 → a recurring docs tax, and the copies already disagree (bundle: README 362 vs features 332 kB)
```

What's there **(verify)**:
- 13 lines are over 400 characters, and the longest is **953** (line 69, `movie-search.py`). It
  reads as one sentence chained with semicolons, and it's unreadable in a plain-text viewer that
  doesn't wrap.
- It mixes three kinds of statement: user features ("Light / dark toggle"), engineering
  properties ("ETag includes a per-process id", "CSV path resolved via process.cwd() (not
  __dirname)", "not the native fetch (undici)…") and quality metrics (test counts, bundle kB).
- Only the README links to it (`README.md:508`). Nothing else uses it.

---

## P1 — worth doing next (missing, drifting, unclear purpose)

### P1.1 Real features that aren't listed
User-visible behaviour with no line **(verify: no match for these in the file)**:
- **TopBar "Download CSV template" button** (`TopBar.tsx:77`). Line 66 says only "CSV template …
  included".
- **Catalogue count badge** in the TopBar, hidden on a failed first load (only mentioned
  indirectly on line 34).
- **Background-refresh spinner and the Retry button** on a failed refresh (`refreshError`).
  Line 22 covers only the success path.
- **404 page** ("Page not found", with a link back).
- **Dates as DD-MM-YYYY** also on the Dashboard and in TopNExplorer. Line 36 says "table + detail
  drawer" only.
A one-off sweep (route by route, component by component) against the file fixes these. P2.2
keeps it fixed.

### P1.2 Decide what the file is *for*
Three readers are possible, and each wants a different document:
| Reader | Wants | Today |
|---|---|---|
| A visitor / portfolio reviewer | what it does, in 30 lines | buried in engineering detail |
| A user | what they can do and what to expect | mixed with `process.cwd()` and undici |
| An engineer / auditor | guarantees (safety, security, quality) | fine, but it repeats README sections 1:1 |
Pick one. The out-of-the-box answer: the file stays the **user-facing capability list**, and the
engineering guarantees move to `docs/` (README P2.1) or come from the specs (P2.1). Without a
decision, every release keeps paying the 4-place tax.

### P1.3 Remove the numbers that drift
**→ Merged into README P1.3** (stop hand-writing counts). Here that means: drop the test counts
(lines 90, 92–94), "~332 kB" (96) and versions (97, 99), which already disagree with the
README (362 kB).

### P1.4 One feature per line, ≤ ~160 characters
Split the run-on lines into a parent line plus indented sub-bullets (`  - …`), one fact each. That
makes the file diffable (a change touches one short line, not a 950-character one), greppable,
and readable in `less`/Notepad. Today a one-word fix shows up in review as a full-paragraph diff.

---

## P2 — valuable (single source, traceability)

### P2.1 Generate it from the specs
`openspec/specs/*` (12 capabilities) already holds the authoritative requirement list, each with
scenarios. A `scripts/gen-features.mjs` could walk `### Requirement:` headings per capability and
emit `FEATURES.md`, grouped by capability with each requirement's first sentence. Then:
- the feature list can't promise more than the specs (the 2026-10-15 review found specs promising
  more than the code; this keeps all three in step);
- a feature without a spec becomes visible (P1.1's missing items are exactly that test);
- CI checks `git diff --exit-code` after regenerating.

### P2.2 Feature → spec → test traceability matrix
**→ Merged into Batch L P2.1** (scenario → test check, ratchet, matrix report; trimmed 2026-12-11 to a ratchet for new scenarios, matrix dropped). What's new here:
give each feature a stable id (`F-MOV-07`), so the same report can roll scenarios up to features
and flag a feature with no spec (P1.1's missing items).

### P2.3 Markdown, not `.txt`
`features.txt` → `FEATURES.md` (or `docs/features.md`): GitHub renders headings, lists collapse
into readable nesting, and in-repo links (to specs, components, tests) become clickable. Plain
text gives up all of that and gains nothing, since nothing parses the file.

### P2.4 A "Not supported / known limits" section
Expectations matter as much as features, and today they live only in CLAUDE.md or nowhere:
- no movie **editing** (only add and delete), no **undo** after delete;
- single user, **no auth**; LAN mode is for trusted networks only;
- CSV only; the whole file is held in memory; no live updates between two open tabs;
- TMDB is the only import source; a run of the Python tools doesn't show up until the next request.
Each one links to its IDEAS entry or openspec change (`server-access-control`,
`live-catalogue-updates`, `catalogue-safety-net`), so the list doubles as a roadmap.

---

## P3 — nice to have / speculative

### P3.1 Show it in the app
**→ Merged into Batch D P3.6.** Its review (2026-12-09) kept only the TMDB attribution; the
in-app "What's new" was dropped.

### P3.2 Feature tour from the same source
With feature ids (P2.2), a first-visit tour (antd `Tour`, already in antd 6) can point at the
real controls: "click any chart bar", "Filters", "Export", "Add Movie". The copy comes from the
same feature entries, so the tour and the docs can't disagree.

### P3.3 Per-audience views from one file
Tag each entry `user` / `engineering` / `security` / `quality`, and render several views from it:
the README highlights (top 8 `user` items), a security sheet (all `security` items, which the
`/security-review` passes can check against), and the full engineering list. One source, no
re-wording drift.

### P3.4 Retire it
If P2.1 isn't wanted, the cheapest fix for the 4-place tax is deletion: the README's Features
section already covers the user view, and CLAUDE.md the engineering one. Move the few unique
items (e.g. the `movie-search.py` behaviour details) into README / `docs/`, delete the file, and
remove it from the release checklist.

## Open questions (features.txt)
- Who is the reader (P1.2)? That decides keep / split / generate / retire.
- Generate from specs (P2.1), or keep hand-written with a drift check?
- Are feature ids + test tags (P2.2) worth the tagging effort across ~370 tests?

---

# IDEAS — `openspec/specs/*`

Scope: the 12 main specs (1,503 lines, **127 requirements, 259 scenarios**), plus
`openspec/config.yaml`. They're not in the §6 tracker. Explored 2026-12-04; nothing
implemented. **(verify)** = counted / run today (`openspec validate --specs` passes, with 6 INFO
notes).

```
 capability              lines  req  scen   open changes touching it
 catalog-persistence      360    30    64   ◀ catalogue-safety-net, cross-process-catalogue-lock,
                                               live-catalogue-updates   (3 at once!)
 accessible-ui            218    21    37
 movie-browsing           207    20    35   ◀ tmdb-search-and-images
 analytics-drilldown      197    18    34
 server-resilience        105     6    20   ◀ tmdb-client-resilience
 dev-quality-gates         99     8    17
 dashboard-layout          93     6    17
 design-system             58     4     9
 frontend-performance      54     5     8
 app-hosting               43     4     6
 catalog-data-format       43     4     6   ◀ import-keywords-parity
 server-exposure           26     1     4   ◀ server-access-control
 new from open changes: catalogue-maintenance, catalogue-recovery, server-diagnostics,
                        tmdb-availability, movie-import-search
```

The main finding: the specs grew out of **fix changes** (30 archived), so they read like a
regression list ("Hidden columns don't keep sorting the list", "Search ignores surrounding
whitespace") more than a description of what the product does. Core behaviours often have no
requirement at all.

---

## P1 — worth doing next (coverage holes, naming, hot spot)

### P1.1 Whole product areas have no spec **(verify by keyword search across all 12)**
| Area | Behaviour today (CLAUDE.md / code) | Spec coverage |
|---|---|---|
| **Theme** | light/dark, follows the OS live until toggled, only a toggle is saved, painted before React | none (`prefers-color-scheme` / "follows the OS" match nothing) |
| ~~**Python tools**~~ | retired in 0.14.0; the server is the only writer | moot |
| **Top Rated rule** | ≥ 50 votes, cutoff dropped under 10 qualifying (`ratingPool`) shared by Dashboard + Explore | none |
| **Stats page** | 6 tabs, the year range and its clamp/reset, empty states, the content of each tab | only via `analytics-drilldown` (charts) and `?tab=` scattered over 4 specs |
| **Movies core** | search fields + accent folding, the filters drawer, table/grid toggle, pagination, add/delete flow | `movie-browsing`'s Purpose is "how user state is *kept*", so the features themselves are implicit |
Each row is a candidate capability (`theme`, `stats-page`) or a
requirement block added to an existing one. Write them as a "documenting current behaviour"
change: specs only, no code, with tests linked (P2.1).

### P1.2 One spelling: `catalog-` vs `catalogue-`
The existing capabilities are `catalog-persistence` and `catalog-data-format`, but the spec text
says "catalogue" (10 of 12 files), and so does the code (`CATALOGUE_COLUMNS`, `catalogue_io`).
The open changes add `catalogue-maintenance` and `catalogue-recovery`, so the split is about to
become permanent and searches will miss half of them. Rename to one form (likely `catalogue-*`,
matching the code) *before* those changes archive, in one change that only moves files.

### P1.3 Split `catalog-persistence` before three changes collide in it
It's the largest spec (360 lines, 30 requirements, 3 of the 6 INFO "requirement > 500
characters" notes), and 3 open changes modify it at once. CLAUDE.md already warns "rebase
whichever lands second". Split it along its real seams first:
- `catalogue-reading`: load, BOM/EOL, header rules, legacy values, ETag/no-cache;
- `catalogue-writing`: append, rewrite, temp + rename, lock retry, rollback;
- `catalogue-concurrency`: op queue, reload-if-changed, external writers, duplicate imports.
Each open change then touches one smaller file, and the three changes stop conflicting.

### P1.4 Fill in `openspec/config.yaml`
`context:` and `rules:` are still the commented template **(verify)**, so every
`/opsx:propose` gets no project context and no artifact rules. All the knowledge lives in
CLAUDE.md, which the agent reads, but the OpenSpec CLI's artifact instructions don't use it. Add:
- `context:` a 10-line stack + domain summary (catalogue = user's only copy; British spelling;
  local-first; no `@media`).
- `rules.specs:` "every requirement names its test file or is marked untested", "requirement text
  ≤ 500 characters", "use `catalogue`", "describe behaviour, not file names".
- `rules.tasks:` "tick `BUG_BACKLOG.md` §6", "update README / features.txt only through the
  generators" (features P2.1).

---

## P2 — valuable (traceability, structure, review)

### P2.1 Scenario → test links, checked
**→ Merged into Batch L P2.1** (scenario → test check; trimmed 2026-12-11 to new scenarios only, no back-tagging). That entry now has the stable slugs,
the three-runner tags, the ratchet and the feature roll-up. It turns `BUG_BACKLOG.md` §4 into a
live report.

### P2.2 Merge the tiny security specs into one "trust boundary" capability
`server-exposure` (1 requirement), the CSP + rate-limit parts of `app-hosting`, and
`server-resilience`'s key-in-logs requirement together describe *who can reach what, and what
leaks*. A `server-security` capability:
- matches how `/security-review` passes think;
- gives `server-access-control` (open change, adds auth) one obvious home;
- makes the SR column of BUG_BACKLOG §6 checkable against one document.

### P2.3 A capability map / index
There's no index: you have to `ls` and read 12 Purposes. Add `openspec/specs/README.md`
(generated): one line per capability, its owner area (server / frontend / tools / CI), its
requirement and scenario counts, and its untested count (P2.1). Also show which modules
implement it (a reverse map to the §6 rows), so a reviewer can go module → spec in one step.

### P2.4 Rewrite Purposes as product statements
Several Purposes describe a fix-era slice, not the area:
- `movie-browsing`: "how user state on the Movies page is kept…". It should be "what a user can
  do on the Movies page: find, filter, view, export, add, delete".
- `server-resilience`: "keeps credentials out of logs and the process running". That's two
  unrelated things (P2.2 moves one of them).
Better Purposes make P1.1's holes obvious: if a Purpose promises "find", a search requirement
must exist.

### P2.5 Spec review as a §6-style batch
The specs were never reviewed as a whole set, only change by change. The 2026-10-15 review found
specs promising more than the code, once. Add a "Batch S: specs" to the review cadence:
- per capability, read the spec against the code;
- tick spec ↔ code ↔ test agreement;
- log mismatches as B-IDs like any other finding.

---

## P3 — nice to have / speculative

### P3.1 Executable scenarios
Many scenarios are already Given/When/Then over data, for example the bucket boundaries
("a 4.0 rating counts in 4–6"), the format rules and the year clamp. A small runner could map
those scenario steps to `node:test` cases (Cucumber-style step definitions, without Cucumber).
Then the spec *is* the test for the pure rules (`chartBuckets`, `csvEscape`, `filterSpans`), and
it can't drift from them.

### P3.2 Non-functional requirements as first-class
Performance budgets live in `frontend-performance`, but there are no specs for:
- **scale:** the catalogue size that must stay usable (the real CSV has 1,989 rows; 10k?
  50k?), with a seeded benchmark (template P2.3);
- **API latency:** with `server-request-timing`, an upper bound on `/api/movies` at N rows;
- **accessibility:** a level (WCAG 2.2 AA) and how it's checked (axe in e2e).
A requirement with a number turns "fast enough" into a CI gate.
- Related: Batch C P2.1 (axe scans in e2e) is how the accessibility level gets checked; Batch L
  P3.2 (benchmarks) is how the scale and latency numbers get measured.

### P3.3 Spec changelog per capability
Each capability gets a generated "History" footer listing the archived changes that touched it
(from `openspec/changes/archive/*/specs/<cap>`). It answers "why is this rule here?" in place,
linking to the change's proposal and design, without digging through 30 archive folders.

### P3.4 Specs as user-facing docs
Once P1.1 and P2.4 make the specs describe the product, they can render to a docs site (MkDocs /
VitePress, from the same Markdown). That replaces features.txt and the README's long sections
(features P2.1, README P2.1) with one source.

## Open questions (specs)
- Rename to `catalogue-*` (P1.2) now, before the open changes archive?
- Split `catalog-persistence` (P1.3) before or after the 3 changes that touch it land?
- How strict should scenario → test traceability (P2.1) be: a ratchet in CI, or a report only?
- Should specs document *all* current behaviour (P1.1), or only what's worth guarding?

---

# IDEAS — `CLAUDE.md`

Scope: the agent guide (102 lines, **9,764 words, ~72 KB**, 23 commits), loaded into *every*
Claude Code session. It's not in the §6 tracker. Explored 2026-12-04; nothing implemented.
**(verify)** = checked against code / a test run today (`test:server` 118 ✓, `test:unit` 60 ✓).

Already logged elsewhere (not repeated): lint the mechanical "never do X" rules (Batch C P1.3);
one `verify` command to point agents at (Batch O P2.4); stop hand-writing test counts (README
P1.3); version `.claude/` so the workflow it relies on ships (`.gitignore` P1.1); a docs-drift
check (README P1.2).

```
 CLAUDE.md, 102 lines, but 25 lines are > 1,000 chars and one is 5,602
 ┌────────────┬──────────┬──────────────────────────────────────┬───────┬────┬───────┬─────────┐
 │ Stack      │ Commands │ Architecture (45 bullets, ~70%)       │ Data  │ CI │ Other │ Gotchas │
 └────────────┴──────────┴──────────────────────────────────────┴───────┴────┴───────┴─────────┘
 Each bullet mixes three kinds of text:
   RULE       "don't go back to one vendor-antd chunk"          ← what the agent needs
   WHY        "it shipped every component on the Dashboard"     ← useful, one line is enough
   HISTORY    "was 517 kB… B192/B201… archived 2026-11-21"       ← belongs in CHANGELOG / backlog
 Agent sessions pay the whole cost on every turn, whatever the task.
```

---

## P1 — worth doing next (wrong today, context cost)

### P1.1 Facts that are wrong today **(verify)**
| Where | CLAUDE.md says | Reality |
|---|---|---|
| Accessibility bullet (`:62`) | Recent Releases: "each antd `List.Item` stays a plain `<li>`" | the antd notes in the same file say `List` isn't used ("Don't bring `List` back"), and `Dashboard.tsx:371` renders `<ul className="plain-list">`. The file contradicts itself. |
| Other repo files (`:90`) | `BUG_BACKLOG.md` holds "B1–B176" | the backlog goes up to **B215** |
| Other repo files | lists `LICENSE`, `docs/…`, `BUG_BACKLOG.md`, `openspec/` | no `CHANGELOG.md`, `features.txt` or `IDEAS.md` (0 mentions), though releases update all three |
| Architecture, server bullets | "Below, `server/server.ts` refers to the server as a whole — the route code is in `app.ts`" | an alias like this misleads: an agent greps `server.ts` for routes, finds none, and loses a turn. Name `app.ts` where the routes are. |
A one-off pass fixes these. P2.1 keeps them fixed.

### P1.2 Split it so sessions load only what they need
Claude Code loads `CLAUDE.md` files in subdirectories when it works on files there. Use that:
| File | Gets |
|---|---|
| `CLAUDE.md` (root, target ≤ ~150 short lines) | stack, commands, hard rules (P1.3), a map of where the rest lives |
| `server/CLAUDE.md` | op queue, reload-if-changed, hardening, TMDB client, production serving, CSP |
| `src/CLAUDE.md` | contexts, chunking, antd 6 notes, a11y conventions, the theme pre-paint rule |
| `src/components/Charts/CLAUDE.md` | `useLatest`, click handlers, registered controllers, palette rules |
| `tests/CLAUDE.md` | the e2e guard, helpers list, lint bans, no `waitForTimeout`, the Windows port routine |
A server-only task then doesn't pay ~10k tokens of chart, antd and e2e notes, and a chart task
doesn't carry the CSV hardening essay. It's the single biggest quality and cost lever here: less
noise, so the rules that matter get followed.

### P1.3 A "hard rules" block at the top
The rules that protect user data or security are spread across 5,000-character bullets. Put them
first, one line each, with the reason after a dash:
- Never write the catalogue file outside the server's queue — it's the user's only copy.
- e2e must mock every write (`tests/helpers.ts` guard); local runs read the real CSV.
- Don't widen `HOST` / CORS defaults — the API has no auth.
- Never log raw axios errors (the key is in them) — use `describeError()`.
- New server files go in `server/tsconfig.json` `include`; new chart types are registered in
  `main.tsx`.
- After editing `server/app.ts` or `helpers.ts`: `grep -n uFEFF` (BOM escape gotcha).
Everything else is reference and can live in the subdirectory files (P1.2).

### P1.4 Move history out, keep one line of "why"
A lot of text is past tense: "Landing JS was about 517 kB … now about 332", "(B203/B209/B210)",
"archived 2026-11-21", "the old threshold-based `withOther` is gone", the full list of 11
`fix-*-review` changes and their archive dates. An agent doesn't need the history to follow the
rule, and the numbers go stale (README P1.1 found the same kB number disagreeing across docs).
- Keep: the rule plus a one-line reason.
- Move: B-IDs, dates, before/after numbers → `CHANGELOG.md` / `BUG_BACKLOG.md`, with a link if
  needed.
Estimate: 30–40 % shorter with no lost guidance.

---

## P2 — valuable (keep it true, enforce instead of describe)

### P2.1 A staleness check for identifiers and paths
**→ Merged into README P1.2** (one docs-drift script; its CLAUDE.md mode checks that every named
file, function, constant, CSS class, env var and npm script still exists).

### P2.2 Hooks for the rules that are really procedures
Some "gotchas" are steps the agent must remember. Claude Code hooks (`.claude/settings.json`)
can run them, so remembering them stops being necessary:
- **PostToolUse on Edit/Write of `server/app.ts`, `server/__tests__/helpers.ts`**: fail if a
  literal U+FEFF appears (the BOM-escape gotcha, `:97`).
- **PreToolUse on Write/Edit/Bash touching `src/movies.csv`**: block or ask (the user-data rule).
- **PreToolUse on Bash `npm run test:e2e`**: run the port check (`Get-NetTCPConnection -LocalPort
  3000,5000`) and warn about a stale server (Windows gotcha).
- **Stop / after edits**: remind to update `BUG_BACKLOG.md` §6 when a new `src/**` module was
  added (pairs with Batch N P1.1, catch untracked modules — ✅ done in 0.25.0 as `check:review-tracker`).
Each hook replaces a paragraph of prose with a guarantee. Needs `.gitignore` P1.1, so the hook
config is versioned.

### P2.3 Procedures as project skills
Multi-step routines written as prose today:
- the review-batch workflow (§6 ticks → B-IDs → `fix-*-review` change → archive);
- regenerating `docs/screenshots/` ("see git history for the pattern used"); the script itself
  is screenshots P1.3;
- the throwaway Playwright config for a busy port 3000;
- the release routine (CHANGELOG + README + features.txt + version bump).
Each becomes a `.claude/skills/<name>/SKILL.md` that loads on demand, with its scripts next to
it. CLAUDE.md keeps one line per skill. "See git history for the pattern used" becomes a
committed script.

### P2.4 Bullets → short paragraphs with headings
The Architecture section is 45 bullets, many over 1,000 characters (the a11y bullet alone is
**5,602**). Use one `###` heading per area (data flow, chunking, antd, theme, Movies page,
charts, drill-downs, server store, TMDB, hosting, a11y), with short sub-bullets, one fact each.
Agents and people scan headings. Diffs become readable (today a one-word fix rewrites a
5,000-character line, so it's hard to review what changed in the agent's instructions).

### P2.5 Treat CLAUDE.md changes as reviewed changes
It's the most influential file for agent behaviour, but it isn't in any review loop (not in §6,
no CR/SR). Add it as a §6 row, or a "Batch P · docs" row. A wrong rule here produces wrong code
in every later session, which is exactly what P1.1's `List.Item` contradiction risks.

---

## P3 — nice to have / speculative

### P3.1 An agent eval for the guide
A handful of fixed prompts ("add a new Stats chart", "add a server route", "write an e2e test for
X") run headless (`claude -p`) in a throwaway worktree. A checker asserts that the known rules
held: registered in `main.tsx`, `enqueue()` used, `mockMovies()` used, no `waitForTimeout`.
Run it after big CLAUDE.md edits, to see whether a rewrite (P1.2, P1.4) kept the behaviour. It's
the guide's own regression test.

### P3.2 Generated reference sections
Some sections are pure inventories that code can produce: the `tests/helpers.ts` export list
(`:16`), the `src/utils` unit-test coverage list (`:18`), the chunk groups and priorities
(`:24`), and the env vars. Generate them into marked blocks (`<!-- gen:helpers -->`) from the
source, so they're always complete. That leaves CLAUDE.md's hand-written text for rules and
reasons.

### P3.3 Cross-tool agent file
If other agents (Copilot, Cursor, Codex) are ever used, `AGENTS.md` is the shared convention.
Keep one source (`AGENTS.md`), and have `CLAUDE.md` import it with `@AGENTS.md` and add only the
Claude-specific parts (skills, hooks, memory). The header already says "or any AI agent".

### P3.4 Memory vs CLAUDE.md boundary
Personal working preferences (e.g. "write ideas straight into IDEAS.md", "caveman mode") belong
in user memory, not the repo file; project facts belong in the repo file. Write the boundary
down in one line, so session-specific habits don't leak into the shared guide.

## Open questions (CLAUDE.md)
- Split into nested files (P1.2) now, or first trim history (P1.4) and re-measure?
- Should CLAUDE.md edits go through the §6 review loop (P2.5)?
- Hooks (P2.2): block, ask, or only warn on `src/movies.csv` access?

---

# IDEAS — `public/favicon.svg`

Scope: the app icon (1 line, 156 bytes: a `#818cf8` circle with a white play triangle, 32×32
viewBox). Linked once from `index.html:5` (`rel="icon" type="image/svg+xml"`). It's not in the §6
tracker. Explored 2026-12-04; nothing implemented. **(verify)** = checked today.

Already logged elsewhere (not repeated): PWA manifest + icons (Batch D P3.3), head metadata such
as `noindex` and `<noscript>` (Batch O's old P3.1, removed on review 2026-12-11), one source for theme colours (Batch D P2.3).

It's small and correct. The ideas are about the *icon set* around it, not this file's content.

---

## P1 — worth doing (cheap gaps)

### P1.1 Fallbacks for browsers and places that don't use SVG icons
Only an SVG icon is declared **(verify: no other `rel="icon"` / `apple-touch-icon` in
`index.html`)**. Gaps:
- **iOS "Add to Home Screen"** ignores SVG and uses `apple-touch-icon` (a 180×180 PNG). Without
  one, it uses a page screenshot. This matters because the app is meant to be opened from a phone
  (`npm run dev:lan`).
- **`/favicon.ico`**: many clients (older Safari, link previewers, bookmark tools, some crawlers)
  request it regardless of the `<link>`. In production that's a 404 on every such request
  (correctly not the SPA HTML, since it has an extension). A 32×32 `.ico`/PNG removes the noise.
Add both, generated from the SVG by a small script, not hand-made, so they can't drift (P2.1).

### P1.2 `theme-color` meta for the browser UI
There's no `<meta name="theme-color">` **(verify)**. Mobile Chrome and Safari tint the address bar
and status bar with it. Two tags with `media="(prefers-color-scheme: dark|light)"` matching
`--export-bg` make the phone UI match the app's theme from the first paint, like
`theme-init.js` already does for the page. Add it to the "keep in sync" trio CLAUDE.md lists
(theme-init.js, the inline style, `index.css`).

---

## P2 — valuable (one brand source, contrast)

### P2.1 One brand mark, drawn once
The same logo exists twice: the favicon is a filled circle + play triangle, and the Sidebar brand
is antd's `PlayCircleOutlined` (outlined) in `ACCENT` (`Sidebar.tsx:88`). `#818cf8` itself is
hard-coded in **18 places** across `src/`, `public/` and `index.html` **(verify)**. Make one
`brand.svg` the source:
- the favicon and the PNG/ICO fallbacks (P1.1) are generated from it;
- the Sidebar imports it as a React component (or keeps the antd icon, chosen deliberately);
- its fill comes from the same token as `colorPrimary` (D P2.3), so a palette change updates
  the tab icon too.

### P2.2 An icon that adapts to the theme
SVG favicons can carry their own `<style>` with `@media (prefers-color-scheme: dark)` (Chrome and
Firefox honour it). A light-indigo disc is fine on a dark tab strip, but low-contrast on some
light ones. Use the darker `#4f46e5` (the light-theme `accentText`, B203/B209) for light, and
`#818cf8` for dark. Note: CLAUDE.md's "no `@media` in `src/`" rule doesn't apply here, since this
is a static asset outside `src/`, but say so in the file's comment so nobody "fixes" it.

---

## P3 — nice to have / speculative

### P3.1 A favicon that shows status
While the catalogue is refreshing, the refresh failed, or the first load errored, swap the
favicon for a variant with a small dot (amber = refreshing, red = error). A user with the tab in
the background then sees that an import finished or the server went away. (Batch D P2.8, the live indicator it
paired with, was removed 2026-12-09.) It costs two extra SVGs and a few lines in TopBar's status
effect.

### P3.2 Hashed, immutably cached
Files in `public/` are copied unhashed, so the server sends them `no-cache` (`app.ts:73`), and the
icon is revalidated on every load. Referencing it from `index.html` as a module asset (moved to
`src/assets/`) lets Vite hash it into `/assets/`, which is served `immutable`. The gain is tiny
(156 bytes, one `304`). Only worth doing alongside P2.1.

### P3.3 Social / repo preview image
A 1280×640 `docs/social-preview.png` (logo + a dashboard screenshot) for GitHub's repository
social preview and the README header, generated with the screenshot script (README P3.2). It's
how the project looks when someone shares the link.

## Open questions (favicon)
- Keep the antd `PlayCircleOutlined` in the Sidebar, or use the same SVG as the favicon (P2.1)?
- Theme-adaptive icon (P2.2), or a single colour that works on both tab strips?

---

# IDEAS — `openspec/changes/*` (10 open changes)

Scope: the 10 in-flight changes. All are **untracked** in git, all `validate` ✓, all at **0 of 133
tasks** done, all created 2026-12-03 from Batch A's ideas. Each has a proposal (~25 lines), a
design (21–49 lines) and tasks (9–18). Explored 2026-12-04; nothing implemented.
**(verify)** = read from the change files today.

```
                         split-catalogue-store  (refactor, skip_specs, LAND FIRST)
                                    │  every other change "Depends on" it
     ┌──────────────┬───────────────┼───────────────┬──────────────────┬─────────────────┐
     ▼              ▼               ▼               ▼                  ▼                 ▼
 import-keywords  catalogue-     cross-process-  live-catalogue-   server-access-   server-request-
 -parity          safety-net     catalogue-lock  updates           control          timing
     │  buildImportRow  │ backup/trash/audit                           │ write guard
     ▼                  ▼                                              ▼
 catalogue-maintenance-ops  ◀── integrates with all three ─────────────┘
 tmdb-client-resilience ──(search cache, onSignal hook)──▶ tmdb-search-and-images, live-catalogue-updates
```

Shared hot spots, where the "rebase whichever lands second" notes pile up **(verify)**:
| Touch point | Changes that edit it |
|---|---|
| `/api/health` body | safety-net (`duplicateIds`, `missingIds`), access-control (`writes`), tmdb-resilience (`tmdb`) |
| `useServerHealth()` hook | access-control, tmdb-resilience ("created here if the other hasn't landed") |
| Shutdown `onSignal` hook | live-updates, tmdb-resilience (same "whichever lands second") |
| `server/tmdb.ts` / TMDB routes | keywords-parity, tmdb-resilience, request-timing, search-and-images, maintenance-ops |
| the rewrite path in the store | safety-net (backup), lock (lock around it), maintenance-ops (multi-row rewrite), request-timing (`write` phase) |
| `catalog-persistence` spec | safety-net, lock, live-updates |
| `MovieDrawer.tsx` | safety-net (Undo), maintenance-ops (Refresh), search-and-images (poster size) |
| `AddMovieModal.tsx` | maintenance-ops (multi-select), search-and-images (person chips), tmdb-resilience (disabled state) |

The changes are individually well designed. Several already anticipate each other: the watcher is
filtered on the CSV's basename, the index notes that safety-net changes the duplicate rule, and
the lock nests inside the queue. The ideas below are about the **set**: contradictions between
changes, ordering, and what the set leaves out.

---

## P1 — worth doing next (contradictions, ordering, safety)

### P1.1 Bulk delete wipes the Undo trash
`catalogue-safety-net` keeps the **last 20** trash entries in memory (design D2), but
`catalogue-maintenance-ops` lets bulk delete remove up to **200** ids and "pushes one trash entry
per id" (design D6) **(verify)**. One bulk delete of 21+ movies evicts every earlier single-delete
Undo, and only the last 20 of the bulk can come back. Options:
- one trash entry **per operation** (`{ op: 'bulk', ids, rows }`), with Undo restoring the whole
  batch in one queued append;
- or size the trash by rows, not entries (e.g. 500 rows);
- and in any case, make the backup (taken before the bulk rewrite) the documented recovery for big
  deletes, with its file name in the response and the Undo notice.
Decide it in safety-net's design now, before maintenance-ops builds on it.

### P1.2 Write down one write pipeline, once
Four changes each insert a step into the same critical section, and no single document gives the
final order. The order that falls out of the designs:

```
 enqueue ─▶ lock(movies.csv.lock) ─▶ reloadIfChanged ─▶ backup copy ─▶ temp write
        ─▶ re-stat (CatalogueChangedError?) ─▶ rename (lock-retry) ─▶ markWritten
        ─▶ trash/audit append ─▶ unlock ─▶ bump version ─▶ notify SSE + timing(write)
```

Put that diagram, plus who owns each step, in `split-catalogue-store`'s design as the
store's contract. Each later change then adds its step at a named slot instead of "inside
`rewrite()`". Open points to settle there:
- Is the backup inside the lock? It should be, or Python can write between the copy and the
  rewrite.
- Does the audit append happen before or after unlock?
- Is the version bumped before the HTTP response?

### P1.3 Land a tiny "health contract" change before the three that extend it
Three changes add fields to `/api/health`, and two each conditionally create `useServerHealth()`.
Factor that out as a small first step, a part of `split-catalogue-store` or its own change:
- the health route returns an object built from **registered contributors**
  (`store.healthFields()`, `tmdb.healthFields()`, `access.healthFields()`);
- a typed response (`HealthResponse`, all new fields optional) shared by server and client;
- `useServerHealth()` with polling and refetch rules, created once.
Then safety-net, access-control and tmdb-resilience each add one contributor and have no
"if X landed first" branches. The same goes for one `onShutdown(fn)` registry used by
live-updates and tmdb-resilience.

### P1.4 Commit the changes (and the IDEAS they cite)
**→ Merged into `.gitignore` P2.4** (commit IDEAS.md and the change folders together). What's
specific here: `split-catalogue-store`'s proposal cites "Changes 2–10 from `IDEAS.md`", so the
references dangle until both are committed.

### P1.5 An explicit landing order with milestones
Every change says "depends on split-catalogue-store", but nothing orders the other nine.
Proposed order, data safety first:
| Milestone | Changes | Why this order |
|---|---|---|
| M0 | `split-catalogue-store` (+ P1.2 pipeline, P1.3 registries) | everything rebases on it |
| M1 data safety | `catalogue-safety-net` → `cross-process-catalogue-lock` | backups before anything writes more; the lock then wraps a known pipeline |
| M2 TMDB | `import-keywords-parity` → `tmdb-client-resilience` → `tmdb-search-and-images` | the row builder first; the cache before more search calls |
| M3 ops | `catalogue-maintenance-ops` | needs the row builder, trash and backups |
| M4 runtime | `live-catalogue-updates`, `server-request-timing` | independent; timing last, since it hooks every phase |
| M5 exposure | `server-access-control` | covers all mutation routes once they exist |
Record it in a `openspec/changes/ROADMAP.md` (or the README Roadmap, README P2.5).

---

## P2 — valuable (scope, safety, gaps in the set)

### P2.1 Security review of the *new* surface, before apply
Batch A was reviewed. These changes add new attack surface that hasn't been:
- `GET /api/catalogue/file` (raw download) is open to every reader, including LAN readers when
  `API_TOKEN` keeps reads open. It's the same data as `/api/movies`, but it's the *file*, with
  any extra columns. That's probably fine, but decide it explicitly.
- `GET /api/events`: a cap of 20 streams per *server*, not per client, so one LAN client can take
  all 20 and lock out the owner's tab. A per-IP cap?
- `Server-Timing` is on by default for every client. With `HOST=0.0.0.0`, it reveals queue and
  TMDB latency, i.e. activity. Default it off when not loopback?
- Host allowlist + `npm run dev:lan`: the Vite proxy rewrites `Host` (`changeOrigin`), so the
  Express check never sees the browser's `Host`. The dev path's DNS-rebinding guard is Vite's own
  `server.allowedHosts` **(verify the Vite 8 default)**. Say so in access-control's design.
- Bulk routes take up to 200 ids: check that the body size limit (10 KB) and the rate limiter
  (one request = 200 deletes) are the intended limits.
Run `/security-review` per change at proposal stage, using BUG_BACKLOG's SR column conventions.

### P2.2 Backups shouldn't rotate away the state worth keeping
Safety-net keeps the newest 5 backups, one per rewrite. A session with 5 single deletes
(or a refresh, undo and delete) rotates out the backup from *before the session*, which is the
one a user wants after a bad afternoon. Keep **5 recent + 1 per day for 7 days** (or pin the
first backup of each server start). It's a few lines in the rotation, and the safety net gets
much better.

### P2.3 Restore position and identity
Restore "re-appends a trashed row", so an undone delete moves the movie to the end of the file.
The table's default order (file order) visibly changes. Either record the original index in the
trash and reinsert there (it's a rewrite rather than an append, but it's exact), or say in the
spec that Undo restores content, not position.

### P2.4 Non-server P1 ideas have no change yet
The 10 changes cover Batch A (server). Many P1 ideas from other sections are cheap and have no
proposal. Candidates for the next tranche of small changes:
- `.env.example` P1.1 (blank placeholder), README P1.1 + CLAUDE.md P1.1 (wrong facts),
  `.gitignore` P1.1–P1.4 (version `.claude/`, data patterns, `.env*`, `.gitattributes`);
- template P1.1 (decouple the server tests);
- `requirements` P1.1 (declare `urllib3`), Batch O P2.4 (`npm run verify`);
- specs P1.2 (rename `catalog-*` → `catalogue-*`), which must land **before** safety-net and
  maintenance-ops archive their new `catalogue-*` capabilities.
Grouped as 3–4 changes (docs-fixes, repo-hygiene, test-data, spec-rename), they're quick wins
that don't touch the server pipeline.

### P2.5 Make the cross-change notes checkable
Phrases like "if `tmdb-client-resilience` has landed, reuse its `onSignal`" are instructions
for whoever applies the change *later*. Turn them into explicit `tasks.md` items with a
condition ("☐ If X is archived: reuse …; else: create …"), so `/opsx:apply` can't skip them.
Better: P1.3's registries remove most of these conditions.

---

## P3 — nice to have / speculative

### P3.1 Merge the small, overlapping changes
- `server-request-timing` (11 tasks) is mostly instrumentation that the split store will expose
  anyway. Fold it into `split-catalogue-store` as "the store reports phase timings", or into
  live-updates' response cache work.
- `import-keywords-parity` (9 tasks) is the row builder that `catalogue-maintenance-ops` needs.
  Make it maintenance-ops' first step, or keep it separate but land it right after the split
  (P1.5 does that).
Fewer changes means fewer rebases. The cost is bigger reviews.

### P3.2 A "change impact" view generated from the changes
A script reads every open change's Impact section and `specs/` folder and prints the hot-spot
table above (files and capabilities × changes). Run it in CI to flag a new change that collides
with an open one. That's the automated version of this section, and of CLAUDE.md's
"rebase whichever lands second".

### P3.3 Feature flags for the user-visible parts
Undo, live updates, bulk actions and the TMDB status UI are user-facing. A simple
`features` object in the health response (P1.3) or a Vite env flag lets each land "dark" and be
switched on after a few days of use. That separates merge risk from release risk for a
single-user app that is also the user's only data store.

### P3.4 Estimate and track
133 tasks with no sizes. A rough S/M/L per change, plus `openspec list` progress in the README
Roadmap (README P2.5), makes "what's next" visible and keeps the queue honest (10 changes created
in one day, none started).

## Open questions (open changes)
- Trash per id or per operation (P1.1)?
- Fold the health / shutdown registries (P1.3) into `split-catalogue-store`, or a separate tiny
  change?
- Rename `catalog-*` (specs P1.2) before safety-net archives `catalogue-recovery`?
- Merge timing into the split, and keywords into maintenance-ops (P3.1), or keep 10 separate
  changes?

---

# IDEAS — `BUG_BACKLOG.md`

Scope: the bug list and review tracker (678 lines: §0 checks, §1–§3 by severity, §3b–§3x per
review, §4 untested scenarios, §5 owned elsewhere, §6 the 101-row module tracker). It's not in
§6 itself. Explored 2026-12-04; nothing implemented. **(verify)** = counted today.

```
 BUG_BACKLOG.md today (verify)
  215 bugs defined (B1–B215, no gaps, no duplicate ids)
   ├─ 211 ✅ fixed
   ├─   4 ✖ closed by decision (B39, B75, B191, B192) + B201 documented
   └─   0 open                         ← it's an archive now, not a backlog
  §6: 101 rows, all ☑☑☑               ← every module reviewed and fixed
  SR (security review): "nothing at ≥ 8" in every batch D–O (22 mentions)
  IDEAS.md: 13 "(verify)" headings that are suspected bugs, logged nowhere here
```

---

## P1 — worth doing next (it no longer tells the truth at a glance)

### P1.1 Triage the suspected bugs sitting in IDEAS.md
IDEAS.md has 13 headings marked **(verify)** that describe *possible defects*, not ideas, and
they're in no bug list **(verify)**:
- D P1.1 outer error view unreadable in dark mode; D P1.2 count badge contrast (light) — both
  confirmed 2026-12-09 (1.08:1, 2.57:1);
- E P1.2 the dev-race retry may never fire (confirmed and fixed in 0.17.0);
- F P1.1 stat card accent contrast (light), confirmed 2026-12-10 (1.91–2.96:1); F P2.5 keyboard
  focus on clickable cards, dropped 2026-12-10 (the browser ring shows);
- G P1.4 revenue slider scale; H P1.3 a11y gaps in Add Movie and the drawer;
- I1 P1.3 count-up animation cost; I2 P1.4 the scatter can't show its purpose;
- J P1.2 a touch tap navigates before the tooltip; J P1.3 heatmap has no colour key, hides zeros;
- K P1.3 aggregations on plain objects;
- plus the doc facts found wrong today: README P1.1 and CLAUDE.md P1.1 (B215 set the precedent
  that a wrong doc is a bug).
- *(Added later.)* `npm audit` red in CI (package-lock P1.1) and count axes with fractional ticks /
  no zero baseline (screenshots P1.2).
Verify each one and log it as B216+, with severity and confidence, or drop the "(verify)" tag if
it's only an improvement. Until then the backlog says "0 open" while known suspects sit elsewhere.

### P1.2 Stale header and §0
- Line 3 is one **5,575-character** paragraph that begins "Last full sweep: 2026-10-28 (v0.9.1) …
  Last updated 2026-11-07, v0.11.0", then appends history. The first thing a reader sees is five
  weeks old.
- §0 "Automated checks" says `test:unit` **56/56** and e2e **134/134**. Today they're 60 and 153
  (README / test run). Each number is a snapshot that nobody re-runs.
Replace both with a 5-line status block (open count by severity, last sweep date, last check
run), and move the history paragraph into the CHANGELOG. Generate §0 from a `npm run verify`
run (Batch O P2.4) instead of hand-copying results.
- *(From docs reports P2.4.)* The same script writes the table on demand (or as a CI job summary),
  so §0 becomes a series: the audit's §0 (2026-10-08) → backlog §0 (2026-11-23) → each run. The
  audit's table has the same columns (lint / build / audit / e2e / outdated).

### P1.3 Split the archive from the backlog
All 215 items are closed, yet they're still filed under "High / Medium / Low", so the severity
sections are history. Moving forward:
- `BUG_BACKLOG.md` keeps **open items**, recent closures (last release) and §6.
- `docs/bugs/archive-0.9-0.12.md` (or one file per release) keeps the closed B1–B215, unchanged,
  so links and B-IDs still resolve.
The file drops from 678 lines to under 150, and "is anything open?" can be answered by looking.

### P1.4 Decisions are not bugs: give them a home
B39, B75, B191, B192 and B201 were closed as "won't fix / by design, your call". Those are
*decisions* with reasons. Today they're found only if someone reads the closed list. Record them
as short decision notes (`docs/decisions/NNN-title.md`: context, decision, consequences, and
which B-ID). CLAUDE.md links them where the related rule lives. A future reviewer who re-finds
"the dev proxy shares one rate-limit bucket" then sees the decision instead of re-logging it.

---

## P2 — valuable (structure, links, signal)

### P2.1 One record per bug, with links
Today a bug is one long Markdown line (up to **3,333** characters) with status, date, change,
title, file and reasoning run together. Give each a fixed shape (a definition list, or YAML
front matter if they move to files):
`id · title · severity · confidence · found (date, by: review/e2e/user) · area/§6 row · status ·
fixed-by (change, commit) · regression test`.
- The **regression test** field matters most. "Fixed" without a test can silently return, and
  Batch L P2.1's traceability script can check that each fixed B-ID is named in a test.
- With fixed fields, §6's "Findings" column and the per-review §3x headers can be *generated*
  instead of hand-edited in three places.
- *(From docs reports P2.1.)* Add an `aka` field for the other ID schemes (audit S/F/C/T, review
  R, IDEAS refs): BUG_BACKLOG mentions audit IDs only 4 times today, so "was S2 ever fixed, and
  how?" takes archaeology. Alternative: give old audit/review findings B-IDs retroactively.

### P2.2 Look at what the reviews actually find
The file holds enough history to tune the review process **(verify)**:
- `/security-review` found **nothing at confidence ≥ 8 in every batch** (22 mentions). Either the
  threshold is too high for a local-first app, or SR is cheap insurance that's working. Decide,
  and maybe run it only on server, Python and config batches, where findings would matter.
- `/code-review` found most bugs, and the "diff review" passes (§3r, §3u, §3v, §3x) found bugs
  *introduced by fixes*. That suggests every fix pass needs its own diff review, which is the
  current habit; write it down as the rule.
- A small table per batch (bugs found, severity mix, false positives, fix-induced bugs) shows
  where review effort pays off.

### P2.3 §6 grows a docs/data batch and catches new files itself
§6 tracks 101 code/config modules. The files explored in IDEAS' "Modules outside §6" (template,
`.env.example`, `.gitignore`, requirements, README, features.txt, CLAUDE.md, specs, open changes,
this file, CHANGELOG, lockfile, docs) aren't tracked. Add a **Batch P · data + docs** with those
rows. Make new-row detection automatic (Batch N P1.1: a script diffs `git ls-files` against §6 — ✅ done in 0.25.0, `check:review-tracker`; it covers source files only, so the docs/data rows are still open).

### P2.4 Fix the section order and naming
§3b, §3c, §3d, **§3f, §3e**, §3g… (f before e), and lettered sections ran up to §3x. Number the
review sections by date (`§3.2026-11-20-batch-D`) or, after P1.3, drop them: the archive is sorted
by id, and each bug's `found` field carries the review.

---

## P3 — nice to have / speculative

### P3.1 GitHub Issues as the backlog, the file as a generated report
The repo is on GitHub with CI. Issues give labels (severity, confidence, batch), milestones (one
per review batch or release), closing keywords (`Fixes #12` in the commit) and cross-links to PRs
for free. A script (`gh issue list --json …`) regenerates `BUG_BACKLOG.md` as a read-only report,
so offline and agent use still works. Trade-off: it moves the source of truth out of the repo,
and the current agent workflow edits the file directly.

### P3.2 Re-sweep cadence and triggers
"Last full sweep 2026-10-28". Since then: 3 releases, 10 open changes and many new modules. Set a
rule: a full CR/SR sweep after every N archived changes, or when §6 rows changed since the last
sweep exceed X %. Show the trigger in the status block (P1.2).

### P3.3 Bug-to-spec feedback
Many bugs (B146 language case, B147 commas in names, B166 buckets) turned into spec
requirements. Record that link (`spec: catalog-data-format#…`) on the bug. Then a spec
requirement shows *why* it exists (specs P3.3), and a bug class that keeps recurring shows which
spec is missing a rule.

### P3.4 Trends over time
From the structured records (P2.1): bugs found per week, time to fix, and fix-induced bugs per
release, as a tiny chart in the report. In this project's own Chart.js style, it could even be a
hidden `/dev/quality` page. Speculative, but it's the same data-to-dashboard idea as the app
itself.

## Open questions (BUG_BACKLOG.md)
- Move closed items to an archive file (P1.3), or keep one file and only rewrite the header?
- Keep the backlog in-repo, or move to GitHub Issues with a generated report (P3.1)?
- Keep running `/security-review` on frontend-only batches (P2.2)?

---

# IDEAS — `CHANGELOG.md`

Scope: release notes (711 lines, 30 versions from 0.1.0 on 2026-07-03 to 0.12.1 on 2026-11-23,
90 `###` sections, 197 B-ID mentions). It says it follows Keep a Changelog 1.1.0. It's not in §6.
Explored 2026-12-04; nothing implemented. **(verify)** = checked with `git` today.

Already logged elsewhere (not repeated): the 4-place docs tax and numbers that disagree across
docs (features.txt P1.2, README P1.3); the in-app "What's new" (Batch D P3.6); moving history out
of CLAUDE.md into here (CLAUDE.md P1.4) and out of the backlog header (BUG_BACKLOG P1.2).

```
 30 versions in CHANGELOG ──┬── 0 git tags          (git tag | wc -l → 0)
                            ├── 13 versions named in a commit (9 "Release x.y.z", 4 "bump vX")
                            └── 17 versions with no commit of their own
                                 e.g. 0.11.2–0.11.6 and 0.11.8–0.11.11 exist only as text;
                                 "Release 0.11.7" and "Release 0.11.12" each bundle 5+ versions
 Release dates: 4 versions on 2026-11-23, 5 on 2026-11-21
```

---

## P1 — worth doing next (versions you can't check out)

### P1.1 Tag every release, and tie versions to commits
There are no git tags **(verify)**, and 17 of 30 versions have no commit of their own. So
"what changed between 0.11.4 and 0.11.9?" and "check out 0.10.0" can't be answered from git.
- Tag each future release (`git tag v0.12.1 a9c07ca`) and backfill the 13 versions that have a
  commit naming them.
- For the bundled ones, either say so in the entry ("released together in `c716a24`") or merge
  their notes into the version that was actually committed (P2.1).
- Add Keep a Changelog's link references at the bottom
  (`[0.12.1]: https://github.com/…/compare/v0.12.0...v0.12.1`), which the format expects and
  which need tags.

### P1.2 An `[Unreleased]` section
Keep a Changelog's core habit is missing: there's no `## [Unreleased]` **(verify)**. With 10 open
changes queued, notes are written only at release time, from memory and diffs. Each archived
change (or each PR) then adds its lines under `[Unreleased]`, and a release just renames the
heading. It ties into the openspec archive step (P2.2).

### P1.3 Breaking and data-format changes, clearly marked
Things a user with their own CSV, `.env` or deployment must act on are buried as bullets:
- `**BREAKING: TRUST_PROXY=true is refused at startup.**` sits inside 0.11.0's list;
- Node 20 → 22.22 (0.10.0) is a line under "Dependencies";
- CSV format changes (`N/A` → empty, comma-in-name rule, Language lower-casing) are spread over
  several versions.
Give every release an **"Upgrade notes"** block at the top when needed (config, data format,
Node version, command changes), and keep `BREAKING:` for real breaks. For a local-first app whose
users own the data file, a data-format note matters more than any feature line.

### P1.4 A release check in CI
`package.json` says `0.12.1`, the top CHANGELOG entry says `0.12.1`, and nothing checks that
they agree, that the date is valid, or that a tag exists. A tiny script, or a unit test like
`allowScripts.test.ts`, verifies:
- the top released version equals `package.json` `version`;
- versions strictly decrease down the file and dates don't go up;
- only the standard headings are used (P2.3);
- on a tag push, the tag equals the version.

---

## P2 — valuable (audience, structure, generation)

### P2.1 Write for the reader, put the process elsewhere
Entries open with process detail: "Review of §6 Batch O (rows 86–101)… `/code-review` (high)
found B201–B208 (BUG_BACKLOG §3w)… Full e2e 135/135". A user, or a future you, wants *what
changed for me*. Proposal:
- Lead with 1–3 lines of user-visible change.
- Keep B-IDs as short trailing references, `(B202)`, as most entries already do.
- Put review mechanics (batches, §-numbers, test counts) in a collapsed `<details>` "Process" block
  or in BUG_BACKLOG.
Also consider collapsing the 0.11.2–0.11.12 burst into one "0.11.x summary" for readers, keeping
the detailed entries below it.

### P2.2 Generate the entry from the archived changes
Every openspec change has a proposal ("Why / What Changes"), and most releases are "archive N
changes + fixes". At archive time, `/opsx:archive` could append a draft entry to `[Unreleased]`
(title, 1–3 bullets from "What Changes", the capability touched, and any BREAKING or upgrade
note). Hand-editing then becomes reviewing, and the CHANGELOG can't forget an archived change.
It needs `openspec/config.yaml` rules (specs P1.4: `rules.tasks` "add the CHANGELOG line").

### P2.3 Stick to the standard headings
Today there are `### Fixed — server tests`, `### Fixed — e2e`, `### Fixed — Dashboard`, `### Notes`,
`### Security hardening` and `### Accessibility`, alongside the standard
Added / Changed / Deprecated / Removed / Fixed / Security **(verify)**. Tools that parse Keep a
Changelog (GitHub Release generators, `kacl-cli`) only understand the standard six. Use those six
headings and move the area into the bullet (`- **Dashboard:** …`).

### P2.4 GitHub Releases from the same text
With tags (P1.1), a small CI job on a tag push creates a GitHub Release whose body is that
version's CHANGELOG section. Attach `dist.zip` (the built SPA + `server/dist`), so `npm start`
users can deploy without building. The README's "no hosted demo" project then still has a
download page.

---

## P3 — nice to have / speculative

### P3.1 Conventional commits as a safety net
Commit messages are already release-shaped ("Release 0.12.1: …"). Working commits in between
(`fix(server): …`, `feat(stats): …`) would let a script list everything since the last tag that
the `[Unreleased]` notes don't mention, as a reminder rather than an auto-generator. Add a
commit-msg hook or a CI check on PR titles.

### P3.2 A data-format changelog of its own
The CSV is the user's long-lived asset, and it outlives app versions. A short
`docs/data-format-history.md` (or a section of the `catalog-data-format` spec) lists every
format rule change, the version it came in, and whether old files are read as-is or rewritten.
It pairs with the template version marker (template P3.3) and the server's "catalogue is behind"
log.

### P3.3 Release cadence as a signal
4 versions in one day (2026-11-23) and 5 on 2026-11-21 shows versions being used as checkpoints,
not releases. Either embrace it (checkpoints become tags only, and the CHANGELOG has one entry
per *published* version), or slow it down (release when a milestone from the open-changes
roadmap lands, open-changes P1.5). Today it costs a full CHANGELOG entry each time.

## Open questions (CHANGELOG.md)
- Backfill tags for the 13 committed versions, and how to label the 17 text-only ones (P1.1)?
- Should `/opsx:archive` write the `[Unreleased]` line (P2.2)?
- Checkpoint versions or published releases only (P3.3)?

---

# IDEAS — `package-lock.json`

Scope: the npm lockfile (6,025 lines, lockfileVersion 3, **417 packages**: 175 prod, 242 dev, 53
optional; 17 commits). It's not in §6; it's touched only by `npm audit` in CI and
`allowScripts.test.ts`. Explored 2026-12-04; nothing implemented. **(verify)** = from `npm audit`,
`npm ls` and a script over the lockfile today (npm 12.0.2).

Already logged elsewhere (not repeated): Dependabot + SHA-pinned actions (Batch O P1.3); drop axios
from the browser bundle (Batch N P2.2, ✅ done in 0.25.0); pin Node in one place (Batch O P2.3, ✅ done in 0.26.0).

```
 lockfile health today (verify)
  integrity hashes ............ all 417 ✓     non-registry sources ... none ✓
  deprecated packages ......... none ✓        install scripts ........ esbuild (allowed), fsevents (optional, macOS)
  duplicate versions .......... 10 (semver 6|7, debug 2|4, ms, negotiator, mime-types/db,
                                    @babel/runtime 7|8, ignore, eslint-visitor-keys, hookified)
  licenses .................... MIT 355 · ISC 19 · Apache 19 · MPL-2.0 12 (lightningcss) ·
                                BSD 9 · CC-BY-4.0 1 (caniuse-lite) · BlueOak 1 · 0BSD 1
  npm audit ................... 1 CRITICAL · 1 HIGH · 9 moderate   ← CI gate is red right now
```

---

## P1 — worth doing next

### P1.1 CI's audit gate fails today: two new advisories **(verify)**
`npm audit --audit-level=high`, the second CI step, now fails:
| Severity | Package | Path | Advisory | Real exposure here |
|---|---|---|---|---|
| **critical** | `cross-spawn` 7.0.6 | `eslint` → cross-spawn (dev) | Command injection on Windows when spawning batch files (GHSA-ghv9-86vm-4v8m) | dev-only, but this project's main dev machine *is* Windows |
| **high** | `react-router` 8.3.0 | direct | Unauthenticated DoS via route-manifest path expansion during **SSR** (`>=8.0.0 <8.5.1`) | none: the app is a client-only SPA, no SSR |
Both have `fixAvailable: true`. Bump them (`npm update react-router`, and let eslint's range pick up
the patched cross-spawn, or use an `overrides` entry like `shell-quote`), then re-run lint and
e2e. Log it as **B216 (High: CI red)**. It's the same story as B1 ("CI audit gate red again"),
so see P1.2.

### P1.2 Find advisories between pushes, not at the next push
CI runs only on push/PR, so a new advisory surfaces whenever someone next pushes, possibly weeks
later, as an unrelated red build (B1, and now P1.1). Add:
- a **scheduled CI run** (weekly `cron`) of `npm audit` + `pip-audit` (requirements, Batch B
  P2.6) that opens an issue or fails visibly;
- Dependabot security updates (Batch O P1.3) to raise the fix PR automatically.
Also decide the policy for advisories that don't apply (SSR-only, Windows-only dev tooling): fix
anyway (today's habit), or keep a reviewed allowlist (`audit-ci` with an expiry date per entry),
so "red" always means "act".

### P1.3 Split the runtime from the build in `dependencies`
`dependencies` mixes three groups **(verify)**:
- server runtime: express, helmet, cors, compression, express-rate-limit, csv-parser, axios;
- browser code that Vite bundles: react, react-dom, react-router, antd, icons, chart.js and its
  plugins, axios.
So a production host running `npm ci --omit=dev` still installs the whole React/antd tree (most
of the 175 "prod" packages), which the server never loads, and `npm audit --omit=dev` can't tell
"reaches the running server" apart from "only in the built JS". Move the browser libraries to
`devDependencies` (they're build inputs; the output is in `dist/`). Then
`npm audit --omit=dev` = the server's real exposure, and a prod install shrinks to roughly 70
packages. Check `npm start`, CI and the docs after moving.

---

## P2 — valuable (smaller tree, visibility)

### P2.1 Remove duplicate versions where it's free
10 packages exist in two versions. Most come from old dependency chains:
- `compression@1.8.2` pulls `debug@2.6.9`, `ms@2.0.0`, `negotiator@0.6.4`. Express 5's own stack
  already ships `debug@4`, `negotiator@1`. Options: a compression release on the newer stack, or
  Node's built-in `zlib` with a ~30-line middleware (only `/api/movies` is big, and live-updates
  plans to cache its gzip bytes anyway).
- `axios` → `form-data` → `mime-types@2` and `https-proxy-agent@5` / `agent-base@6` (old majors).
  If the server switches to Node's `fetch` (CLAUDE.md explains why not: AV/TLS resets on undici),
  these go away. Keep axios, but it's worth re-testing undici on current Node once.
- `@babel/runtime` 7 + 8 inside antd's `rc-*` packages: upstream, nothing to do but wait.
`npm dedupe --dry-run` shows the free wins.

### P2.2 A license report and policy
There's no license check. The tree is permissive except **MPL-2.0** (lightningcss, file-level
copyleft, used only at build time) and **CC-BY-4.0** (caniuse-lite data, attribution). Both are
fine for an MIT app that ships only its built output. Write the policy down (allowed list), and
add a CI check (`license-checker --onlyAllow …` or a 20-line script over the lockfile, as here)
so a GPL dependency can't slip in unnoticed.

### P2.3 Make `allowScripts` and its test cover the real list
`allowScripts` allows only `esbuild@0.28.1`, and `allowScripts.test.ts` fails when esbuild moves.
`fsevents` (optional, macOS-only) also has an install script and isn't listed **(verify)**. Check
whether npm 12's allowlist blocks it on macOS, and whether that breaks Vite's file watching for a
Mac contributor. Either list it or state that it's deliberately blocked. Also generalize the test:
"every lockfile package with `hasInstallScript` is either allowed or explicitly denied".

### P2.4 Lockfile review in PRs
A dependency change rewrites hundreds of lockfile lines that nobody reads. Add a CI summary step
that diffs the lockfile against the base branch and prints *added, removed and upgraded packages*
(name, old → new, new install scripts, new licenses) into the job summary. That's how a malicious
or unexpected transitive package gets noticed.
- *(From P3.3.)* Add a size line to the same summary: "prod 175 · dev 242 · total 417, +3 since
  main", so tree growth is visible per PR, like `check:bundle` for kilobytes.

---

## P3 — nice to have / speculative

### P3.1 Bundle the server, ship no `node_modules`
`build:server` emits TypeScript to `server/dist/` and still needs `node_modules` at runtime.
Bundling `server/server.ts` with esbuild or Rolldown (both already in the tree) into one
`server.mjs` would make deployment = `dist/` + one file + `src/movies.csv`, with nothing to
install on the host and only one artefact to audit. That pairs with CHANGELOG P2.4 (a zip
attached to each release).

### P3.2 SBOM per release
Generate a CycloneDX SBOM (`npm sbom --sbom-format cyclonedx`, built into npm) on each tagged
release and attach it next to the zip. It costs little and answers "were we affected by
advisory X in version Y?" after the fact.

### P3.3 Track tree size over time
**→ Merged into P2.4** (one CI dependency summary per PR, with a tree-size line).

## Open questions (package-lock.json)
- Fix the two advisories now as B216 (P1.1), even though neither is exploitable in this app?
- Move the browser libraries to `devDependencies` (P1.3)? It's conventional for SPAs, but it changes
  what `npm ci --omit=dev` means for `npm start` users.
- Replace `compression` with a small built-in middleware (P2.1)?

---

# IDEAS — `docs/audit-findings-2026-10-08.md`, `docs/review-findings-2026-10-15.md`

Scope: two historical reports. The **audit** (136 lines, v0.8.0 at `b5da0d6`) defines 49 findings
(S1–S16 server, F1–F21 frontend, C1–C11 components, T1–T2 tests) plus doc-drift notes, and a
"Suggested grouping" into 6 changes. The **review** (42 lines) defines R1–R7 for the
`refine-app-ui` archive, with a status line ("R1–R6 resolved, R7 no action"). Neither is in §6.
Explored 2026-12-04; nothing implemented. **(verify)** = checked against the archive and code
today.

```
 audit 49 findings ──▶ "Suggested grouping" ──▶ 6 change names
                         fix-ci-green · csv-write-safety · drilldown-consistency ·
                         prod-deploy · ux-state-preservation · a11y-polish   (all 6 archived ✓)
                     └─▶ 14 findings in NO group:
                         C4 C7 C8 C11 · F7 F10 F12 F15 F16 F17 F18 · S11 S12 S13
                         spot check: C7 (Avatar fallback) ✓ fixed, C8 (encodeURIComponent) ✓ fixed,
                         S12, F7, F12, F17, C11 match later fixes described in CLAUDE.md
                         → most are fixed, but the document never says so
 review R1–R7 ──▶ status line says resolved; its grouping's "unify-chart-colors" was never a
                  change name (no archive by that name; the work shipped in 0.9.1)
 IDs: audit S/F/C/T · review R · backlog B · IDEAS P   → four ID schemes, no cross-reference
```

---

## P1 — worth doing next (the record is incomplete)

### P1.1 Close out the audit: one status per finding
The audit has no per-finding status and no status line **(verify: only its §0 table has ✅
marks)**. CLAUDE.md claims "Each finding is owned by an OpenSpec change", but 14 of 49 are in no
group. Spot checks show at least C7 and C8 are fixed, and the CLAUDE.md text implies S12, F7,
F12, F17 and C11 are too. Add a status table at the top: `ID · status (fixed / won't fix /
superseded) · by (change or B-ID) · version`. Verify each of the 14 ungrouped ones in code. Any
that are still open become B-IDs (BUG_BACKLOG P1.1's triage list). Then the claim in CLAUDE.md is
true.

### P1.2 Mark both files as historical snapshots
Both read like live documents: "Line numbers are approximate pointers — re-check before
editing", `server.ts:63` (the routes have since moved to `app.ts`), "CI fails at this step".
Anyone, or any agent, landing on them can act on stale facts. Add a banner at the top: "Snapshot
of v0.8.0 (2026-10-08). All findings closed as of vX; see the status table. Do not use line
references." CLAUDE.md's "check it before re-auditing an area" stays useful only with that
banner.

### P1.3 Fix the dangling name in the review
The review's grouping proposes `unify-chart-colors`, but no change by that name exists **(verify:
no archive folder)**. The R1/R2/R5 work shipped in 0.9.1 ("unify chart palette", commit
`54e8cdf`). Its status line says what was fixed but not by what. Add "by 0.9.1 (`54e8cdf`), no
separate change", so the trail doesn't end in a name that doesn't exist.

---

## P2 — valuable (one trail across ID schemes)

### P2.1 Cross-reference the four ID schemes
**→ Merged into BUG_BACKLOG P2.1** (an `aka` field per bug record). What's specific here: the
reports' own status table (P1.1) should list the B-ID or change for each finding, so the link
works in both directions.

### P2.2 Move them under `docs/history/` with an index
`docs/` mixes live material (screenshots used by the README) with dated reports. Proposed:
`docs/history/2026-10-08-audit.md`, `docs/history/2026-10-15-review.md`, and future reviews,
plus a `docs/history/README.md` index (date, scope, version, finding count, all-closed?). Update
the 4 inbound links (README tree, CLAUDE.md ×2, CHANGELOG). New audits then land in the same
place with the same front matter.

### P2.3 Reuse the audit's best idea: a grouping step
The audit ends with a box diagram that groups findings into change-sized batches. That's exactly
what turned 49 findings into 6 clean changes, and the per-batch reviews and the open changes'
milestones (open-changes P1.5) do the same. Make it the standard closing section of any future
review (`docs/history/` template), so findings arrive already shaped as proposals.

### P2.4 Their §0 tables are a series, not one-offs
**→ Merged into BUG_BACKLOG P1.2** (generate §0 from a `verify` run; that entry now treats the
audit's §0 as the first point of the series).

---

## P3 — nice to have / speculative

### P3.1 A full re-audit, three months on
The only whole-codebase audit was at v0.8.0. Since then: 4 minor versions, about 30 archived
changes and dozens of new modules. The per-module §6 reviews are deep but local. A fresh
read-only audit with the same template (P2.2) at v0.12.x, followed by a diff against the October
one ("what classes of problem disappeared, which are new"), would show whether the review process
changed the codebase's failure modes. Example: Oct had cache staleness, races and broken e2e;
Nov had a11y, contrast and docs drift.

### P3.2 Delete instead of archive
If P2.1 maps every finding to a B-ID or change, these two files add nothing the backlog archive
and git history don't have. Deleting them (and the 4 links) removes the stale-snapshot risk for
good. It's the "retire it" option, as for features.txt (P3.4).

## Open questions (docs/ reports)
- Verify the 14 ungrouped audit findings now (P1.1), or accept "probably all fixed"?
- Keep the reports under `docs/history/` (P2.2), or delete them once cross-referenced (P3.2)?

---

# IDEAS — `docs/screenshots/*.png`

Scope: the 4 README images: `dashboard.png`, `stats-overview.png` and `movie-drawer.png`
(1440×900) and `mobile.png` (390×844). All are 24-bit RGB PNGs, 756 KB in total. They were last
regenerated in 0.12.0 (B47) from the template data with a mocked `/api/movies`. Not in §6.
Explored 2026-12-04 by **looking at each image**; nothing implemented. **(verify)** = seen in the
images today.

Already logged elsewhere (not repeated): generate screenshots in CI, light + dark, drill-down GIF
(README P3.2); a social-preview image (favicon P3.3);
the screenshot routine as a committed script / skill (CLAUDE.md P2.3); a real-data starter set
(template P3.1).

```
 what the README shows today (verify, from the images)
 dashboard.png ── Genre doughnut is HALF-DRAWN (caught mid-animation)
               ── Highlight cards: poster thumbnails are BLANK (not loaded / not yet fallen back)
               ── release-trend y-axis ticks 0.2 … 1.0 for a COUNT chart; page cut at 900 px
 stats-overview.png ── Overview numbers are MID COUNT-UP: avg 96 / longest 112 / shortest 54 /
                       total 318 mins, but the template's real values are 115 / 131 / 98 / 575
                       (the Dashboard image beside it says 115)
                   ── "Movies by Language" y-axis 0.4 … 1.0; "Movies Released per Year" y-axis
                       1.00 … 1.06 with the line flat at 1.00: count axes with fractional ticks and
                       no zero baseline
 movie-drawer.png, mobile.png ── fine (fallback poster art, data readable)
```

---

## P1 — worth doing next (the README shows wrong numbers)

### P1.1 Capture after animations finish and images settle
Two of the four images show the app mid-animation **(verify)**. The Stats Overview count-up froze
at about 55–85 % (average runtime **96** where the data says **115**; the Dashboard image next to
it says 115), and the Dashboard genre doughnut is half-drawn. The highlight thumbnails were
captured before they loaded or fell back. So the README shows numbers the app never settles on.
When regenerating:
- emulate `reducedMotion: 'reduce'` *and* make the app honour it (Batch D P2.4: Chart.js
  `animation: false`, count-up skipped). That one switch fixes both captures and helps real users;
  *(The app side is implemented in `reduced-motion`, 2026-12-09: the capture script only needs
  to emulate the preference.)*
- wait until every `<img>` is `complete` (with `naturalWidth > 0` or the fallback applied), and
  for fonts (`document.fonts.ready`);
- assert the captured numbers equal the computed ones (template P3.4's "golden numbers") before
  saving. A screenshot that disagrees with the data then fails instead of shipping.

### P1.2 Count axes: integer ticks and a zero baseline (suspected bug)
The images show count charts with fractional ticks: **0.4 … 1.0** on "Movies by Language" and
**1.00 … 1.06** on "Movies Released per Year", whose line is flat on a non-zero baseline. The
Dashboard trend also shows 0.2 … 1.0 **(verify)**. With the 5-row template every count is 1, so
Chart.js auto-scales around the constant. Real data hides this, but small catalogues and narrow
Stats year ranges will hit it. Expected for count axes: `beginAtZero: true`, `ticks.precision: 0`
(or `stepSize: 1` when the max is small). It belongs in the chart wrappers' shared options (Batch J
P2.1, one base options builder). Log it as a B-ID with the BUG_BACKLOG P1.1 triage; CLAUDE.md
promises whole-number *tooltips*, but the axes aren't covered.

### P1.3 Commit the screenshot script
CLAUDE.md says "regenerate with a throwaway Playwright script … (see git history for the pattern
used)". The procedure that produced P1.1's flawed images isn't in the repo, so every regeneration
re-invents it. Commit `scripts/screenshots.mjs` (or a Playwright project `screenshots`) with:
- the mocked catalogue;
- fixed viewports;
- P1.1's waits and checks;
- the output paths.
Running it is then one command, and the CI automation (README P3.2) builds on it.

---

## P2 — valuable (size, coverage, both themes)

### P2.1 Smaller files
Four 24-bit PNGs are 756 KB, with `dashboard.png` alone at 291 KB. Dark flat UI compresses very
well: `pngquant` (256-colour palette) usually cuts 60–75 % with no visible loss, and WebP/AVIF
more again (GitHub renders WebP). The README loads faster, and the repo grows less with each
regeneration (every version of a binary stays in git history forever: 4 regenerations so far).

### P2.2 Light and dark, picked by the reader's theme
**→ Merged into README P3.2** (light + dark screenshots, served via `<picture>`).

### P2.3 Show the features, not just the pages
The four images show three landing views and a drawer. The README's selling points, though, are
drill-downs, filters and chips, Add Movie, export, and the table view (only visible blurred behind
the drawer). A better set:
- the Movies table with active filter chips;
- a Stats tab mid drill-down (chart → filtered list);
- the Add Movie modal with results;
- the Dashboard, full height (it's cropped at 900 px, mid-chart).
Each image also gets descriptive alt text, not just "Dashboard" (README `:21`, `:25`).

### P2.4 Demo data that looks real
"Example Action Film", "Actor One, Actor Two" and "Jane Smith" read as placeholders, and the
5-row data makes every chart flat (P1.2). A dedicated screenshot fixture of ~40 plausible
(fictional, or real TMDB if attribution is sorted: template P3.1) movies across years, languages
and genres makes the charts look like the real product. This is separate from the starter template
and the e2e test rows (`mockMovies()`).

---

## P3 — nice to have / speculative

### P3.1 Screenshots as the visual baseline (visual regression; was Batch C P3.4)
*Moved here from Batch C P3.4 on 2026-12-09, the rest of Batch C being done.*
`toHaveScreenshot` on a few deterministic views (mocked 5-row data, fixed viewport, animations
off): Dashboard light/dark, one chart per Stats tab. Canvas text is already asserted via
`fillText`; this would catch layout and colour regressions that text checks miss. Keep it small:
snapshots are brittle across OS font rendering, so run Linux-only in CI, and generate/update
baselines on Linux too (CI artifact or Docker), never on the Windows dev box.
- Build it on this section's committed screenshot script (P1.3): the README images become the
  approved baselines, so a UI change that alters them is a reviewed diff, not a silently outdated
  README.

### P3.2 Keep binaries out of the main history
Each regeneration adds ~750 KB to the repo forever. Options: store the images in Git LFS, or
publish them from CI to GitHub Pages / a release asset and link them from the README. The latter
fits README P3.1 (static demo) and CHANGELOG P2.4 (release assets).

### P3.3 Annotated hero image
One composed hero image (dashboard plus a callout arrow to "click any bar → filtered list") at
the top of the README explains the core interaction faster than four plain screenshots. Generate
it from the same script with an SVG overlay.

## Open questions (screenshots)
- Fix capture (P1.1) by adding real reduced-motion support to the app, or only disable animation
  in the capture script?
- Is P1.2 (fractional count axes) a bug to fix now, or only a template-data artefact?
- Which 4–6 views best sell the app (P2.3)?

---

# IDEAS — `IDEAS.md` (this file)

Scope: this file. **4,563 lines, 40,387 words, ~275 KB** (about 4× CLAUDE.md), 31 sections, **409
idea entries** (116 P1 · 156 P2 · 137 P3), 71 "(verify)" marks, 32 "Open questions" blocks with 97
questions, 16 merge pointers. **Untracked** in git. Explored 2026-12-04; nothing implemented.
**(verify)** = counted today.

```
 IDEAS.md today
 ┌ Batch A … O (16 sections, §6 code modules) ────────────── lines 1–2452
 ├ Modules outside §6 · Second sweep · Redundant merged ──── meta, in the MIDDLE (2453–2536)
 └ template … screenshots, IDEAS.md (15 sections, files) ──── 2537–end
 no title · no index · no global priority · no per-idea status · no stable ids
 "P1" means "P1 within its section": 116 of them, so nothing is first
```

---

## P1 — worth doing next (it's too big to act on as it stands)

### P1.1 A global top list at the top
Each section ranks its own P1/P2/P3, so the file has **116 P1s** and no answer to "what should
we do next?". Add a short **"Now"** list at the very top (10–15 items) ranked across all sections
by value, risk and effort. Clear candidates from this sweep:
- package-lock P1.1 (CI audit red);
- screenshots P1.1/P1.2 (wrong numbers in the README, count-axis bug);
- the open changes' P1.1 (trash vs bulk delete);
- `.gitignore` P1.1–P1.2 (the workflow isn't versioned; data patterns);
- `.env.example` P1.1 (placeholder key);
- CLAUDE.md P1.1–P1.2;
- BUG_BACKLOG P1.1 (triage the suspects);
Everything else stays in its section as the backlog of ideas.

### P1.2 Status per idea, linked to where it went
Ideas have no lifecycle. Batch A P1.1 (backups) is now the open change `catalogue-safety-net`,
but its entry doesn't say so **(verify)**. Only other sections mention the change. Give each
entry a status tag on its heading line:
`[idea]` → `[proposed: <change>]` → `[done: <version>]`, or `[rejected: reason]` / `[merged → X]`
(the 16 merge pointers are already this). Then IDEAS.md shows at a glance what's been acted on,
and the open changes link back to the idea they came from.

### P1.3 Commit it, or decide it's local
**→ Merged into `.gitignore` P2.4.** It's still untracked (`??`), now ~275 KB.

### P1.4 Move the meta sections to the top, and add an index
The status tables ("Modules outside §6", "Second sweep") and the merge map sit in the middle, at
line ~2453, between Batch O and the template section, where nobody finds them. Restructure:
1. Title + how to read this file (P/verify/merge conventions) + the "Now" list (P1.1).
2. Coverage tables (which modules have a section, with links).
3. The merge map and its rule.
4. The sections, code batches A–O then files, each one `##` (today every section is a `#` H1, so
   the document has 31 top-level titles).
Then GitHub renders a usable outline (its auto-TOC), and anchors like `#batch-a` work.

---

## P2 — valuable (fit for agents, traceability)

### P2.1 Split it so it can be loaded
At ~275 KB (~70k tokens) the file doesn't fit an agent's working context alongside code, so every
session that "checks IDEAS first" (the merge rule) either greps blindly or loads a fraction. One
file per section (`docs/ideas/batch-a-server.md`, …, `docs/ideas/readme.md`), plus
`docs/ideas/INDEX.md` (P1.1's Now list, the coverage tables, the merge map). The Batch/section
names stay as file names, so existing "Batch A P2.3" references still resolve.

### P2.2 Stable IDs that survive edits
References look like "Batch A P2.3" and "README P1.2". Renumbering an entry, or moving it between
P-levels, silently breaks every pointer (16 merge pointers, cross-references in 10 changes). Give
each idea a permanent id at creation (`I-A-07`, `I-README-04`) that never changes. The P-level
then becomes a *field*, not part of the name, so re-prioritising is a one-word edit.

### P2.3 Separate the suspected bugs from the ideas
The 71 "(verify)" marks mix "this claim was checked" with "this might be a bug". The second kind,
about 15 so far (BUG_BACKLOG P1.1's list), belongs in the bug tracker once verified, not here. Use
two markers: **(checked)** for verified facts, **(suspect)** for possible defects. Then a script
can list every `(suspect)` that has no B-ID yet.

### P2.4 A decision queue from the open questions
97 open questions across 32 blocks are really pending decisions ("trash per id or per
operation?", "commit IDEAS.md?", "rename catalog-*?"), many of them blocking a P1. Collect them
into one **Decisions needed** list near the top: question, options, blocking which ideas, and a
recommended answer. Answering 10 of them unblocks more than writing 10 more ideas. Answered ones
become decision notes (BUG_BACKLOG P1.4's `docs/decisions/`).

### P2.5 Effort and area tags
Add `S/M/L` effort and an area (`server · frontend · tests · python · docs · repo · process`) to
each idea. Then "quick wins this afternoon" (S + P1) or "everything docs" are filterable. Today
they can only be found by reading.

---

## P3 — nice to have / speculative

### P3.1 Ideas as data, with a generated Markdown view
Keep each idea as a small record (YAML front matter or one JSON/CSV row: id, section, title,
level, status, effort, area, links, body) and generate the Markdown. A CSV of ideas would load
straight into… a dashboard that filters, ranks and charts tabular records: this project. Dogfood
it as a second catalogue (it would also be the stress test for "non-movie columns", Batch K P2.2, removed 2026-12-11).
Speculative, but it would turn the triage (P1.1, P2.5) into filters.

### P3.2 Provenance and confidence
This file was written mostly by an AI agent in one long session. Two claims needed correcting
later: the template download link existed (template P2.2) and the server test count really was
118 (README P1.1). Record per section *how* its facts were obtained (read code / ran a command /
looked at images / inferred), and re-verify the "(checked)" facts when acting on an idea. Every
idea becomes an openspec proposal before code anyway, but a wrong premise wastes the proposal.

### P3.3 Expiry
Ideas age: code moves, and an idea about `server/app.ts` line 663 is stale after
`split-catalogue-store`. Add `explored: <date> @ <version/commit>` per section (most already say
"Explored 2026-12-03"; add the commit), and flag sections whose modules changed significantly
since then (a `git log --since` over the section's files) for a re-read.

### P3.4 Close the loop in BUG_BACKLOG §6
§6 tracks CR/SR/Fix per module. Add an **Ideas** column (☑ when the module has an IDEAS section,
with its date), so one table shows review *and* ideation coverage, and the "Modules outside §6"
tables here can go away (BUG_BACKLOG P2.3's Batch P adds the missing rows).

## Open questions (IDEAS.md)
- Commit it (P1.3)? If so, to `main`, or keep ideas on a side branch?
- One file with an index (P1.4), or split per section (P2.1)?
- Who ranks the global "Now" list (P1.1): you, or a first draft from me for you to edit?

---
---

# ✅ Done

Sections whose ideas are all implemented, dropped on review or moot, moved here from above, plus
single finished or moot ideas from sections that are still open (a pointer stays in their old place,
so references by number still resolve).

# IDEAS — Batch L · Server tests

Scope: `BUG_BACKLOG.md` §6 Batch L. Rows 62 (`server/__tests__/helpers.ts`), 63 (`routes`), 64
(`persistence`), 65 (`data-format`), 66 (`tmdb-client`), 68 (`hardening`), 70 (`bootstrap`), 71
(`hosting`). All are CR/SR/Fix ☑ (B152–B161, `fix-server-tests-review`). Explored 2026-12-03 (then
1,586 lines, 118 tests); reviewed 2026-12-11 (below); all five proposed changes implemented 2026-12-11; three tested and archived 2026-12-12 (0.23.0), `server-test-coverage` is archived (Windows job green on 3475e87) and `spec-scenario-tests` waits for its baseline list.

Already logged elsewhere (not repeated): hermetic e2e server (Batch C P1.1, ✅ `hermetic-e2e-runs`),
tests that came with each Batch A change (backups, access control, maintenance, …). Python test
ideas are moot since `retire-python-tools` (0.14.0).

```
 helpers.ts  startServer/serverPool (real HTTP on :0, temp dir) · FIXTURES (5 shapes) + csvRow · stubTmdb
             reached()/isPending() · errnoError · fsHooks {rename, stat, sleep, appendFile, copyFile, readdir, unlink}
     │
  12 files, 2,773 lines, 206 it() (as of 0.22.1): persistence 38 · routes 32 · bootstrap 31 · hardening 24
  · tmdbRow 15 · maintenance 14 · hosting 12 · recovery 12 · catalogueStore 10 · tmdb-client 9 · hostCheck 7 · data-format 2
     │
  CI: ubuntu-latest only · no coverage report · example-based only (hand-picked inputs)
  No test for: CORS (CLIENT_ORIGIN), compression, RateLimit-* headers (only the 429 status)
  The real entry point is started by e2e (scripts/e2e-api.mjs spawns server/server.ts)
```

## Review 2026-12-11: which Batch L ideas stay

Checked against `server/__tests__/*` and `server/*` as of 0.22.1, `.github/workflows/ci.yml`,
`scripts/e2e-api.mjs` and `openspec/specs/` (15 specs, 539 scenarios).

**Proposed 2026-12-11** as five OpenSpec changes. Feasibility checks before proposing: `cors` with a
string origin always answers the fixed `CLIENT_ORIGIN` (never reflects the caller), so the CORS test
asserts that value, not a missing header; express-rate-limit 8's `standardHeaders: true` is `draft-6`
(`RateLimit-Policy/-Limit/-Remaining/-Reset`); the test scripts already pass their glob to Node, so
they run under Windows `cmd.exe`; four scenario names repeat inside one capability, so a scenario tag
needs the requirement name there; Node's built-in coverage through `tsx` is a spike task, not assumed.

| Change | Ideas | Order | Status |
|---|---|---|---|
| `catalogue-roundtrip-properties` | P1.1 (builder + seeded generator + three properties) | first | archived 2026-12-12 |
| `catalogue-concurrency-model` | P1.3 (random concurrent batches, invariants after each step) | after the round-trip change (reuses its PRNG) | archived 2026-12-12 |
| `server-test-coverage` | P1.4, P1.2 (CORS/compression/rate-limit header tests, coverage report, Windows job) | any time | archived 2026-12-12 (Windows job green on 3475e87) |
| `api-contract-types` | P2.2, P3.1 (shared `src/types/api.ts`, one recorded TMDB details response; no spec delta) | any time | archived 2026-12-12 (fixture: film 155) |
| `spec-scenario-tests` | P2.1 (`// spec:` tags, shrinking baseline, `check:spec-tests`) | last, after the other open changes are archived | archived 2026-12-12 (CI green on e2fd99c) |

| Idea | Verdict | Why |
|---|---|---|
| P1.1 Generated CSV round-trip tests | **kept, decided** | The web app is now the only writer, so this layer's rules live in one place (`catalogueStore.ts` + `csvEscape.ts`) and a round-trip property covers all of them. Open question settled: an in-house seeded generator (no new dev dependency). P2.2's fixture builder folds in as its first step. |
| P1.2 Server tests on Windows | **kept, trimmed** | The user develops on Windows but runs only narrowed tests there; full suites run in CI on Linux only, so CRLF, path and rename behaviour on real NTFS is never checked in full. Python half dropped (tools retired). Open question settled: `test:server` + `test:unit` only, no e2e. |
| P1.3 Model-based concurrency test | **kept, grown** | The queue now serves more operations than when written: restore, bulk delete, TMDB refresh (with `CatalogueChangedError` retries) and backups before each rewrite. Each still has only hand-picked interleavings. |
| P1.4 Coverage holes + measure | **kept, verified** | Still no test for CORS (`CLIENT_ORIGIN`), `compression()` or `RateLimit-*` headers (`routes.test.ts` checks only the 429). Coverage: print-only (`--experimental-test-coverage`), no threshold. |
| P2.1 Spec ↔ test traceability | **kept, trimmed** | 539 scenarios: back-tagging them all costs far more than it gives. Kept as a ratchet for *new* scenarios only (a change's delta specs must name the tests that prove them), which fits the "test only what changed" rule: the tags tell which tests to run. The feature matrix and Python tags are dropped. |
| P2.2 Fixture builder | **merged into P1.1** | Only worth it as the generator's foundation; ~27 inline CSV strings stay until a test is touched. |
| P2.3 Fault matrix | **removed** | The store doesn't branch on error codes beyond the rename retry (`EPERM`/`EBUSY`/`EACCES`) and `ENOENT`, so `ENOSPC`/`EIO` rows would repeat the `EACCES` ones. Failed append, rename, stat, copy and prune are already tested, and temp-file cleanup is asserted (`persistence.test.ts`). |
| P2.4 Real-process smoke test | **removed** | e2e already boots the real entry point (`scripts/e2e-api.mjs` spawns `server/server.ts` with env config and waits for health), so wiring, `.env` and import-order mistakes fail every e2e run. Shutdown is unit-tested in `bootstrap.test.ts` (`installShutdown`). |
| P2.5 Shared API types | **kept, verified** | `AddMovieModal`'s `TmdbSearchResult` and `routes.test.ts`'s `Result` both redeclare the search reply, which grew `overview`/`voteAverage`/`originalTitle`/`people`/`lookup` in 0.20–0.21. The server already imports `src/types/movie.ts`, so a shared `src/types/api.ts` is in reach. |
| P3.1 Mutation testing | **removed** | Stryker is a heavy dev dependency for an occasional manual run; P1.1/P1.3's properties strengthen the same tests more directly. |
| P3.2 Benchmarks | **removed** | 1,989 rows, no reported slowness, and the response cache it was meant to measure (`live-catalogue-updates`) was never built. |
| P3.3 TMDB contract snapshots | **kept, trimmed** | Import now reads five appended parts, leniently: a renamed TMDB field gives silently empty cells, which hand-written stubs can't reveal. Trimmed to one recorded details response (the import's single request). |
| P3.4 Test-time budget | **removed** | `node:test`'s default reporter already prints each test's duration, and rename-retry waits are injected (`fsHooks.sleep`). |

---

## P1 — worth doing next

### P1.1 Generated round-trip tests for the CSV layer ✅ Done (`catalogue-roundtrip-properties`)
*Decided 2026-12-11: in-house seeded generator, no `fast-check`. Includes the old P2.2.*
Every format test uses a hand-picked value (`'+1'`, a tab before `=`, a comma in a name). The
bugs this layer has had (B147, B181, the BOM escape, blank headers) were each one odd input
nobody had listed.
- First, a fixture builder in `helpers.ts`: `csvFile({ bom, eol, header, rows, trailingNewline })`
  plus `row({ id, name, … })` with defaults, replacing `FIXTURES`' five shapes over time (move an
  inline CSV string only when its test is touched).
- A seeded generator (a ~20-line PRNG) produces titles/names mixing `, " \n \r \t = + - @ '`,
  BOM, emoji, RTL text, very long values. Properties:
  1. import → list returns the value as entered (modulo the documented comma → space rule);
  2. load → rewrite → load is identical, and **rewrite(load(file)) is byte-identical** for a file
     the app wrote (BOM and EOL preserved);
  3. every stored cell starting with a formula character is escaped exactly once.
- On failure, print the seed and the input, so it becomes a fixed regression test.

### P1.2 Run the server and unit tests on Windows in CI ✅ Done (`server-test-coverage`, first run green on 3475e87)
*Trimmed 2026-12-11: Python dropped; e2e stays Linux-only.*
CI is `ubuntu-latest` only, but the user runs on Windows and runs only narrowed tests locally.
The code with the most Windows-specific behaviour is server persistence: the rename retry on
`EPERM`/`EBUSY`/`EACCES`, CRLF files, `process.cwd()` paths, `.backups/` names. Add a
`windows-latest` job running `npm ci`, `test:server` and `test:unit` (no build, no e2e).

### P1.3 Model-based concurrency test ✅ Done (`catalogue-concurrency-model`)
*Grown 2026-12-11: restore, bulk delete, refresh and backups joined the queue.*
Persistence tests cover chosen interleavings (import during delete, append during rewrite,
double import). A seeded random **sequence** of operations (import, delete, bulk delete, restore,
refresh, external append, external rewrite, external header change, a GET) run against the
server, with fs hooks pausing at random points, checked after each step against a simple
in-memory model:
- the file and `/api/movies` agree;
- no externally added row is ever lost;
- no id appears twice (a restore never duplicates);
- no `.tmp` file is left behind, and `.backups/` never holds more than `BACKUPS_KEPT`.
Same `reached()` machinery, driven by a scheduler instead of by hand, against
`createCatalogueStore` directly where HTTP adds nothing. It catches a regression in
`enqueue`/`reloadIfChanged` ordering.

### P1.4 Fill the coverage holes, and measure them ✅ Done (`server-test-coverage`)
*Verified 2026-12-11.*
- No server test touches **CORS** (`CLIENT_ORIGIN`: the allowed origin gets
  `Access-Control-Allow-Origin`, another origin doesn't, never `*`), **compression** (a large
  list response is gzipped, `Vary: Accept-Encoding`), or **rate-limit headers** (`RateLimit-*`
  present, no legacy `X-RateLimit-*`). All three are promises in CLAUDE.md and `server-exposure`.
- Add a `test:server:coverage` script (`tsx --test --experimental-test-coverage`) to list untested
  branches, print-only, no threshold. Likely gaps (verify with it): the delete retry giving up after
  3 `CatalogueChangedError`s, `markWritten`'s stat failure on the delete path, the readiness
  middleware retrying on every request while `loadError` is set.

---

## P2 — clear value, more design needed

### P2.1 New spec scenarios name their tests (a ratchet) ✅ Done (`spec-scenario-tests`, archived 2026-12-12)
*Trimmed 2026-12-11: no back-tagging of the 539 existing scenarios, no feature matrix.*
Every archive so far "tested the last spec scenarios" by hand. From now on, a change's delta
specs say which tests prove each new or modified scenario:
- a test names its scenario by a title prefix or a `// spec: <capability>#<scenario>` comment
  (Playwright, `node:test` alike);
- a small script (`scripts/check-spec-tests.ts`) lists the scenarios in
  `openspec/changes/*/specs/**` (not yet archived) that no test names, and fails when there are any
  (allowlist for manual-only ones). Run it before archiving and in CI.
- Bonus: the names give "test only what changed" a direct map from changed scenario → tests to run.
- The `BUG_BACKLOG.md` ideas' "regression test per fixed B-ID" can use the same tag style.

### P2.2 Shared API types checked against real responses ✅ Done (`api-contract-types`)
*Verified 2026-12-11.*
The client declares its own response shapes (`TmdbSearchResult` in `AddMovieModal`, the
`{ results }` of refresh/bulk-delete in `Movies.tsx`, error bodies `{ error }`), and route tests
redeclare them (`routes.test.ts`'s `Result`). Put them in `src/types/api.ts` (the server already
imports `src/types/movie.ts`), type the route handlers' `res.json(...)` with them, and import them
in both the client and the tests, so a renamed field fails the type check instead of showing
"undefined" in the UI.

---

## P3 — nice to have / speculative

### P3.1 One recorded TMDB details response ✅ Done (`api-contract-types`, film 155 recorded 2026-12-12)
*Trimmed 2026-12-11: details only.*
`stubTmdb` returns hand-written shapes (`tmdbDetails`, `TMDB_CREDITS`). Import reads the details
plus five appended parts leniently, so a TMDB field change gives empty cells, not an error. Record
one real `/movie/{id}?append_to_response=…` response (a manual script, needs the API key, never in
CI), commit it as a fixture, and assert `buildImportRow` fills every extended column from it.

## Open questions (Batch L)
- None left: in-house generator (P1.1), Windows job for server + unit tests only (P1.2), tags by
  title prefix or a `// spec:` comment, new scenarios only (P2.1).

---
---

# IDEAS — Batch M · E2E spec + helpers

Scope: `BUG_BACKLOG.md` §6 Batch M. Rows 67 (`tests/app.spec.ts`) and 73 (`tests/helpers.ts`).
Both are CR/SR/Fix ☑ (B162–B171, `fix-e2e-review`). Explored 2026-12-03; **reviewed again
2026-12-11** against the code as it is now: 4,987 lines, 283 tests in 27 describes, helpers 485
lines; `tests/a11y.spec.ts` (32 axe scans) and `tests/smoke.mobile.spec.ts` (WebKit phone) beside
it. **Proposed 2026-12-12** as five OpenSpec changes (below); **all five implemented, tested,
reviewed and archived 2026-12-12 (0.24.0)**. The new browser-error guard's first full run found
B309 (flushSync warning on navigation) and B310 (rows repeating a `Movie ID` shared React keys),
both fixed in `e2e-silent-failures`; `/code-review` then found two B310 follow-ups, fixed.

Already logged elsewhere (not repeated): spec ↔ test traceability (L P2.1, `spec-scenario-tests`).

```
 playwright.config.ts: fullyParallel: true · CI workers 2 · retries 0 local / 1 CI (no flaky report)
 webServer: vite dev :3100 + scripts/e2e-api.mjs :5100 (temp copy of the 5-row template, or E2E_CSV)
        │                                             no CSP in dev ──► never checked in a browser
 tests/app.spec.ts ─ 283 tests · 160 mockMovies() calls · rest dataset-agnostic via fetchMovies()
 tests/a11y.spec.ts ─ 16 views × 2 themes        tests/smoke.mobile.spec.ts ─ iPhone 13 WebKit
 console errors: only 2 tests listen for `pageerror`; none for console.error / CSP
```

**Removed on review (2026-12-11):**
- *P1.3 rich fixture / real-data split.* The part that mattered is done: `hermetic-e2e-runs` serves
  a temp copy on its own ports and CI no longer seeds `src/movies.csv`. 160 call sites already mock
  rows for edge cases, and the 5-row template (five years, five languages, all rated) never trips
  the data-shape `test.skip`s in CI. Moving the other ~120 dataset-agnostic tests to a fixture is
  a rewrite for little new coverage.
- *P1.4 independent oracles in e2e.* `search.test.ts`, `filterMovies.test.ts` (bucket ↔ filter
  counts) and `movieNumbers.test.ts` already pin those helpers with hand-written values; e2e
  reusing them only guards the UI wiring, which is the point.
- *P2.2 page objects.* The antd workarounds already live in one place each (`selectInDrawer`,
  `filterChip`, `columnCells`, `movieCards`, `activeTabPane`, `chartCanvas`); the antd 6 upgrade
  was absorbed there. A second abstraction layer would mean rewriting 283 tests.
- *P2.3 mobile pass.* Done by `e2e-a11y-and-webkit-smoke` + `dashboard-chart-access`: the
  `webkit-mobile` project covers bottom nav, grid, filters drawer, movie drawer and the two-tap
  chart drill-down; the "Mobile" describe covers narrow-width table rules.
- *P3.1 resilience suite.* Already covered across Edge Cases and Movies: first-load retries
  (502/503), server error text, refresh errors, aborted chunks (route and drawer
  `ChunkLoadError`), lost connection, failed import/delete.
- *P3.2 tags.* The "test only what changed" rule runs by file/`--grep` on describe names and
  `check:spec-tests -- --list` maps scenarios to files; the one subset worth naming (a smoke set)
  is part of P1.2 below.

---

## Proposed 2026-12-12

Feasibility checked against the code before proposing: Playwright 1.64 has context-level
`console`/`weberror` events and `test.outcome() === 'flaky'`; `webServer` is global, not per project,
so the prod smoke reuses the e2e API in production mode (one process, one temp catalogue) instead of
a third server; antd's Drawer and Modal already return focus to their opener, but a removed chip's
button unmounts and focus falls to `body` (an app fix); `generate.ts` imports server code, so only
its PRNG moves to a shared `tests/seeded.ts`; "a full range filters nothing" holds only for movies
with a known value (an active range drops unknowns).

| Change | Ideas | Order | Status |
|---|---|---|---|
| `e2e-split-by-area` | P2.1 (ten area files, canvas helpers to `tests/canvas.ts`; pure move, `skip_specs`) | first | archived 2026-12-12 (same 283 titles by `--list`) |
| `e2e-silent-failures` | P1.1, P2.3 (console/page-error guard with opt-in and allowlist; flaky tests in the CI summary) | after the split | archived 2026-12-12 (found B309/B310, fixed) |
| `e2e-production-smoke` | P1.2 (`chromium-prod` project on the built app, CSP violations fail) | any time | archived 2026-12-12 (`img-src` mutation caught) |
| `keyboard-focus-journeys` | P2.2 (three keyboard journeys; chip focus hand-off fix) | after the split | archived 2026-12-12 |
| `filter-pipeline-properties` | P3.1 (seeded filter-pipeline properties, shared `tests/seeded.ts`) | any time | archived 2026-12-12 (`lang` and drill-down mutations caught) |

**Later decisions (not ideas yet):** `failOnFlakyTests` once the flaky summary has run in CI for a
while; the stats-overview axe scan once took 31.5 s under a fully parallel local run (passes alone),
so watch it before raising its timeout.

## P1 — worth doing next

### P1.1 Fail a test on any uncaught page error or `console.error` ✅ Done (`e2e-silent-failures`, 2026-12-12)
Only 2 of 283 tests listen for `pageerror`. A React warning, an antd deprecation warning
(`Warning: [antd: X] y is deprecated`, which is how v6 renames surface), an unhandled rejection or
a key warning passes silently everywhere else.
- An auto fixture in `tests/helpers.ts`'s `test.extend` collects `pageerror` and `console`
  messages of type `error` and fails the test at the end if any arrived (attaching them).
- **Noise to plan for:** Chromium logs `Failed to load resource: … status of 500` for every mocked
  error response, and ~20 tests mock 4xx/5xx on purpose. Ignore that message for URLs the test
  itself routed (or every `Failed to load resource`, since a real failed chunk still surfaces as a
  `pageerror`/error boundary). Tests that expect an error opt out with
  `allowConsoleErrors(page, /pattern/)`.
- Likely finds real warnings on the first run; budget a fix-or-allowlist pass (like
  `A11Y_ALLOWLIST`: each entry with a reason, fails when stale).

### P1.2 A production-build smoke project (CSP, hashed chunks, SPA fallback) ✅ Done (`e2e-production-smoke`, 2026-12-12)
Every e2e test runs against Vite dev, which sends no CSP, serves unbundled modules and has no
`server.ts` static hosting. The CSP (`img-src`, `script-src 'self'`, `connect-src`), immutable
`assets/*`, the SPA fallback and the built lazy chunks are never exercised in a browser
(CLAUDE.md: "verify under `server:prod`"); `hosting.test.ts` checks them only over HTTP.
- A third Playwright project, `chromium-prod`, with its own `webServer`: `scripts/e2e-api.mjs`
  with a `--static dist` switch (the same temp catalogue, `createApp({ staticDir })`, port 5200).
  CI already builds before e2e; locally the project needs `npm run build` first (skip with a clear
  message when `dist/index.html` is missing).
- Runs a small `tests/prod.smoke.spec.ts`: each route loads and reloads (fallback), a deep link
  `/movies?genre=…&movie=…` opens the drawer, Stats tabs and Add Movie load their chunks, a poster
  from `image.tmdb.org` isn't blocked, and an init-script listener for
  `securitypolicyviolation` (plus P1.1's console check) finds nothing.
- Chart tests can't run there (the `__charts` registry is dev-only, by design). Every CI run: it's
  a handful of tests.

---

## P2 — clear value, more design needed

### P2.1 Split `app.spec.ts` by area ✅ Done (`e2e-split-by-area`, 2026-12-12)
Parallelism no longer needs it (`fullyParallel: true` since `hermetic-e2e-runs`), but the file is
now 4,987 lines and nearly every OpenSpec change edits it, so changes collide ("rebase whichever
lands second") and narrowed runs depend on `--grep` matching describe names.
- One file per area, matching the describes: `dashboard`, `movies` (+ grid/sort/view),
  `movies-filters` (+ address, persistence), `movies-mutations`, `movie-drawer`, `navigation`,
  `stats` (+ tabs, scope, charts, drill-down), `theme-motion`, `edge-cases`. The in-file helpers
  (`recordCanvasText`, `canvasTextX`, `isPointerAt`/`findPointer`/`pointerRuns`, `clickVerticalBar`,
  `firstPaintedX`) move to `tests/helpers/canvas.ts`.
- A pure move (no test changes), done in one commit while no other change touches the file; the
  `// spec:` tags travel with their tests. Narrowed runs then become `npx playwright test tests/stats.spec.ts`.

### P2.2 Keyboard-only journeys with focus return ✅ Done (`keyboard-focus-journeys`, 2026-12-12)
Focus is tested for navigation (PageTitle, sidebar, BottomNav) and `selectInDrawer` picks by
keyboard, but no test finishes a task without the mouse or checks where focus lands after a
drawer or dialog closes. Three journeys: (1) Tab to the search, type, Tab to a row's name link,
Enter opens the drawer, Escape closes it, focus is back on that link (and on the card in grid
view); (2) open Filters with the keyboard, pick a genre, close, remove its chip with its
"Remove …" button, focus lands on the next chip or "Clear all"; (3) Add Movie: search, Tab to
Import, Enter, the status line reads "Imported X", Escape returns focus to "Add Movie". Expect
some to fail first (antd Drawer returns focus to the trigger only if it had focus): that's the
point.

### P2.3 Make flaky tests visible in CI ✅ Done (`e2e-silent-failures`, 2026-12-12)
CI keeps `retries: 1`, so a test that fails once and passes on retry is green and nobody looks
(B264 recurred twice that way before `test.slow()`). Playwright 1.64 has `failOnFlakyTests`; a
softer option is a reporter step that lists flaky tests in `$GITHUB_STEP_SUMMARY`. Start with the
summary (no red builds from a WebKit hiccup), switch to failing once the list stays empty.

---

## P3 — nice to have

### P3.1 Generated filter combinations, at the unit level ✅ Done (`filter-pipeline-properties`, 2026-12-12)
The filter pipeline is pure end to end (`filtersToSearch` ↔ `filtersFromSearch`,
`sanitizeFilters`, `filterMovies`, `buildFilterChips`, `mergeDrilldown`), so the interaction bugs
the old e2e idea aimed at are cheaper to find in `node:test` with the Batch L generator style
(seeded, `MOVIE_DASH_SEED` replay): random `FilterState`s over random rows → address round trip
is the identity on active filters, chips = active facets, `filterMovies` with a range covering
the data = without it, a drill-down merged into a scope never widens the scope's result. Keep the
existing "Filters in the address" e2e cases as the UI check.

## Open questions (Batch M)
- P1.1: ignore every `Failed to load resource` line, or only for routes the test mocked? **Settled 2026-12-12:** every one (a real failed download still shows as a page error, an error view or a failed assertion).
- P1.2: run the prod smoke in every CI run (a few tests) or only on `main` pushes? **Settled 2026-12-12:** every CI run.
- P2.1: split before or after the open Batch K/L changes land (both touch `app.spec.ts` only lightly)? **Settled 2026-12-12:** now — K/L have landed; the split goes first among the Batch M changes.

---

# IDEAS — Batch N · Modules added after the sweep

Scope: `BUG_BACKLOG.md` §6 Batch N. Rows 76 (`hooks/useLatest.ts`), 77
(`Charts/chartHelpers.ts`), 78 (`utils/httpError.ts`), 79 (`utils/vote.ts`), 80
(`tests/unit/*.test.ts`), 81 (`components/ChunkErrorBoundary.tsx`), 83 (`utils/csvEscape.ts`),
85 (`utils/chartBuckets.ts`); row 84 (Python tests) retired with the Python tools in 0.14.0. All
are CR/SR/Fix ☑ (B178–B186 + B177, `fix-batch-n-review`). Explored 2026-12-03; **reviewed again
2026-12-11** against the code as it is now. **Proposed 2026-12-12** as four OpenSpec changes
(below), **all four implemented, tested, reviewed and archived 2026-12-12 (0.25.0)**. The new
crossed-handles unit test found B311 (a handle dragged past the other set both ends to the old
bound), fixed in `range-slider-bound-rule`; `/simplify`, `/code-review` (high) and
`/security-review` left no findings. Landing JS went from 333.3 to 315.9 kB gzip without axios.
Their new modules are `BUG_BACKLOG.md` §6 Batch AA (rows 202–203; rows 200–201 cover the two gaps
the tracker found).

Feasibility checked before proposing: a prototype of the tracker check over today's §6 finds
`src/hooks/useLazyMovieDrawer.tsx` and `tests/unit/fixtures.ts` without rows (the batch column can
hold digits, retired paths are struck, row 80 is a glob, config rows name files outside the source
folders); the `/opsx:archive` command files are gitignored, so the archive step is a CLAUDE.md
convention; `keepUntouched` moves to `filterSpans.ts` unchanged (it only needs the track and the
scale's converters); axios is 54 modules in the landing `DrilldownContext` chunk (27.5 kB gzip),
used by 6 client files, and `fetch` keeps the 304-as-200 ETag path; chart extras are numeric, so
bucket text needs text values in `chartTable.ts` (the CSV already guards text cells).

| Change | Ideas | Status |
|---|---|---|
| `review-tracker-check` | P1.1 (CI warning + archive convention; rows for today's gaps) | ✅ archived 2026-12-12 |
| `range-slider-bound-rule` | P2.1, P3.2 (pure `keepUntouchedBounds`/`boundAt` + unit tests; `useLatest` comment) | ✅ archived 2026-12-12 (found and fixed B311) |
| `client-fetch-api` | P2.2 (`src/utils/api.ts` over `fetch`, typed errors, bundle guard) | ✅ archived 2026-12-12 |
| `bucket-tooltip-bounds` | P3.1 (bucket bounds in tooltips and data tables; text extras) | ✅ archived 2026-12-12 |

Already logged elsewhere (not repeated): everything about `chartHelpers` (Batch J), the
bucket-module merge (✅ `stats-helpers-tidy`), generated CSV round trips (✅ L P1.1).

```
 Batch N = "modules that appeared after the 2026-11-20 sweep": each was found by hand
   (as reviewed 2026-12-11; all three fixed in 0.25.0)
   §6 tracker misses: src/hooks/useLazyMovieDrawer.tsx (0.21.0), tests/unit/fixtures.ts
     → now: npm run check:review-tracker warns in CI; rows 200-201 added
   axios (client): MoviesContext · moviesLoad · httpError · AddMovieModal · MovieDrawer · Movies
     → bundled into the landing DrilldownContext chunk, 27.5 kB gzip
     → now: src/utils/api.ts over fetch; check:bundle forbids axios; landing 316 kB gzip
   RangeSlider.keepUntouched: crossing-handle logic inline in a component, no unit test
     → now: filterSpans.keepUntouchedBounds, unit-tested; the test found B311
```

**Removed on review (2026-12-11):**
- *P1.3 One rating scale (tag colours as chart bands).* Colouring the Dashboard rating bars by
  band breaks the design system's rules (`chart-palette-validated`: a single-series chart takes one
  colour, a quantity by intensity takes the sequential ramp, no red/green pairs). The tags carry the
  number, so their colour is a hint, not data; three scales for three purposes are fine.
- *P2.1 Hook/component tests with a DOM (happy-dom or Vitest).* The project's pattern is to pull
  logic into pure modules and unit-test those (`moviesLoad`, `filterUrl`, `drilldownScope`, the
  figure modules), and the boundaries it named are covered end to end: failed chunk downloads for
  routes and the drawer, "Reload page", `retryFailedLazies`. One real gap remains, and it is pure:
  P2.1 below.
- *P3.1 Strip control characters from names.* None seen in the data; stripping at load would
  change values the load step promises to keep (`catalog-data-format`), and RTL/emoji make the rule
  easy to get wrong. Revisit only if one shows up.

---

## P1 — worth doing next

### P1.1 Catch untracked modules automatically ✅ Done (`review-tracker-check`)
This whole batch exists because new files were added after the per-module review table was
built, and were only tracked when someone noticed (Batch O did the same for rows 88–90). It is
still happening: `src/hooks/useLazyMovieDrawer.tsx` shipped in 0.21.0 and has no §6 row, and the
open Batch K/L changes add five more files.
- A small pure check (`scripts/reviewTracker.ts` + `check-review-tracker.ts`, unit-tested like
  `bundleChecks.ts`): list tracked source files (`src/**`, `server/**` minus `__tests__`/`dist`,
  `scripts/**`) and compare with the paths named in `BUG_BACKLOG.md` §6. Print files with no row
  and rows whose file is gone.
- A warning, not a CI failure (a new file legitimately waits for the next review batch); run it
  as part of `/opsx:archive`'s checklist so each archived change adds its rows.

---

## P2 — clear value, more design needed

### P2.1 Unit-test `RangeSlider`'s untouched-bound rule ✅ Done (`range-slider-bound-rule`)
`keepUntouched` (`RangeSlider.tsx`) decides which committed bound survives a commit: by index,
then the other bound when handles crossed, each used once, compared in slider positions on a log
track. It is the B-rule behind "a drill-down's 3.999 stays 3.999" and only one e2e test touches it
(no crossing, no log scale). Move it and `valueAt` into `filterSpans.ts` as pure functions of
`(value, next, scale)` and add unit cases: one handle moved, handles crossed, both moved, a value
off-step on a 0.1 track, a log-scale revenue track. No DOM needed.

### P2.2 Drop axios from the browser bundle ✅ Done (`client-fetch-api`: landing 333 → 316 kB gzip)
The browser uses axios in 6 files, so it sits in the landing chunk (~18 kB gzip of ~333 kB). The
reason for axios (undici TLS resets behind AV/proxy inspection) is server-side only.
- A small `src/utils/api.ts` over `fetch` (`getJson` returning body + `ETag`, `postJson`, `del`;
  `AbortSignal`; JSON error body) throwing a typed `ApiRequestError { status?, message, kind:
  'network' | 'http' | 'aborted' }`, typed with the shared `src/types/api.ts`. `httpError.ts` and
  `moviesLoad.classifyLoadError` switch on that type instead of `axios.isAxiosError`.
- Cost: rewrite `moviesLoad.test.ts`'s axios-shaped errors, and keep the `304`-as-`200` ETag path
  (`fetch` behaves the same). e2e mocks and the write guard are URL-based, so they don't care.
- Not urgent: the landing budget has ~67 kB of headroom. Worth doing with the next change that
  touches the client's API calls.

---

## P3 — nice to have

### P3.1 Bucket tooltips that say what they include ✅ Done (`bucket-tooltip-bounds`)
Bars are labelled "4–6" while the bucket is `[4, 6)` and its drill-down is `[4, 3.999…]`-style
inclusive bounds. The chip shows the real bounds, the bar doesn't. Add a tooltip line built from
the `Bucket` ("4.0 to under 6.0"), through the existing `extraTooltipLines` path, so the label
stays short and the data table gets the same column.

### P3.2 Say why `useLatest` isn't `useEffectEvent` ✅ Done (`range-slider-bound-rule`)
React 19.2's `useEffectEvent` functions may only be called from effects, not from Chart.js
callbacks or DOM handlers, so `useLatest` stays the right tool. One sentence in its doc comment,
so a later "modernise" pass doesn't swap it and break chart clicks. Do it with any change that
touches the file; not worth a change of its own.

## Open questions (Batch N)
- P1.1: warn in CI, or only as an archive-checklist step? **Settled 2026-12-12:** both — a CI step that warns (never fails) and an archive convention.
- P2.2: drop axios now, or wait for the next change that touches client API calls? **Settled 2026-12-12:** now, as its own change.

---

# IDEAS — Batch A · Server runtime

Scope: `BUG_BACKLOG.md` §6 Batch A — rows 1 (`server/app.ts`), 2 (`server/server.ts`),
3 (`server/tmdb.ts`), 69 (`server/bootstrap.ts`). All four are CR/SR/Fix ☑, so these are
improvement ideas, not open bugs. Explored 2026-12-03. The six changes kept by the 2026-12-08
review below are implemented (lint, server tests and targeted e2e pass; archived 2026-12-08, not yet
committed); the ideas they cover are marked ✅ Done. Any other idea would go through
`/opsx:propose` before any code.

```
            ┌──────────── server.ts (entry) ─────────────┐
            │ loadEnvFile · parsePort · listen · shutdown│  ← bootstrap.ts
            └──────────────────────┬─────────────────────┘
                                   ▼
 ┌──────────────────────────── createApp() (app.ts, 760 lines) ───────────────────────────┐
 │ helmet · cors · compression · json · rateLimit                                          │
 │ ┌───────────────┐   ┌──────────────────────────────┐   ┌─────────────────────────────┐ │
 │ │ readiness mw  │──▶│ catalogue routes             │──▶│ in-memory store + op queue  │ │
 │ └───────────────┘   │ GET list/:id · DELETE · POST │   │ load · append · rewrite     │ │
 │                     └──────────────┬───────────────┘   └──────────────┬──────────────┘ │
 │                                    ▼                                  ▼                │
 │                       tmdb.ts (axios, retries)             src/movies.csv ◀── Python   │
 │ static SPA + fallback · JSON 404 · error mw                              tools write too│
 └─────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## Review 2026-12-08: which Batch A changes stay

Single-user, loopback-by-default app, ~2k rows. Checked against the code and the real CSV.

| Change | Verdict | Status | Covers |
|---|---|---|---|
| `split-catalogue-store` | kept | ✅ implemented | P2.2, P3.9 |
| `import-keywords-parity` | kept | ✅ implemented | P1.3 (1276/1989 rows have tags; in-app imports leave them blank) |
| `tmdb-search-and-images` | kept | ✅ implemented | P3.4, poster sizes (P3.10 without a format change) |
| `catalogue-safety-net` | trimmed | ✅ implemented | P1.1, P1.2 + raw download. Dropped P1.4 (0 duplicate / 0 empty ids in the CSV) and P2.7 audit log (nothing reads it) |
| `catalogue-maintenance-ops` | trimmed | ✅ implemented | P3.5, bulk delete. Dropped bulk import (movies are added one at a time) |
| `server-access-control` | trimmed | ✅ implemented | P3.1 Host allowlist only. Dropped P2.5 read-only/token (no multi-user deployment) |
| `cross-process-catalogue-lock` | deleted | — | P3.2: guards a sub-ms gap; a second server on :5000 already fails at boot (`EADDRINUSE`) |
| `live-catalogue-updates` | deleted | — | P2.1, P2.4: SSE + watcher + cache too heavy; refetch on window focus would do if ever needed |
| `server-request-timing` | deleted | — | P3.8: no reported slowness to diagnose |
| `tmdb-client-resilience` | deleted | — | P2.3, P2.6, P3.3, P3.7: search runs on Enter (cache adds little), breaker overkill for one user, a missing key already gets a clear `503` |

Python Batch B P2.7 (Python writes join the audit log) lapses with the audit log.

## P1 — worth doing next (data safety, writer consistency)

### P1.1 Keep a backup before every full rewrite — ✅ Done
*Implemented 2026-12-08 (`catalogue-safety-net`).*
`DELETE` regenerates the whole CSV from parsed memory (`rewriteCsvFile`). That rewrite is lossy
by design: blank header columns are dropped, stray cells past the header are dropped, legacy
`N/A` becomes `''`, and `Language` is lower-cased. The file is the user's only copy (gitignored),
and deletes can't be undone.
- Before the first rewrite in a process (or every rewrite), copy the current file to
  `movies.csv.bak` (or keep a ring of the last N in `src/.backups/`, gitignored).
- Cheap: one `copyFile` inside the queue, before the temp-file write. It goes in the same
  `catch → unlink` path.
- Optional: `GET /api/movies.csv` streams the raw file so the UI can offer "Download backup".

### P1.2 Undo for delete — ✅ Done
*Implemented 2026-12-08 (`catalogue-safety-net`).*
The server already returns the removed row. Add a restore route (`POST /api/movies/restore`
with the row, or an id plus a short-lived server-side "trash" entry). The client could then show
a few seconds of "Deleted X · Undo" in place of the Popconfirm-only flow.
- The trash route is safer than accepting an arbitrary row body: the server keeps the last N
  deleted rows in memory (or in `movies.deleted.csv`) and restore re-appends by id.
- Re-append goes through the same `enqueue` + `reloadIfChanged` + `appendMovieToCsv` path, so it
  gets the duplicate check for free.

### P1.3 Import fills `Keywords/Tags` the way `movie-search.py` does — ✅ Done
*Implemented 2026-12-08 (`import-keywords-parity`).*
The two writers disagree: `movie-search.py:235` writes `"Keywords/Tags": join_names(keywords)`,
but the in-app import leaves that column blank (`app.ts:663`, and
`persistence.test.ts:358` asserts `''`). Rows look different depending on which tool added them.
- Use one TMDB call: `/movie/{id}?append_to_response=credits,keywords`, which the Python save
  already does. That gives the same data and halves the requests (two calls today).
- Map `keywords.keywords[]` through `joinNames()` and write it only when the header has the
  column (append is header-driven, so this works as-is).
- It needs a `catalog-data-format` spec line, plus a Python test that checks both writers
  produce the same keywords cell, like the existing `join_names` parity test.

### P1.4 Detect duplicate `Movie ID` rows at load
`loadCatalogue` rejects duplicate *headers* but not duplicate *ids*. A hand edit, or a Python
append that races the server's fingerprint window, can leave two rows with one id. Then:
- `DELETE` removes only the first `find()` match, so the movie "comes back" after refetch.
- React list keys collide on the client.
- Options: log a warning with the ids at load, have `DELETE` remove every row with that id, and
  have `/api/health` report `duplicateIds: n`. Rows with an empty `Movie ID` are the same kind of
  case, since they can never be deleted.

---

## P2 — clear value, more design needed

### P2.1 Live catalogue updates (SSE)
The Python tools write the CSV while the app is open. Today the UI only notices on the next
`refetch()`. Add `GET /api/events` (Server-Sent Events) that sends `catalogueVersion` whenever it
is bumped. The client refetches, and the ETag makes that a cheap `304` when nothing changed.
- Trigger: an `fs.watch` on the CSV (debounced) runs `reloadForRead()`, plus the existing
  `markWritten`.
- `connect-src 'self'` already allows it. The compression middleware must not buffer the stream
  (flush per event, or exclude the route).

### P2.2 Split `app.ts` into store / routes / hosting — ✅ Done
*Implemented 2026-12-08 (`split-catalogue-store`).*
At 760 lines, `createApp` mixes the CSV store (load, fingerprint, queue, append, rewrite), the
TMDB routes and the static hosting.
```
server/catalogueStore.ts   createCatalogueStore({ csvPath, fsHooks, logger })
                           → { snapshot(), reloadForRead(), enqueue(), append(), rewrite(), drain() }
server/routes/catalogue.ts DELETE / GET list / GET :id
server/routes/tmdb.ts      search / import (needs store + TmdbClient)
server/hosting.ts          static + SPA fallback
server/app.ts              middleware wiring only
```
- The store becomes unit-testable without HTTP, and a future backend swap stays local to it.
- `router.param('id', …)` removes the copied `!id || id.length > 32` check.

### P2.3 Report TMDB readiness in `/api/health`; check the key at boot
The client finds out the key is missing or invalid only when a search returns `503` or `502`.
- `/api/health` → `{ status, movies, tmdb: 'missing' | 'ok' | 'invalid' | 'unknown' }`. The Add
  Movie button can then be disabled with a tooltip that explains why.
- At boot, if a key is set: one `GET /configuration`. On a 401, log "TMDB_API_KEY rejected"
  once. Don't block startup on it.
- *(From `.env.example` P2.2.)* At boot, also print one masked config line, for example
  `HOST=127.0.0.1 PORT=5000 TMDB_API_KEY=set(…a3f9) CLIENT_ORIGIN=default TRUST_PROXY=off`,
  and say which `.env` file was loaded.
- *(From `.env.example` P1.1/P1.4.)* Treat the `.env.example` placeholder value as missing, and
  name a pasted v4 `eyJ…` token as the wrong credential instead of reporting a plain `401`.

### P2.4 Serialize and compress the list once per version
Each `GET /api/movies` that isn't a `304` re-runs `JSON.stringify` and gzip over the whole
catalogue. Cache `{ version, json, gzip }` and send the bytes straight away. This is small for
today's catalogue size, but free once P2.1 makes refetches more frequent.
- Also: use Express's `req.fresh` instead of `if-none-match === etag`. It handles lists
  (`W/"a", W/"b"`) and `*`.

### P2.5 Optional read-only mode / write token
`dev:lan` and a `HOST=0.0.0.0` production deployment expose DELETE and import to the whole
network.
- `READ_ONLY=1`: mutation routes return `403` and `/api/health` reports it, so the UI hides
  Add/Delete. Good for a demo or a family-TV deployment.
- Or `API_TOKEN=…`: mutations require `Authorization: Bearer`. The UI asks once and keeps it in
  sessionStorage.
- This also raises the bar for DNS rebinding (see P3.1).

### P2.6 TMDB v4 bearer token
Support `TMDB_READ_ACCESS_TOKEN` sent as an `Authorization: Bearer` header. Then the credential
never appears in a URL that a proxy, an AV inspection log, or an axios error message could
record. Keep `api_key` as the fallback. `TmdbRequestError` redaction stays as defence in depth.
- *(From `.env.example` P2.3, Batch B P2.5.)* Python's `requests` takes the same header, so both
  sides change together.

### P2.7 Audit log of mutations
Append one JSON line per import or delete (`time, op, id, name, result`) to
`src/movies.audit.log` (gitignored). It answers "where did film X go?", and P1.2's trash could
read from it. Log rotation isn't needed at this scale.

---

## P3 — nice to have / speculative

### P3.1 Host header allowlist (DNS-rebinding guard) — ✅ Done
*Implemented 2026-12-08 (`server-access-control`).*
Under `npm start`, port 5000 serves the SPA *and* the write API on one origin. A rebound domain
pointing at 127.0.0.1 would be same-origin, with no CORS in the way. The 2026-11-04 security
review scored this 3/10 and left it unfixed by decision (`BUG_BACKLOG.md:164`). Reopen only if
LAN or production use grows. The fix is small: reject requests whose `Host` isn't
`localhost`/`127.0.0.1`/`ALLOWED_HOSTS`, mirroring Vite's own host check.

### P3.2 Shared lock file with the Python tools
*Mostly moot since 0.14.0 (no Python writer). What's left: the pid-file "another server is
already serving this catalogue" warning; hand edits/Excel don't take locks anyway.*
`catalogue_io` and the server accept a sub-millisecond gap between the fingerprint check and the
write. A `movies.csv.lock` (O_EXCL create, holder pid, stale-lock timeout) held around each
write, by both sides, would close that gap. The same pid file could warn at boot that "another
server is already serving this catalogue" (the orphaned `tsx watch` gotcha).

### P3.3 TMDB circuit breaker plus a small search cache
- When TMDB is down, every search waits up to 15 s (`TMDB_DEADLINE_MS`). After N consecutive
  failures, fail fast for about 30 s with `503 "TMDB unavailable"`.
- An LRU with a TTL of a few minutes for `/search/*` and `/person/*/movie_credits`, so retyping
  in the Add Movie modal doesn't spend requests.

### P3.4 Better actor search — ✅ Done
*Implemented 2026-12-08 (`tmdb-search-and-images`).*
- Today it takes `results[0]` of `/search/person`. Ambiguous names pick the wrong person. Return
  the top 3 people (name, known_for, profile) and let the modal choose.
- Add search by director (`movie_credits.crew` with `job === 'Director'`).

### P3.5 "Refresh from TMDB" — ✅ Done
*Implemented 2026-12-08 (`catalogue-maintenance-ops`; on demand, no `Last Synced` column).*
Votes, popularity and revenue go stale. Add `POST /api/movies/:id/refresh` (one row) or a
throttled background "refresh oldest N" job that re-fetches and rewrites. It needs a
`Last Synced` column, so it is a data-format change. Batch the work into one rewrite per run.

### P3.6 Bulk operations — ✅ Done (bulk delete only)
*Implemented 2026-12-08 (`catalogue-maintenance-ops`). Bulk import was dropped on review.*
Bulk delete (one rewrite for N ids) and bulk import (a list of TMDB ids, run with limited
concurrency, one queued append batch). Useful together with multi-select in `MovieTable`.

### P3.7 Abort in-flight TMDB work on shutdown
`SHUTDOWN_TIMEOUT_MS` (10 s) is shorter than `TMDB_DEADLINE_MS` (15 s), so a slow import can be
force-exited. Pass a shutdown `AbortSignal` into `tmdb.get()` and answer `503` before the write
is queued, so shutdown never cuts off half-finished work.

### P3.8 Request timing / access log
Add a `Server-Timing` header (stat, reload, tmdb, serialize) plus an opt-in `LOG_REQUESTS=1`
access line. It makes "why is the list slow" answerable without a profiler.

### P3.9 `id → row` index — ✅ Done
*Implemented 2026-12-08 (`split-catalogue-store`).*
Keep a `Map<Movie ID, Movie>` rebuilt on each load or write, used by `GET /:id`, delete,
import's duplicate check and search's `alreadyImported` (the last of these runs
`movies.some(...)` per result, 20 × n). Pairs with P1.4: building the map is where duplicates
show up.

### P3.10 Store `poster_path`, choose the size per view — ✅ Done (sizes only)
*Implemented 2026-12-08 (`tmdb-search-and-images`): the size is chosen per view on the client; the stored `Poster URL` format is unchanged.*
`Poster URL` hardcodes `w500`. Grid thumbnails could use `w185`/`w342`, which saves bandwidth on
mobile. This is a data-format change: keep the full URL for compatibility and derive the size on
the client by rewriting `/w500/`. The drawer's antd `Image` preview should request `original`
(or `w780`) instead of the same `w500` file.

---

## Open questions
- P1.1: one `.bak`, or a ring of N? Before every rewrite, or once per process?
- P1.2: trash in memory only (lost on restart), or a `movies.deleted.csv` file?
- P1.3: should the in-app import also *add* the `Keywords/Tags` column to a file that lacks it?
  (Today append never adds columns.)
- P2.5: read-only flag, token, or both?

---
---

# IDEAS — Batch B · Python CSV writers

Scope: `BUG_BACKLOG.md` §6 Batch B. Rows 4 (`movie-search.py`, 457 lines), 5
(`backfill_posters.py`, 166 lines) and 82 (`catalogue_io.py`, 301 lines). Tests:
`tests/python/test_catalogue_io.py` (43 tests). All three rows are CR/SR/Fix ☑, so these are
improvement ideas, not open bugs. Explored 2026-12-03, reviewed 2026-12-08 (table below).
**Batch B is finished:** P1.5, P1.6 and P3.5 shipped in 0.14.0 (archived 2026-12-08; the test run
and `/code-review` found B219–B226, all fixed). Nothing in this section is open. Idea numbers are
unchanged from the first pass (other sections point at them), so the gaps are the removed ideas;
P1.5 and P1.6 are new. Python-dependent ideas in other sections are marked *moot* where they appear.

**Decided 2026-12-08 (owner):** retire the Tk GUI and the poster backfill; the web app is the
only writer from then on
(the external Tk app included). New imports fill the 12 extra columns the real CSV has.

```
  TODAY                                        AFTER P1.5 + P1.6
  movie-search.py   backfill_posters.py
        │                  │                   (Python tools gone)
        ▼                  ▼
  ┌─────────────────────────────┐
  │ catalogue_io.py             │
  └──────────────┬──────────────┘
                 ▼
          src/movies.csv ◀── server            src/movies.csv ◀── server only
          30 columns         writes 18         30 columns         writes all it can
```

---

## Review 2026-12-08: which Batch B ideas stay

Checked against the code, the real CSV (1989 rows, 30 columns) and what Batch A shipped in 0.13.0.
The web app now does what these tools were for: search by title/actor/director/year, import with
keywords, and **Refresh from TMDB**, which fills blank cells of stored columns.

| Idea | Verdict | Why |
|---|---|---|
| P1.1 testable `movie-search.py` | removed | The script is being retired (P1.5) |
| P1.2 Python backups | removed | No Python rewrites are left after P1.5 |
| P1.3 generalised backfill | removed | Refresh from TMDB already fills blank `Keywords/Tags` (713 rows), `Poster URL` (30), `Release Date` (17) from the UI, with one rewrite and a backup |
| P1.4 "In catalogue" in the Tk list | removed | Tk GUI retired |
| **P1.5 retire the Python tools** | **new, kept** | Owner decision; removes a second implementation of every CSV rule |
| **P1.6 fill the extra columns** | **new, kept** | Owner decision; 12 columns stop at the old rows today |
| P2.1 CLI bulk import | removed | Batch A's review already dropped bulk import: movies are added one at a time |
| P2.2 write through the server | removed | Only made sense with P2.1; it also cites `API_TOKEN`/`READ_ONLY`, which were dropped |
| P2.3 catalogue doctor | removed | The real CSV has 0 duplicate ids, 0 padded ids; the server already normalises `N/A`/`Language` on read |
| P2.4 shared conformance fixtures | removed | One implementation after P1.5: nothing to keep in step |
| P2.5 TMDB request policy | removed | It was about Python's `requests` session |
| P2.6 reproducible, audited deps | removed | No Python dependencies after P1.5. Sections that point here (`requirements`, package-lock P1.2, Batch O P1.3) lose their Python half |
| P2.7 audit log | removed | Lapsed with the audit log (Batch A review) |
| P3.1 faster backfill | removed | Backfill retired |
| P3.2 verify posters | removed | Refresh from TMDB rewrites `Poster URL` for the rows you pick |
| P3.3 Tk search parity | removed | Tk GUI retired |
| P3.4 drop `python-dotenv` | removed | No Python tools left to use it |
| P3.5 `MOVIES_CSV` override | kept, server only | Batch C P1.1 (hermetic e2e), `.env.example` and `.gitignore` all need it |
| P3.6 language list from TMDB | removed | Tk GUI retired |

## P1 — worth doing next

### P1.5 Retire the Python tools — ✅ Done
*Implemented 2026-12-08 (`retire-python-tools`).*
`movie-search.py`, `backfill_posters.py` and `catalogue_io.py` re-implement the server's CSV rules
(header layout, BOM/EOL, formula guard, `join_names`, fingerprint checks, row builder) and need
parity tests to stay equal. The web app covers their jobs now.
- Delete: the three scripts, `tests/python/`, `requirements.txt`, `requirements-dev.txt`,
  `server/__tests__/printImportRow.ts` (it exists only for `WriterParityTests`), and CI's `ruff`
  and `python -m unittest` steps (plus the Python setup step, if nothing else uses it).
- Update: README (tool sections, setup, the column mapping table's "writers"), `CLAUDE.md`
  (Stack test counts, Data, CI, the `catalogue_io.py` block), `features.txt`,
  `BUG_BACKLOG.md` §6 rows 4, 5, 82, and the `catalog-data-format` / `catalog-persistence` specs
  where they name three writers or "another writer (`movie-search.py`…)".
- Keep in the server: reload-if-changed, fingerprints and `CatalogueChangedError`. Hand edits and
  Excel still change the file under it.
- What is lost: the language-filtered scan and saving several results from one listing. If
  either is missed later, add it to the Add Movie modal instead.
- Delete outright, no `legacy/` folder (decided 2026-12-08); git history keeps the scripts.
- Lands after P1.6 (decided 2026-12-08), so the app can fill every column before the tools go.
- Moot afterwards: the whole `requirements.txt` IDEAS section, `.env.example` P2.4 (two `.env`
  parsers), and the Python halves of package-lock P1.2 and Batch O P1.3.

### P1.6 Import and Refresh fill the columns the file already has — ✅ Done
*Implemented 2026-12-08 (`import-extended-columns`); `Date Added` stays local time.*
The real CSV has 30 columns; `buildImportRow` produces 18. The other 12 come from a separate,
richer Tk app outside the repo (`G:\Anaconda 2\Machine Learning\AllEntertainment\movie-search.py`
+ `movie_search/movie_library.py`, read 2026-12-08). `src/movies.csv` is a byte-identical copy of
that app's `movies.csv` (last written 2026-12-01). Rows added by the app leave them blank, and Refresh from TMDB can't fill them
because the fetched row has no such keys.

| Column | Blank rows | TMDB source | Stored format (from the file) |
|---|---|---|---|
| `IMDb ID` | 67 | details `imdb_id` | `tt0076752` |
| `Original Title` | 2 | details `original_title` | text |
| `Overview` | 20 | details `overview` | text |
| `Tagline` | 928 | details `tagline` | text |
| `Collection` | 1361 | details `belongs_to_collection.name` | `James Bond Collection` |
| `Spoken Languages` | 54 | details `spoken_languages[].english_name` | names, `, `-joined |
| `Writer` | 253 | `credits.crew` (writing jobs) | names, `, `-joined |
| `Music Director` | 190 | `credits.crew` (`Original Music Composer`) | names, `, `-joined |
| `Trailer URL` | 647 | `videos` (YouTube, type Trailer) | `https://www.youtube.com/watch?v=…` |
| `Certification` | 284 | `release_dates` | `UA (IN)`, else `PG-13 (US)` |
| `Streaming (IN)` | 428 | `watch/providers` → `IN.flatrate` | provider names, `, `-joined |
| `Date Added` | 1968 | none: the import time | `2026-12-01 19:28` (local) |

- One request still: add `videos,release_dates,watch/providers` to
  `append_to_response=credits,keywords`. A missing or malformed part leaves its columns blank,
  like credits/keywords today.
- No format change and no new rule: append already maps by header name and drops keys the file
  lacks, so a file without these columns (the template) is unaffected, and `mergeRefreshed`
  already keeps a stored value when the fetched one is blank.
- `Date Added` is set on import only; Refresh must never touch it (give `mergeRefreshed` a
  "never overwrite" list, or leave the key out of refreshed rows).
- Many blanks are real ("no collection", "no tagline"), so the blank counts won't reach 0.
- **Exact rules, from `movie_library.py` `new_fields()`** (copy these; test against stored rows):
  - `Overview`: whitespace runs collapsed to one space (one line).
  - `Writer`: crew with job in `Screenplay, Writer, Story, Dialogue, Author, Novel`; names
    de-duplicated in crew order, **first 3**.
  - `Music Director`: crew with job in `Original Music Composer, Music, Music Director,
    Composer`; same de-dupe, first 3.
  - `Spoken Languages`: `english_name`, else `name`, `, `-joined.
  - `Trailer URL`: YouTube videos with a key, sorted type `Trailer` first, then `official`
    first; the first one. `''` if none.
  - `Certification`: release dates for `IN`, else `US`; the first non-blank `certification`,
    trimmed, written `"<cert> (<country>)"`.
  - `Streaming (IN)`: `watch/providers` → `IN` → `flatrate`, then `free`, then `ads`; provider
    names de-duplicated. No rent/buy.
  - `Date Added`: local time, `%Y-%m-%d %H:%M`, on save only.
  - Names in the list columns must still go through `joinNames` (comma → space); the external
    app doesn't do that, and it has no formula guard either.
- **The external app is the source of the legacy `N/A` cells**, and still writes them: a missing
  director, year, runtime, revenue etc. is stored as `N/A`. The server already reads `N/A` as
  blank, so nothing breaks, but new rows from that app keep arriving with them.
- **A brand-new file gets all 30 columns** (decided 2026-12-08), in the real CSV's order, where
  today it gets `CATALOGUE_COLUMNS` + `Keywords/Tags`. `public/movies.template.csv` gains the
  columns too, and the tests that pin the new-file header change with it. `CATALOGUE_COLUMNS`
  itself stays the list of columns the UI reads (the `Movie` type), unless the drawer starts
  showing the new ones.
- Out of scope here: showing any of them in the app (the drawer could show overview, tagline,
  trailer, certification). Batch H P1.1 "The drawer hides data the catalogue has" is that idea.

---

## P3 — nice to have / speculative

### P3.5 `MOVIES_CSV` override — ✅ Done
*Implemented 2026-12-08 (`movies-csv-path`). Batch C P1.1, `.env.example` P3.1 and `.gitignore` P1.2 can build on it.*
Let the server read an optional `MOVIES_CSV` path; today it is fixed to
`process.cwd()/src/movies.csv`. Running against a copy becomes safe and easy.
- *(From `.env.example` P3.1, `.gitignore` P1.2.)* The same variable lets the catalogue live
  outside the repo (a `data/` dir or anywhere), which is also safer than a gitignored file inside
  it. Document it in `.env.example`.
- Batch C P1.1 (hermetic e2e server on a copy of the template) needs it.
- The backups folder (`.backups/` beside the file) and the raw download follow the path for free:
  both derive from `csvPath`.

## Open questions (Batch B)
- **Decided 2026-12-08: the web app is the only writer from now on.** P1.6 is required. The
  external Tk app's `movies.csv` is no longer copied into `src/` (a copy would overwrite the web
  app's adds and deletes). Not carried over, and not planned: its browse lists (Top Rated,
  Hidden Gems…), "Surprise me" and "More like this". Propose them for the Add Movie modal if
  they are missed.
- ~~P1.6: `Date Added` local time or UTC / ISO?~~ Decided 2026-12-08: local time, the form the
  stored rows already use, so the column stays one format.

---
---

# IDEAS — Batch C · Build/lint/test config + bundle check

Scope: `BUG_BACKLOG.md` §6 Batch C. Rows 6 (`vite.config.ts`), 7 (`playwright.config.ts`),
8 (`eslint.config.mjs`) and 72 (`scripts/check-bundle.mjs`). All are CR/SR/Fix ☑ (B68–B78;
B75, the shared dev-proxy rate-limit bucket, was closed as won't-fix). `tsconfig*`,
`package.json` and `ci.yml` belong to Batch O (rows 91–96). They are touched below only where an
idea needs them. Explored 2026-12-03, reviewed 2026-12-08 (table below). **Batch C is finished:**
every kept idea shipped in 0.15.0, and P3.4 (visual regression) moved to `docs/screenshots` P3.1 on
2026-12-09. Nothing in this section is open.
Idea numbers are unchanged from the first pass (other sections point at them), so the gaps are
the removed ideas.

```
  eslint.config.mjs ──▶ npm run lint ─┐
  tsconfig*.json ─────▶ type-check ───┤
  vite.config.ts ─────▶ vite build ───┼──▶ dist/.vite/manifest.json ──▶ check-bundle.mjs
                                      │          (sizes only: 400 kB gzip landing, 500 kB/chunk)
  playwright.config.ts ▶ test:e2e ────┘
        webServer: `npm run dev` on :3000/:5000 → the user's REAL src/movies.csv (locally)
```

---

## Review 2026-12-08: which Batch C ideas stay

**Proposed 2026-12-08** as four OpenSpec changes (land in this order, since 1 and 4 share `playwright.config.ts`/`ci.yml`, and 1 and 2 share `vite.config.ts`):

| Change | Ideas | Status |
|---|---|---|
| `hermetic-e2e-runs` | P1.1, P2.4 | ✅ shipped 0.15.0; open for verification (3 clean runs, timings, green CI) |
| `bundle-composition-guard` | P1.2 (+P3.2), P2.2 | ✅ shipped 0.15.0; open for green CI |
| `lint-codebase-rules` | P1.3 (+P3.5) | ✅ shipped 0.15.0, archived 2026-12-09 |
| `e2e-a11y-and-webkit-smoke` | P2.1, P3.6 | ✅ shipped 0.15.0; open for green CI |

Not proposed: P3.4 (visual regression). It is built on the committed screenshot script (screenshots P1.3), which doesn't exist yet, so it moved to that section as screenshots P3.1 (2026-12-09).

Findings from the proposal spikes, folded into the changes:
- The P1.2 denylist must match component `…/index.js` entries only: landing legitimately holds `antd/es/table/TableMeasureRowContext.js` and `antd/es/modal/locale.js`.
- `chartjs-chart-matrix` is on landing by design (`vendor-charts`).
- First-visit route costs: Movies 155.6, Stats 43.0, drawer 33.7 kB gzip.
- `.ant-select-selection-item` is still valid in antd 6 (multi-select tags), so P1.3 doesn't ban it.
- The P2.1 axe question is settled: hard-fail from day one, with an allowlist tied to B-IDs.
- The P1.1 `E2E_CSV` question is settled: kept, served as a copy.

Checked against the four files, `ci.yml`, `package.json` and a trial run of the type-aware rules.

| Idea | Verdict | Why |
|---|---|---|
| P1.1 Hermetic e2e server | **kept** | `MOVIES_CSV` (0.14.0) and `PORT` (`parsePort`) already exist; only the Vite port/proxy target from env and the Playwright `webServer` are left. Removes a whole CLAUDE.md gotcha. |
| P1.2 Chunk-composition guard | **kept, trimmed** | The real risk (Table/Drawer/Modal back on the Dashboard under 400 kB) is still unguarded. Dropped the duplicate-module check: Rolldown puts each module in exactly one chunk. Absorbs P3.2 and the `message` entry of P1.3. |
| P1.3 Lint the mechanical rules | **kept, revised** | Dropped `react-router-dom` (not installed, so an import already fails type-check) and moved antd `message` to P1.2 (the bundle is what it costs). Added bare `lazy()`, antd-5 class names / `nth-child` in tests, and P3.5's `@media` check. |
| P1.4 Type-aware promise lint | **removed** | Trial run (`projectService`, the three rules): 21 hits in `src`+`server`, **0 real bugs**: `navigate()` (returns `void \| Promise`), `refetch()` (never rejects, by design) and handlers that already `try/catch`. Fixing means `void` on ~20 call sites. Lint time 20 s → 53 s, and `server/__tests__` isn't in a tsconfig the project service finds. |
| P2.1 axe scans in e2e | **kept** | Three contrast bugs (B203/B209/B210) were found by hand. `@axe-core/playwright` 4.x fits. Dropped the `eslint-plugin-jsx-a11y` add-on: its peer range stops at ESLint 9 (repo is on 10). |
| P2.2 Budget ratchet + route budgets + summary | **kept, trimmed** | Kept route budgets (Movies P3.6 points at them) and the `$GITHUB_STEP_SUMMARY` table. Dropped the 5 kB ratchet: normal feature growth would force a baseline bump in most PRs, and P1.2 covers the regression that matters. |
| P2.3 Cross-browser smoke | **narrowed, moved to P3.6** | The user's desktop browser is Chromium; Firefox's chunk-retry behaviour is "may", so a test can't pin it. The realistic non-Chromium client is a phone on `dev:lan` → one WebKit mobile smoke. |
| P2.4 Faster e2e | **kept** | `trace` never fires locally (`retries: 0` + `on-first-retry`). `fullyParallel: true` parallelises within one file, so it doesn't strictly need the e2e-section spec split. Dropped CI sharding (161 tests, no need). |
| P2.5 Vite dev ergonomics | **removed** | No observed problem: Vite's dep scan crawls lazy routes too and `antd` is pre-bundled as one barrel, so mid-run re-optimise reloads aren't happening. `preview` is unused (`npm start` serves the build). |
| P3.1 Hidden sourcemaps | **removed** | Single-user local app: the only console is the developer's, who has the source. |
| P3.2 Bundle report artifact | **merged into P1.2** | A `--list <chunk>` flag on `check-bundle` answers "what's in vendor-antd-shell?" locally; no CI artifact needed. |
| P3.3 Derive `ANTD_EVERY_ROUTE` | **removed** | The costly direction (a non-every-route component added to the list) lands on the landing closure and P1.2's denylist catches it. The stale direction (a page stops using `Card`) costs a few kB. |
| P3.4 Visual regression | **kept, moved to screenshots P3.1** | Screenshots P3.1 had been merged into it; it now lives there. Caveat stays: baselines must be generated on Linux (CI or Docker), not on the Windows dev box. |
| P3.5 No `@media` rule | **merged into P1.3** | Same theme (mechanical rule → `npm run lint`). |

---

## P1 — worth doing next

### P1.1 Hermetic e2e server: own ports, own CSV copy — ✅ Done
*Done in 0.15.0 (`hermetic-e2e-runs`); the change stays open for its last verification tasks (three clean full runs in a row, timings, green CI).*
Locally, `webServer` runs `npm run dev` with `reuseExistingServer`. So e2e tests whatever holds
:3000/:5000, which may be an orphaned `tsx watch` or another project. It also reads the user's
**real** catalogue: the write guard in `tests/helpers.ts` exists only because of that. CLAUDE.md
spends a whole "Known gotchas" entry on this, plus the `playwright.tmp.config.ts` workaround.
- `webServer` (an array: API then web) starts `tsx server/server.ts` with `PORT=5100` and
  `MOVIES_CSV=<temp copy of public/movies.template.csv>` (copied by a `globalSetup`), and
  `vite --port 3100 --strictPort` with the proxy target from env. `reuseExistingServer: false`
  always. `baseURL` → `http://localhost:3100`.
- Already there: `MOVIES_CSV` (0.14.0) and `PORT` (`parsePort`). Left to do: `vite.config.ts`
  reads its port and `/api` proxy target from env (defaults unchanged: 3000 → `127.0.0.1:5000`;
  pairs with Batch O's `VITE_PORT`/`API_PORT`).
- Optional `E2E_CSV=<path>` runs on a temp **copy** of another file (e.g. the real catalogue)
  for the extra coverage 1,989 rows give; the original is never served.
- Result: the same dataset locally and in CI, no port clash with `npm run dev`, no orphan
  confusion, and the real CSV out of reach even if a guard is ever bypassed. Keep the guard
  anyway (defence in depth). Then shorten the CLAUDE.md gotcha and drop the
  `playwright.tmp.config.ts` recipe.
- CI's "Seed CSV fixture" step becomes unnecessary.

### P1.2 Chunk-composition guard, not just sizes — ✅ Done
*Done in 0.15.0 (`bundle-composition-guard`); the change stays open for its last verification tasks (green CI).*
`check-bundle` checks sizes only, and there is about 68 kB of headroom (landing ≈ 332 kB vs
400 kB budget). A regression that pulls `Table`/`Drawer`/`Modal`/`Slider` back onto the
Dashboard could stay under budget and pass. That is exactly the "don't go back to one
`vendor-antd`" rule in CLAUDE.md, which nothing enforces.
- A tiny Vite plugin (`generateBundle`) writes `dist/.vite/chunks.json` (chunk file → module
  ids, from each output chunk's `moduleIds`; **verify** Rolldown exposes it like Rollup).
  `check-bundle` then asserts:
  - the landing closure contains **none** of a denylist: `antd/es/(table|drawer|modal|slider|
    segmented|popconfirm|message|notification)`, `chartjs-chart-matrix`, `MovieDrawer`,
    `AddMovieModal`, `FiltersDrawer` (antd `message` added ~9 kB gzip to landing once, which
    is why the app uses `Alert`; a lint rule can't see which files are on landing, this can);
  - the named chunks exist (`vendor-react`, `vendor-charts`, `vendor-antd-core`,
    `vendor-antd-shell`);
  - the static-import graph has no cycle (react ← core ← shell ← index). This part needs only
    the manifest's `imports`, no plugin.
- `check-bundle --list <chunk>` prints a chunk's modules (was P3.2).
- It turns the comment block in `vite.config.ts` into a test. A failure message names the
  module and the chunk, and points at `ANTD_EVERY_ROUTE`.

### P1.3 Lint the mechanical CLAUDE.md rules — ✅ Done
*Done in 0.15.0 (`lint-codebase-rules`, archived 2026-12-09).*
CLAUDE.md lists many "never do X" rules that only a reviewer catches. The mechanical ones are
cheap ESLint `no-restricted-imports` / `no-restricted-syntax` / `no-restricted-globals` entries
(none fires today: checked 2026-12-08):
- `src/`: `List` from `antd` (deprecated in v6, removed in v7; the app uses `.plain-list`).
- `src/`: a `navigate(…, { state: { presetFilters } })` outside `DrilldownContext.tsx` → use
  `useDrillDown()`.
- `src/`: `lazy`/`React.lazy` outside `retryableLazy.ts` → use `retryableLazy()` (a bare lazy
  route never retries a failed chunk).
- `src/`: `.split(',')` outside `statsHelpers.ts` → use `splitNames()`.
- `server/`: `axios.isAxiosError` outside `tmdb.ts` (use `tmdbErrorStatus`), global `fetch`
  (the axios-not-undici rule), and `console.*`/`logger.*` called with a bare `err`/`error`
  identifier instead of `describeError(err)` (a heuristic, but it matches how the code names
  errors).
- `tests/`: string literals containing `nth-child` (use `columnCells`) or antd-5 class names
  (`.ant-tabs-tabpane`, `.ant-tabs-content-holder`, `.ant-select-selector`,
  `.ant-select-selection-item`), which antd 6 renamed.
- CSS (was P3.5): a ~10-line `scripts/check-no-media.mjs` failing on `@media` in `src/**/*.css`,
  chained into `npm run lint`, so the `Grid.useBreakpoint()`-only rule is enforced. (`index.css`
  is the only CSS file today.)
Each entry carries its CLAUDE.md reason as the message, so the docs and the enforcement live in
one place.

---

## P2 — clear value, more design needed

### P2.1 Automated accessibility checks in e2e — ✅ Done
*Done in 0.15.0 (`e2e-a11y-and-webkit-smoke`); the change stays open for its last verification tasks (green CI).*
Contrast bugs were found by hand three times (B203, B209, B210), and the accessible-ui spec is
large. Add `@axe-core/playwright` scans of Dashboard / Movies (table + grid + drawer open) /
Stats (each tab) in both themes. Assert no serious/critical violations, with a short
reviewed allowlist for antd internals. It is one helper in `tests/helpers.ts` plus a small spec.
- Canvas charts are opaque to axe; that's fine, their text is already asserted via `fillText`.
- (`eslint-plugin-jsx-a11y` was dropped: its peer range ends at ESLint 9.)

### P2.2 Route budgets + CI summary — ✅ Done
*Done in 0.15.0 (`bundle-composition-guard`); the change stays open for its last verification tasks (green CI).*
- **Route budgets:** for each `dynamicImports` entry (Movies, Stats, the drawer), sum its static
  closure *minus* what landing already loaded, and budget it ("Movies route costs 140 kB on
  first visit"). Movies P3.6 (lazy Add Movie modal) would be measured by this.
- **Summary:** write the table as markdown to `$GITHUB_STEP_SUMMARY`, so sizes are visible on
  every CI run without reading logs.
- (A per-PR growth ratchet was dropped: it would need a baseline bump in most feature PRs.)

### P2.4 Faster, more debuggable e2e — ✅ Done
*Done in 0.15.0 (`hermetic-e2e-runs`); the change stays open for its last verification tasks (three clean full runs in a row, timings, green CI).*
- `trace: 'on-first-retry'` with `retries: 0` locally means a local failure **never** has a
  trace. Use `retain-on-failure` locally and keep `on-first-retry` in CI. One-line change.
- `fullyParallel: true` with `workers: 2–4`: every mutation is `page.route`-mocked and each test
  has its own context/sessionStorage, so tests can run in parallel even inside the one
  `app.spec.ts` (splitting the file, e2e P1.1, helps readability but isn't required for this).
  Best after P1.1, so the parallel load hits a server only e2e uses. Watch for tests that
  depend on order or on a warm Vite cache.

---

## P3 — nice to have / speculative

### P3.4 Visual regression for charts and themes — moved
*Moved to `docs/screenshots` P3.1 (2026-12-09): it is built on that section's capture script.*

### P3.6 WebKit mobile smoke (was P2.3) — ✅ Done
*Done in 0.15.0 (`e2e-a11y-and-webkit-smoke`); the change stays open for its last verification tasks (green CI).*
The suite runs on Chromium only. The likeliest non-Chromium client is a phone (iOS Safari)
reaching `npm run dev:lan`. Add one `webkit` project with an iPhone device profile running a
`@smoke` subset: load each page, BottomNav navigation, open the drawer, filter, switch theme.
Full suite stays Chromium-only; CI installs `webkit` only for that project. Firefox is left
out: its chunk-retry behaviour (B192/B201) is "may cache", so a test couldn't pin it.

## Open questions (Batch C)
- ~~P1.1: does a hermetic server justify adding the `MOVIES_CSV` env override now (also Batch B
  P3.5), or should Playwright copy the template over `src/movies.csv` in a temp checkout?~~
  Settled 2026-12-08: `MOVIES_CSV` shipped in 0.14.0 (`movies-csv-path`); P1.1 uses it.
- ~~P1.4: are the lint-time cost and possible antd-typing noise acceptable for type-aware rules?~~
  Settled 2026-12-08: no, idea removed (21 hits, 0 bugs, 2.5× lint time).
- ~~P1.1: keep a way to run e2e against the real catalogue locally (`E2E_CSV` on a copy), or
  template only?~~ Settled 2026-12-08: kept, as a copy (`hermetic-e2e-runs`).
- ~~P2.1: hard-fail on axe violations from day one, or report-only until the baseline is clean?~~
  Settled 2026-12-08: hard-fail, allowlist tied to B-IDs (`e2e-a11y-and-webkit-smoke`).

---
---

# IDEAS — Batch D · App shell

Scope: `BUG_BACKLOG.md` §6 Batch D, rows 9–16: `src/main.tsx`, `src/App.tsx`,
`src/components/{Sidebar,TopBar,BottomNav,ErrorBoundary,LoadingError,ScrollToTop}.tsx` (724
lines). All are CR/SR/Fix ☑ (B94–B101, `fix-app-shell-review`). Explored 2026-12-03, reviewed
2026-12-09 (table below). **Batch D is finished:** every kept idea shipped in 0.16.0
(`shell-theme-contrast`, `sidebar-nav-links`, `reduced-motion`, `tmdb-attribution`, all archived
2026-12-09). Nothing in this section is open. The diagram shows the shell as it was before 0.16.0.
Idea numbers are unchanged from the first pass (other sections point at them), so the gaps are the
removed ideas.

```
 main.tsx ── ErrorBoundary (outer: OUTSIDE theme/ConfigProvider, reload on Try Again)
   └─ App ── Router ── ThemeProvider ── MoviesProvider ── ScrollToTop
                                           └─ AppContent ── ConfigProvider (tokens: hex literals)
                                                ├─ Sidebar (sm+)  antd Menu in <nav>
                                                ├─ TopBar         count Badge · refresh status · template · theme
                                                ├─ Content (<main>) ── ErrorBoundary(key=pathname, resetKey) ── Suspense ── Routes
                                                └─ BottomNav (<sm)
```

---

## Review 2026-12-09: which Batch D ideas stay

**Proposed 2026-12-09** as four OpenSpec changes (independent; any order):

| Change | Ideas |
|---|---|
| `shell-theme-contrast` (✅ archived 2026-12-09) | P1.1, P1.2, P2.3 |
| `sidebar-nav-links` (✅ archived 2026-12-09) | P2.1 |
| `reduced-motion` (✅ archived 2026-12-09) | P2.4 |
| `tmdb-attribution` (✅ archived 2026-12-09) | P3.6 |

Checked against the code as of 0.15.0. The app is single-user and served from the same machine
(or a phone on the LAN via `dev:lan`), so ideas about network latency, bug reports from other
people or multi-device use don't apply. Contrast figures were computed from the code's colours.

| Idea | Verdict | Why |
|---|---|---|
| P1.1 Outer error view in dark mode | **kept, confirmed** | antd's default heading colour `rgba(0,0,0,.88)` on the `#0d0d1a` page is **1.08:1**. Settled the open question: an antd-free fallback. |
| P1.2 Count badge contrast (light) | **kept, confirmed** | `#818cf8` on the badge is **2.57:1** on light; `var(--accent-text)` gives 5.42:1. The axe scans don't catch it: the translucent background makes axe report it as *incomplete*, and only violations fail. A bug, not an idea: log it as a B-ID. |
| P1.3 Stale-deploy auto-reload | **removed** | Needs a rebuild (`npm start`) while a tab is open, and the error view already offers "Reload page". Only the message is misleading ("Check your connection"); that wording tweak can ride along with P1.1. |
| P1.4 Errors outside render | **removed** | Batch C's trial found 0 real floating promises; handlers already `try/catch` and `refetch()` never rejects. "Copy error details" is for bug reports from other users; the one user has the console. |
| P2.1 Sidebar plain links | **kept** | Real ARIA misuse (`role="menu"` for site nav). `Menu` is used only by the Sidebar (and inside antd Table's filter dropdown, Movies route), and its 37 modules (`antd/es/menu`, `@rc-component/menu`) sit in `vendor-antd-shell` on the landing route: about 23 kB gzip as source, likely 10–15 kB minified. |
| P2.2 Prefetch route chunks | **removed** | The server is on the same machine or LAN; a chunk arrives in milliseconds. It would add a failure path for no visible gain. |
| P2.3 One source for theme colours | **kept, trimmed** | Colour drift between `App.tsx`, `index.css` and `index.html` produced B203/B209/B210/B230 and P1.2. Kept the token module + drift test; dropped the antd `cssVar` alternative. |
| P2.4 Honour reduced motion | **kept, revised** | Needed by screenshots P1.1 and simplifies the axe helper's animation wait. Revised to avoid an `@media` exception: a `matchMedia` listener sets `data-motion="reduce"` on `<html>` and CSS keys off the attribute, so `check-no-media` stays absolute. |
| P2.5 Remember sidebar collapse | **removed** | Three nav items; nobody has asked for it, and it adds stored state with md-crossing rules. |
| P2.6 Skip link + loader status | **removed** | antd `Content` renders `<main>` and the Sidebar is a `<nav>`, so landmarks already satisfy WCAG 2.4.1. `PageLoader` shows for milliseconds on a local server. |
| P2.7 Mobile logotype + "More" menu | **removed** | Every page has its own `PageTitle`, so phones aren't missing identity. The TopBar holds two icon buttons; the catalogue download went to the Movies toolbar, so there is no growing row to tidy. |
| P2.8 Live / connection indicator | **removed** | Depended on `live-catalogue-updates`, deleted in the Batch A review. |
| P3.1 Data router | **removed** | The hand-built pieces are tested and stable; migrating touches `?tab=` sync, PageTitle focus and drill-down state for no user-visible gain. Settled the open question: leave them. |
| P3.2 Command palette | **removed** | Three pages and an always-visible search; nothing to jump to that one click doesn't reach. |
| P3.3 PWA | **removed** | The app needs its local server to do anything; offline caching of a loopback app has no use. |
| P3.4 Page-shaped skeletons | **removed** | The skeleton shows only on the first load from a local server, briefly. |
| P3.5 Safe-area handling | **removed** | Without `viewport-fit=cover` Safari keeps content out of the unsafe area itself, so the `env()` padding is a harmless no-op (falls back to 0); going edge-to-edge buys nothing for a browser-tab app. |
| P3.6 About / diagnostics panel | **trimmed to TMDB attribution** | Diagnostics and "What's new" serve other users or a release process the app doesn't have. The TMDB notice stays: TMDB's terms ask apps using its API to credit it, and today only the README does. |

---

## P1 — worth doing next

### P1.1 The outer error view is unreadable in dark mode
*✅ Done: `shell-theme-contrast`, archived 2026-12-09.*
**Confirmed 2026-12-09** (by the colours, not in a browser): the outermost `ErrorBoundary`
(`main.tsx`) sits **outside** `ThemeProvider`/`ConfigProvider`, so its antd `Result` renders with
antd's default *light* tokens: heading `rgba(0,0,0,.88)`. `theme-init.js` + `index.html` paint the
page `#0d0d1a`, so the heading is about **1.08:1**, exactly when the app has crashed and the user
needs to read "Try Again".
- Fix (decided 2026-12-09): a plain-HTML fallback for the outer boundary, styled with the CSS
  variables (`--text-primary`, `--export-bg`, `--accent-text`), no antd. It must work even when
  the crash is *in* antd or the ConfigProvider. The route boundary inside the ConfigProvider is
  unaffected and keeps its `Result`.
- Ride-along: the chunk-load message says "Check your connection", but the likelier cause on a
  local server is a rebuild while the tab was open. Say "The app may have been updated — reload
  the page" and make "Reload page" the primary button for a `ChunkLoadError` (was P1.3).
- Test: nothing above the router fails on demand today (ThemeContext even catches a throwing
  `localStorage`), and the unit tests have no DOM. Check it once by hand (a temporary throw in
  `App`, dark and light) rather than adding a permanent crash hook for one view.

### P1.2 Catalogue count badge contrast on the light theme
*✅ Done: `shell-theme-contrast`, archived 2026-12-09.*
**Confirmed 2026-12-09:** `TopBar`'s count `Badge` uses `color: '#818cf8'` on
`rgba(129,140,248,0.15)` in both themes: **2.57:1** on the light theme. `var(--accent-text)`
(`#4f46e5` on light) gives 5.42:1, like BottomNav and the tabs (B203/B209/B210).
- The axe scans pass today because axe can't resolve a translucent background and files the
  check under *incomplete*; `expectNoA11yViolations` only fails on violations.
- Log as the next B-ID and fix it with the variable (the border rgba too). `Sidebar`'s `ACCENT`
  on the "Dash" logotype is exempt (logo text), but moves to the tokens in P2.3.

---

## P2 — clear value, more design needed

### P2.1 Sidebar: plain nav links instead of antd `Menu`
*✅ Done: `sidebar-nav-links`, archived 2026-12-09 (landing −5.6 kB gzip).*
`Menu` renders `role="menu"` / `menuitem` around `<Link>`s. The ARIA menu pattern is for app
command menus (arrow-key navigation, "menu" announcements), not site navigation, and it nests a
link inside a menuitem. BottomNav already does it right with plain `<Link aria-current>`s in a
`<nav>`.
- Replace it with a styled `<ul>` of links (collapsed: icon + `Tooltip` and an `aria-label`).
  Selected/hover colours come from `--accent-text`, so the `Menu` tokens in `App.tsx` go too.
- Bundle: the app uses `Menu` only here (antd Table's filter dropdown uses it on Movies). Drop `menu` from `ANTD_EVERY_ROUTE` (`vite.config.ts`) and
  add `antd/es/menu/index.js` to `LANDING_DENYLIST` so it can't come back unnoticed. Expect
  roughly 10–15 kB gzip off `vendor-antd-shell` (37 modules today); record the real figure from
  `check:bundle`.
- e2e: nav links are already found by role and `exact` name, so tests should hold; re-run the
  a11y scans (the `menu` role disappears from the tree).

### P2.3 One source for theme colours
*✅ Done: `shell-theme-contrast`, archived 2026-12-09.*
The same colours are spelled out in `App.tsx` (`#818cf8`, `#4f46e5`, `#0d0d1a`, `#1a1030`,
`#2d1b69`, `#dc2626`, the B230 text colours, Menu rgba), `Sidebar.tsx` (`ACCENT`), `TopBar.tsx`
(badge rgba), `index.css` vars, the `index.html` inline style and `theme-init.js`'s defaults.
Five contrast bugs (B203, B209, B210, B230, P1.2) came from one copy being fixed and another not.
- Add `src/theme/tokens.ts` (per-theme palette) feeding the `ConfigProvider` tokens and the
  inline-style call sites.
- A unit test (`tests/unit/`) reads `index.css` and `index.html` as text and asserts their values
  equal the tokens (CSS and HTML can't import TS). Optionally also checks each text/background
  pair's contrast ≥ 4.5:1, which would have caught P1.2 where axe can't.
- Other sections point here for their hexes: Dashboard stat-card accents (F), Movies views (G/H),
  chart wrappers (J), favicon P2.1.

### P2.4 Honour `prefers-reduced-motion`
*✅ Done: `reduced-motion`, archived 2026-12-09.*
The app and antd ignore it (CLAUDE.md), so the a11y helper waits for animations and two README
screenshots were captured mid-animation (screenshots P1.1). The shell is the place to fix it:
- One `useReducedMotion()` hook (a `matchMedia('(prefers-reduced-motion: reduce)')` listener,
  render-safe like ThemeContext's OS listener).
- `ConfigProvider theme.token.motion = !reduced` turns antd's animations off;
  `ChartJS.defaults.animation = reduced ? false : …` turns chart animations off; Overview's
  count-up shows the final number at once.
- CSS without `@media`: the hook sets `data-motion="reduce"` on `<html>`, and `index.css` keys
  `.lift-on-hover` (and any future transition) off `html[data-motion='reduce']`. The
  `check-no-media` rule then needs no exception.
- Afterwards the screenshot script and the e2e can emulate `reducedMotion: 'reduce'` instead of
  waiting animations out (screenshots P1.1, the `expectNoA11yViolations` wait).

---

## P3 — nice to have / speculative

### P3.6 TMDB attribution in the app (trimmed from "About / diagnostics panel")
*✅ Done: `tmdb-attribution`, archived 2026-12-09 (the Add Movie dialog footer only).*
The app shows TMDB posters, data and search results, but only the README carries TMDB's
required notice ("This product uses the TMDB API but is not endorsed or certified by TMDB", with
the TMDB logo). Show it where TMDB data enters: a small footer line in the Add Movie modal, and
optionally under the Sidebar (desktop) — not a whole About panel.
- Dropped on review 2026-12-09: version/build/health diagnostics and the "What's new" view
  (from `features.txt` P3.1). They serve other users or a release process the app doesn't have.

## Open questions (Batch D)
- ~~P1.1: antd-free fallback for the outer boundary, or a minimal ConfigProvider?~~ Settled
  2026-12-09: antd-free (the crash may be in antd).
- ~~P1.3: auto-reload once, or always ask with a "New version available" prompt?~~ Moot: P1.3
  removed; only its wording fix survives, inside P1.1.
- ~~P3.1: spike the data-router migration, or leave the hand-built pieces?~~ Settled 2026-12-09:
  leave them (P3.1 removed).
- ~~P3.6: footer in the Add Movie modal only, or also a permanent line under the Sidebar?~~ Settled
  2026-12-09: the Add Movie footer only (`tmdb-attribution`), where TMDB data enters the app.

---
---

# IDEAS — Batch E · Contexts + hooks

Scope: `BUG_BACKLOG.md` §6 Batch E, rows 17–22: `src/contexts/{MoviesContext,ThemeContext,
DrilldownContext}.tsx`, `src/hooks/{useMovies,useDebounce,usePersistedFilters}.ts`. All are
CR/SR/Fix ☑ (B102–B107, `fix-contexts-hooks-review`). Explored 2026-12-03, reviewed 2026-12-09
(table below). **Batch E is finished:** every kept idea shipped in 0.17.0 (`catalogue-load-resilience`,
`filters-in-url`, `movie-numbers-layer` archived 2026-12-09; `theme-system-choice` archived
2026-12-10). Nothing in this section is open. The diagram shows the code as it was before 0.17.0. Idea numbers are
unchanged from the first pass (other sections point at them), so the gaps are the removed ideas.

```
 MoviesContext ── GET /api/movies ──▶ normalizeMovie ──▶ movies (strings only)
   state: loading (first) · refreshing · error · refreshError · refetch()→Promise
        │ every page re-parses numbers (parseVote, Number(Runtime)…) from strings
        ▼
 Dashboard · Movies · Stats ── useDrillDown() ── navigate('/movies', state.presetFilters)
                                                     │  (not in the URL: can't bookmark)
                                                     ▼
                              usePersistedFilters ── sessionStorage (per tab)
 ThemeContext ── saved choice | OS ── data-theme   (theme-init.js repeats the rule by hand)
```

---

## Review 2026-12-09: which Batch E ideas stay

**Proposed 2026-12-09** as four OpenSpec changes (independent; `movie-numbers-layer` and
`filters-in-url` both touch `Movies.tsx`, so whichever lands second rebases):

| Change | Ideas |
|---|---|
| `catalogue-load-resilience` (✅ archived 2026-12-09) | P1.1, P1.2, P2.4, P2.6 (load-decision tests), P3.5 |
| `theme-system-choice` (✅ archived 2026-12-10) | P2.5, P2.6 (theme-parity test) |
| `movie-numbers-layer` (✅ archived 2026-12-09) | P2.2 |
| `filters-in-url` (✅ archived 2026-12-09) | P2.1 (the URL always reflects the filters) |

Checked against the code as of 0.16.0. Same frame as the Batch D review: one user, server on the
same machine (or a phone on the LAN via `dev:lan`), catalogue about 2,000 rows / 1.6 MB. Batch A's
`live-catalogue-updates` (SSE) was deleted on review 2026-12-08, so ideas that leaned on it were
re-judged without it.

| Idea | Verdict | Why |
|---|---|---|
| P1.1 Load errors that say what to do | **kept, merged with P1.2** | Both rewrite the same `.catch` in `MoviesContext`. Proxy failures are an empty-body `502` (P1.2), so today's text is axios's "Request failed with status code 502". Also applies to `refreshError`: `tsx watch` restarting the server after a server edit makes the next add/delete refetch hit the same `502`. |
| P1.2 Dev-race retry never fires | **kept, confirmed** | Ran Vite alone (`API_PORT` → a closed port) and requested `/api/movies`: **`502 Bad Gateway`, `text/plain`, empty body** (`http proxy error … ECONNREFUSED`). The retry is gated on `503`, so it never runs for the case it was written for. |
| P1.3 Skip rebuild when nothing changed | **removed (ETag part moved to P2.4)** | Its main trigger was the SSE ping, now gone. The remaining refetches follow an add/delete/refresh, where the data *did* change. Structural sharing by `Movie ID` saves a re-render of ~2,000 rows that already finishes in a frame or two. The ETag check is only worth it for the focus refresh, so it lives there. |
| P2.1 Filters in the URL | **kept** | Not for sharing (single user) but for bookmarks and reloads of a drill-down ("Dramas 2010–2015 rated 7+") and real Back/Forward over filter changes. Many other sections build on it (F P2.4, G P2.1, H P2.1, I1). Also replaces P3.3 (a bookmark *is* a saved view). Open question below still stands. |
| P2.2 Parsed-numbers layer | **kept, confirmed** | Counted about 48 `Number(…)`/`parseFloat(…)` calls on Runtime/Revenue/Budget/Year/Vote/Popularity across 12 files (`MovieCardGrid` 14, `RuntimeTab` 8, `MovieTable` 6…). The unknown-value rules (vote 0, runtime 0, revenue ≤ 0) are re-applied at each. Batch K and H P1.2 point here. |
| P2.3 Optimistic mutations | **removed** | The refetch after a delete/import is a local request; the row disappears a fraction of a second later. Patching state by hand adds a second code path for add, delete, bulk delete, refresh and undo that must agree with the server, for no visible gain. |
| P2.4 Refresh when the tab comes back | **kept, trimmed** | Without SSE it's the only way a long-open tab sees a hand edit or an Excel save of the CSV (which CLAUDE.md says still happens). The Batch A review already named it ("refetch on window focus would do if ever needed"). Takes P1.3's ETag check so an unchanged catalogue costs nothing. |
| P2.5 Theme "System" option + tab sync | **kept, trimmed** | Real gap: after the first toggle there is no way back to following the OS short of clearing site data. `theme-init.js` needs no change (no key = system already). `storage`-event sync is a few lines. Dropped `<meta name="theme-color">` (the page has none today; phone browser chrome colour is cosmetic). |
| P2.6 Unit-test the state machines | **kept, trimmed** | `moviesLoadReducer` is extracted *as part of* P1.1/P1.2 (that change rewrites the logic anyway; test it there). The theme-parity test (`theme-init.js` in `node:vm` vs `resolveTheme`) stays on its own: it turns "keep all three in sync" into a check, and P2.5 touches that rule. |
| P3.1 "Back to where you came from" | **removed** | A drill-down is a push navigation, so browser Back already returns to the chart and `?tab=` restores the tab. (Back does lose Stats' year range, which is component state; that's Batch I1 P2.4's job, not a breadcrumb's.) |
| P3.2 Additive drill-down | **removed** | Modifier-click on a canvas is undiscoverable, and the one example (keep a search while drilling a genre) is two clicks today. |
| P3.3 Saved views | **removed** | With P2.1 a browser bookmark is a saved view; a second store and dropdown adds nothing. |
| P3.4 `useDeferredValue` | **removed** | Search over ~2,000 rows uses the per-row fold cache and the 300 ms debounce feels fine; the debounced value also drives the page-1 reset (`filtersKey`) and the export file name, which deferral would change. No measured problem to solve. |
| P3.5 Small tidy-ups | **kept, trimmed** | Only `App.tsx` imports `useMoviesContext`; six files use `useMovies`. One name, ride-along with any Batch E change. Dropped the data/actions context split (no consumer suffers from it). |

---

## P1 — worth doing next

### P1.1 Load errors that say what to do (with P1.2: retry proxy failures) — ✅ Done
*✅ Done: implemented in `catalogue-load-resilience`, archived 2026-12-09 (0.17.0).*
**Confirmed 2026-12-09** (see P1.2). The first-load error shows `serverErrorMessage(err) ??
err.message`. When Express isn't running, that is axios's generic "Request failed with status
code 502" or "Network Error": it doesn't tell the user the API server is down. One change to the
`MoviesContext` `.catch`, covering P1.1 and P1.2:
- Classify the failure: *unreachable* (no response, or `502`/`504`, or `500` with an empty body —
  Vite's proxy answers `502` with an empty `text/plain` body), *server error* (any status with
  `{ error }` → the server's text, today's behaviour), *bad response* (non-array `200` → today's
  "Unexpected response from the server").
- First load, *unreachable* or `503`: keep the skeleton and retry with a short backoff (about
  0.5 s, 1 s, 2 s, 4 s; ~7 s total) instead of one `503` retry. A server error with a body still
  fails at once.
- Then show "Can't reach the catalogue server. Is it running? (`npm run dev` / `npm start`)".
  The same wording for a `refreshError` (a `tsx watch` restart mid-refetch), without the retries.
- Keep the kind in state (not just a string), so `LoadingError` and TopBar can choose wording.
- Extract the transitions as a pure `moviesLoadReducer(state, event)` (first load, retry, refresh
  error, settle) and unit-test it with `node:test` (was half of P2.6).
- Independent of Batch N P2.2 (drop axios); whichever lands second adapts the classifier. *(Both done: `client-fetch-api` (0.25.0) moved `classifyLoadError` onto `ApiRequestError`.)*

### P1.2 The dev-race retry never fires — ✅ Done
*✅ Done: implemented in `catalogue-load-resilience`, archived 2026-12-09 (0.17.0).*
*Merged into P1.1.* **Confirmed 2026-12-09:** with Vite up and Express down, `/api/movies`
returns `502 Bad Gateway` with an empty body (Vite logs `http proxy error … ECONNREFUSED`), not
`503`, so the `503`-only retry never runs and `npm run dev` can open on a load error.

---

## P2 — clear value, more design needed

### P2.1 Filters in the URL (bookmarkable drill-downs) — ✅ Done
*✅ Done: implemented in `filters-in-url`, archived 2026-12-09 (0.17.0). `src/utils/filterUrl.ts` encodes the filters.*
Drill-downs travel in `location.state`, and the Movies filters live in `sessionStorage`. A
filtered view can't be bookmarked ("Dramas 2010–2015 rated 7+"), and Back/Forward don't step
through filter changes.
- Make the URL the source of truth when it has filter params (`/movies?genre=Drama&year=2010-2015
  &vote=7-10`), and fall back to sessionStorage otherwise. Write it with `replace` on edits (no
  history spam) and `push` for drill-downs. `sanitizeFilters` already validates untrusted input.
- `useDrillDown` then just builds a URL, and Stats' scope intersection stays as it is.
- It must keep the "Filter Persistence" suite's reset behaviour: a new tab without params still
  starts clean.
- Saved views (was P3.3) are browser bookmarks of these URLs; Batch G P3.2's presets were dropped
  on review for that reason.

### P2.2 A parsed-numbers layer, computed once — ✅ Done
*✅ Done: implemented in `movie-numbers-layer`, archived 2026-12-09 (0.17.0).*
`normalizeMovie` guarantees strings. Every view then parses the same fields again: about 48
`Number(…)`/`parseFloat(…)` calls across 12 files (counted 2026-12-09; `MovieCardGrid` 14,
`RuntimeTab` 8, `MovieTable` 6). The "vote 0 = unrated / runtime 0 = unknown / revenue ≤ 0 =
unknown" rules are applied at each call site.
- Add a `movieNumbers(movie)` → `{ year, vote, voteCount, runtime, revenue, budget, releaseTime }`
  helper (`null` = unknown), cached per row object in a `WeakMap` like `foldForSearch`. One
  parse per load, one place for the unknown-value rules, unit-testable. Existing helpers
  (`parseVote`, `parseRevenue`) become thin wrappers.

### P2.4 Refresh when the tab comes back — ✅ Done
*✅ Done: implemented in `catalogue-load-resilience`, archived 2026-12-09 (0.17.0).*
A tab left open shows old data after the CSV is edited by hand or in Excel (no SSE: Batch A's
`live-catalogue-updates` was deleted). On `visibilitychange` → visible, with the last load more
than about 60 s ago, call `refetch()`.
- Make it cheap (was P1.3): keep the last `ETag` response header. The browser revalidates
  (`no-cache` + ETag → `304`, handed to axios as a cached `200`); if the ETag is unchanged, settle
  without `setMovies`, so nothing downstream recomputes.
- Silent: a background check shouldn't flash TopBar's spinner or raise a `refreshError` banner for
  a transient failure; show only a real change.

### P2.5 Theme: a real "System" option, synced across tabs — ✅ Done
*✅ Done: implemented in `theme-system-choice` (0.17.0), archived 2026-12-10.*
- Today the first toggle locks the theme forever; going back to "follow the OS" means clearing
  site data. Offer three states, **System / Light / Dark** (storage holds `light`/`dark`, or no
  key for system, so `theme-init.js` needs no change).
- Recommended: the TopBar button **cycles** System → Light → Dark with the state in its name and
  `title` (e2e selects it by `title*="light mode"`: update that selector). A menu would pull antd
  `Dropdown` onto the landing route.
- Listen to the `storage` event so a change in one tab updates the others.

### P2.6 Theme-rule parity test — ✅ Done
*✅ Done: implemented in `theme-system-choice` (0.17.0, `tests/unit/themeInit.test.ts`), archived 2026-12-10.*
*(The load reducer half moved into P1.1, implemented as pure decision helpers in `moviesLoad.ts`.)* The theme resolution rule exists twice: `ThemeContext`
and `public/theme-init.js`. Extract `resolveTheme(saved, osDark)` and add a unit test that runs
`theme-init.js` in `node:vm` with fake `localStorage`/`matchMedia` (including throwing ones) for
every combination, asserting it picks what `resolveTheme` picks. That turns CLAUDE.md's "keep all
three in sync" into a check. Do it with or before P2.5.

---

## P3 — nice to have / speculative

### P3.5 Small tidy-up — ✅ Done
*✅ Done: implemented in `catalogue-load-resilience`, archived 2026-12-09 (0.17.0).*
`useMovies` is a bare re-export of `useMoviesContext`; only `App.tsx` uses the long name, six
files use `useMovies`. Pick one. Ride-along with any Batch E change.

## Open questions (Batch E)
- ~~P1.2: confirm what the Vite proxy actually returns while Express is down.~~ Settled
  2026-12-09: `502`, empty `text/plain` body.
- ~~P2.1: URL as the source of truth when it has params, or only for drill-downs (keeping the
  sessionStorage-first model)?~~ Settled 2026-12-09: the URL always reflects the filters;
  sessionStorage is the fallback for a bare `/movies` (`filters-in-url`).
- ~~P2.5: a three-state menu, or a cycle button?~~ Recommended 2026-12-09: a cycle button (no
  `Dropdown` on the landing route). Proposed that way in `theme-system-choice`.

---
---

# IDEAS — Batch F · Dashboard page + its components

Scope: `BUG_BACKLOG.md` §6 Batch F, rows 23 (`src/pages/Dashboard.tsx`, 452 lines), 33
(`PosterThumb.tsx`), 34 (`DashboardSection.tsx`), 35 (`StatCard.tsx`). All are CR/SR/Fix ☑
(B108–B116, `fix-dashboard-review`). Explored 2026-12-03, reviewed 2026-12-10 (table below).
**Batch F is finished:** every kept idea shipped (`stat-value-contrast`, `dashboard-honest-highlights`,
`dashboard-starting-points`, all archived 2026-12-10). Nothing in this section is open. The diagram
shows the Dashboard as it was before those changes. Idea numbers are unchanged from the first pass (other sections point at them),
so the gaps are the removed ideas.

```
 Dashboard (/)
 ├─ Overview      StatCard ×4  (hex accents: #818cf8 #34d399 #a78bfa #fb923c, both themes)
 │                └─ only "Total Box Office" is clickable
 ├─ Highlights    Top Rated (ratingPool) · Most Popular (TMDB popularity *at import*) · Newest Release
 ├─ Trends        Line: 10 yrs ending at latest year · Doughnut: genres top 7 · Bar: rating buckets
 │                · Recent Releases (5, by Release Date)
 ├─ Explore More  2 CTA cards
 └─ MovieDrawer   lazy, mounted on first open
```

---

## Review 2026-12-10: which Batch F ideas stay

**Proposed 2026-12-10** as three OpenSpec changes (`dashboard-starting-points` builds on
`dashboard-honest-highlights`, so it lands second; `stat-value-contrast` is independent):

| Change | Ideas |
|---|---|
| `stat-value-contrast` (✅ archived 2026-12-10) | P1.1 (also the Stats Overview metric values: same bug, eleven accents) |
| `dashboard-honest-highlights` (✅ archived 2026-12-10) | P1.2, P1.3 (Total Movies → Stats › Overview, since a bare `/movies` restores saved filters), P2.2, P2.3 |
| `dashboard-starting-points` (✅ archived 2026-12-10) | P3.1 (a fourth "Last Added" highlight), P3.2 |

Checked against the code as of 0.17.0 and the real CSV (1,989 rows). Same frame as the Batch D/E
reviews: one user, server on the same machine, the catalogue is a TMDB-sourced list (not a watch
log). Contrast was computed from the code's colours against the light glass (`rgba(255,255,255,
0.92)` over `#f5f7ff`, ≈ `#fefeff`).

| Idea | Verdict | Why |
|---|---|---|
| P1.1 Stat card values on the light theme | **kept, confirmed** | Value text on light: `#818cf8` 2.96:1, `#34d399` 1.91:1, `#a78bfa` 2.70:1, `#fb923c` 2.25:1. The values are 28/40 px bold (large text, 3:1 needed), so all four fail. Dark is fine (6.1–9.5:1). axe's dashboard-light scan doesn't flag it: it can't judge text on the translucent glass (B244). |
| P1.2 Future releases | **kept, trimmed** | The real CSV has no future-dated film today (max year 2026; the one "future" date is a legacy `N/A`), but Add Movie's TMDB search lists announced films, and one import of a 2027 film would push 2017 off the trend. The guard is a date comparison. Decided 2026-12-10: hide them from Newest/Recent and end the trend at the current year; no "Upcoming" card. |
| P1.3 Every stat card goes somewhere | **kept** | Three of four cards look clickable (same lift) and do nothing. Wiring is one `onClick` each; the hidden ", view details" naming already exists. |
| P2.1 Empty mini charts | **removed** | Only happens when *every* movie lacks the field (an empty catalogue already gets the page-level `EmptyState`). Real CSV: 0 rows without a year, 116 of 1,989 without genres. Not worth the code. |
| P2.2 Honest "Most Popular" | **kept, confirmed** | The top five by `Popularity Score` are 2024 imports (Deadpool & Wolverine 1009.5, Despicable Me 4 663.5, Red One…): it ranks import dates, not films. Decided 2026-12-10: rank by `Vote Count`, labelled "Most Voted" (Interstellar, 36,110 votes, today). |
| P2.3 Pure `computeDashboard` + extracted cards | **kept, trimmed** | The pure model is worth it once P1.2/P2.2 add rules (today, vote count) that deserve `node:test` cases. Dropped moving `HighlightCard`/`MiniChartCard`/`CtaCard` to their own files: nothing else uses them. |
| P2.4 "View all" for Recent Releases | **removed** | Needs a sort in the address, which is Batch H P2.1's job (one sort model for table and grid). Today it's one click on the Release Date column. |
| P2.5 Keyboard focus on clickable cards | **removed** | Nothing in `src/` resets `outline`, so the browser's own focus ring shows on the `tabIndex=0` cards. Missing lift on focus is cosmetic. The ring colour's contrast on light is Batch O P1.2. |
| P2.6 Doughnut wording | **removed** | The doughnut tooltip shows counts (Chart.js default), not percentages, so "Drama 32%" is never shown. |
| P3.1 "Recently added" | **kept, reworded** | The audit log it relied on was dropped, but `Date Added` is a column since 0.14.0 (21 rows filled) and the CSV is append-only in add order, so catalogue order already answers "what did I add lately?". |
| P3.2 "What should I watch?" | **kept, trimmed** | A random pick from `ratingPool` that opens the drawer: a handful of lines, turns the page into a starting point. Dropped "On this day". |
| P3.3 Auto-generated insights | **removed** | Restates the stat cards and charts in sentences; the Stats "discovery facts" half has no reader asking for it. |
| P3.4 Personal columns | **removed** | Decided 2026-12-10: out of scope. The app shows a TMDB catalogue; watched/my-rating needs a format change and in-app editing. |
| P3.5 Customisable layout | **removed** | Five sections on one page; nothing to hide. |
| P3.6 Decorative thumbnails | **✅ done** | `PosterThumb decorative` (`alt=""`) shipped with B229; Highlights and Recent Releases use it. Moved to ✅ Done. |

---

## P1 — worth doing next

### P1.1 Stat card values: accent colours on the light theme
*✅ Done: implemented in `stat-value-contrast`, archived 2026-12-10. Also covers the Stats Overview metric values.*
**Confirmed 2026-12-10** (ratios in the table above). `StatCard` paints its **value** in the
accent colour on both themes.
- Give each accent a per-theme pair in `src/theme/tokens.ts` (beside `ACCENT`, Batch D P2.3's
  home), e.g. light `#4f46e5` 6.2:1, `#047857` 5.4:1, `#6d28d9` 7.1:1, `#c2410c` 5.1:1. Use the
  darker shade for the value text on light; keep the bright one for the top border and icon (both
  decorative). The hexes leave `Dashboard.tsx`.
- Extend `tests/unit/themeTokens.test.ts`'s 4.5:1 check to the light value colours, since axe
  can't judge the glass (B244).

### P1.2 Future releases don't distort "Newest", "Recent" or the trend
*✅ Done: implemented in `dashboard-honest-highlights`, archived 2026-12-10.*
TMDB lists announced films with future `Release Date`s, and the import stores them.
- **Newest Release** and **Recent Releases** pick from films released on or before today
  (`releaseTime ≤ today`).
- The 10-year trend ends at `min(latest year, current year)`.
- Future films still count in Total Movies and appear on Movies/Stats; no "Upcoming" card
  (decided 2026-12-10).

### P1.3 Every stat card goes somewhere
*✅ Done: implemented in `dashboard-honest-highlights`, archived 2026-12-10.*
Only "Total Box Office" is clickable (→ Stats › Box Office). Wire the other three: Total Movies →
`/movies`; Average Rating → Stats › Ratings (`tab: 'ratings'`); Average Runtime → Stats › Runtime
(`tab: 'runtime'`), the same `location.state.tab` hand-off Box Office uses.

---

## P2 — clear value, more design needed

### P2.2 "Most Voted" instead of "Most Popular"
*✅ Done: implemented in `dashboard-honest-highlights`, archived 2026-12-10.*
`Popularity Score` is TMDB's trending score **at the moment each movie was imported**, so rows
imported years apart aren't comparable and the card rewards recent imports. Decided 2026-12-10:
rank by `movieNumbers(m).voteCount`, label the card "Most Voted" and show "36,110 votes" as its
detail. Ties: keep the first in catalogue order (as today).

### P2.3 Pure `computeDashboard(movies, today)`
*✅ Done: implemented in `dashboard-honest-highlights`, archived 2026-12-10.*
Stats, highlights, trend, buckets and recent are computed inside the component and only tested
end to end. Move them into a pure `src/utils/dashboardData.ts` taking `today` as a parameter, with
`node:test` cases: unknown values, ties, future dates (P1.2), most voted (P2.2), an empty
catalogue. `Dashboard.tsx` keeps its cards. Do it with P1.2 or P2.2.

---

## P3 — nice to have / speculative

### P3.1 "Recently added"
*✅ Done: implemented in `dashboard-starting-points`, archived 2026-12-10.*
Recent Releases sorts by release date; "what did I add lately?" has no answer on the page. The
catalogue is append-only in add order (imports append, rewrites keep the order), so the last five
rows *are* the latest additions, and `Date Added` (written by every import since 0.14.0) can label
them where present. A small list beside Recent Releases, no server change. A "collection growth"
line would need `Date Added` on old rows, which they don't have.

### P3.2 "What should I watch?"
*✅ Done: implemented in `dashboard-starting-points`, archived 2026-12-10.*
A button that opens the drawer on a random well-rated film (`ratingPool`, vote ≥ 7), optionally
within a genre. Cheap, and it turns the dashboard from a report into a starting point.

### P3.6 Decorative thumbnails — ✅ Done
*Done with B229: `PosterThumb` takes `decorative` (`alt=""`); the Highlight cards and Recent Releases
use it, since their buttons are named by their content.*
Inside a labelled control the thumbnail's `alt="<Name> poster"` was redundant. The size per view
is covered by Batch A `tmdb-search-and-images`.

## Open questions (Batch F)
- ~~P1.2: hide unreleased films from the highlights, or show a separate "Upcoming" card?~~
  Settled 2026-12-10: hide them; no Upcoming card.
- ~~P2.2: switch "Most Popular" to vote count, or relabel it?~~ Settled 2026-12-10: vote count,
  "Most Voted".
- ~~P3.4: are personal columns in scope for this app at all?~~ Settled 2026-12-10: no (P3.4
  removed).

---
---

# IDEAS — Batch G · Movies page + filtering

Scope: `BUG_BACKLOG.md` §6 Batch G. Rows 24 (`src/pages/Movies.tsx`), 30 (`FiltersDrawer.tsx`),
31 (`ActiveFilters.tsx`), 32 (`RangeSlider.tsx`), 54 (`utils/filterChips.ts`), 55
(`utils/filterSpans.ts`), 74 (`utils/search.ts`); 762 lines in all. All are CR/SR/Fix ☑
(B117–B123, `fix-movies-filtering-review`). Explored 2026-12-03, reviewed 2026-12-10 (table
below). **Batch G is finished:** every kept idea shipped in 0.19.0 (`movies-filter-facets`,
`movies-search-feedback`, `movies-revenue-and-view`, all archived 2026-12-10). Nothing in this
section is open. The diagram shows the Movies page as it was before those changes. Idea numbers are unchanged from the first pass (other sections point
at them), so the gaps are the removed ideas. **(verify)** = from reading the code, not measured.

Related ideas already logged elsewhere (not repeated): filters in the URL / shareable views
(Batch E P2.1, ✅ `filters-in-url`; saved views are bookmarks of those URLs), external sort hand-off (H P2.1), bulk selection (Batch A
`catalogue-maintenance-ops`). `useDeferredValue` (E P3.4) was dropped on review 2026-12-09.

```
 toolbar: [Search……]  [Filters•] [Table|Grid] [Export CSV] [Download file] [Add Movie]
 chips:   Genre: Drama ✕  Year: 2010–2015 ✕  … Clear all
                │
 filters ──▶ Movies.tsx inline predicate (search · lang · genre(any) · director · 4 ranges)
                │                       ▲
 FiltersDrawer: 3 multi-selects + 4 RangeSliders (revenue: linear $min…$max)
 adding a filter touches: FilterState · DEFAULT_FILTERS · sanitizeFilters · drawer ·
                          filterChips · isFiltersActive · Movies predicate · filterUrl · e2e helpers
```

---

## Review 2026-12-10: which Batch G ideas stay

Checked against the code as of 0.18.0 and the real CSV (1,989 rows). Same frame as the Batch D–F
reviews: one user, server on the same machine, a TMDB-sourced catalogue of ~2k rows.

**Proposed 2026-12-10** as three OpenSpec changes. `movies-filter-facets` lands first; the other two touch the same files (`Movies.tsx`, `FiltersDrawer.tsx`) and follow it in either order:

| Change | Ideas |
|---|---|
| `movies-filter-facets` (✅ archived 2026-12-10) | P1.2, P2.1, P2.2, P2.3, P2.4, P2.5 (the pure predicate first, then the facet table, then the facets on it) |
| `movies-search-feedback` (✅ archived 2026-12-10) | P1.1, P1.3 |
| `movies-revenue-and-view` (✅ archived 2026-12-10) | P1.4, P2.7, plus the riders P2.8 (copy) and P3.7 (dot colour) |

| Idea | Verdict | Why |
|---|---|---|
| P1.1 Multi-word search | **kept, confirmed** | `matchesSearch` does one `includes` of the whole folded term, so "nolan 2010" matches nothing. Decided 2026-12-10: each token stays a substring (as today, so "2010" still hits `Release Year`), all tokens must match; quoted phrases stay one token. |
| P1.2 Pure `filterMovies` + unit tests | **kept** | The predicate is ~50 inline lines in `Movies.tsx`; the bucket ↔ filter rule is only proven by canvas clicks in e2e. Also the base P2.1/P2.4/P2.5 build on, and `tests/helpers.ts` can reuse it. |
| P1.3 Result count | **kept, trimmed** | Half exists: the table's pagination says "1–10 of 42 movies" (and the grid's, from `sm` up only). Missing: phones, a live announcement, and the count while the drawer covers the list. Kept: a polite always-mounted status ("42 of 1,989 movies") + "Show 42 movies" on the drawer's Done button. |
| P1.4 Revenue slider on a log scale | **kept, confirmed** | Real CSV: 919 films with revenue, $10 … $2.92B, median $129M. 53 % of them sit in the first 5 % of the linear track, and the whole $10M–$100M band (280 films) is ~3 % of it, a step or two. |
| P2.1 Facet table | **kept, scoped** | Decided 2026-12-10: only as the first step of the facets change; it is what makes four new facets cheap. Today a filter touches ~9 places (diagram). |
| P2.2 More facets | **kept, all four** | Decided 2026-12-10: Actor (3,980 names), Country (42), Company (1,525), Keywords (4,559; filled on 1,276 of 1,989 rows) via `splitNames()` and antd's virtual Select with label search. |
| P2.3 Counts in options | **kept, trimmed** | One pass per facet against the other filters is cheap at ~2k rows; with 4k-option lists the counts are what keeps choosing from being trial and error. Show counts, sort nothing by them; zero-count options disabled unless selected. |
| P2.4 "Match all" | **kept** | "Action and Comedy" / "both these actors" is impossible today. One Any/All toggle per multi-valued facet, a URL parameter, chip text says which. |
| P2.5 Data-quality filter | **kept, trimmed** | Real CSV: 30 rows without a poster, 92 without runtime, 303 unrated, 16 without a release date; pairs with bulk Refresh from TMDB. Dropped "duplicate id" (Batch A found 0 and dropped that idea) and "missing revenue": 1,069 rows (54 %) lack it because TMDB has none, so a refresh doesn't fix it. |
| P2.6 Helpful empty results | **removed** | Both views already say "No movies match your filters", and the chips with one-click removal sit right above the list. The "remove this filter → 12 movies" hint isn't worth its code. |
| P2.7 Remember view and page size | **kept** | `view` and both `pageSize`s are component state, so leaving Movies resets them. Small: `localStorage`, written only on change (the theme rule). |
| P2.8 Dashboard "compare" | **kept as a copy fix** | Decided 2026-12-10: no compare feature; reword the CTA ("Search and filter every movie"). One line, rides along with another change. |
| P2.9 Exact numbers for ranges | **removed** | Sliders take arrow-key steps, and exact bounds can be typed in the address (`year=1994-1999`) since `filters-in-url`. The log revenue scale (P1.4) fixes the one slider that couldn't be aimed. |
| P3.1 Field-scoped search syntax | **removed** | A second filter UI inside the search box for one user who has the drawer, chips and editable URLs. |
| P3.2 Quick filter presets | **removed** | Bookmarks of filtered URLs already are presets. |
| P3.3 Highlight matches | **removed** | Cosmetic; with multi-word search the fields that matched are usually visible in the row anyway. |
| P3.4 Typo tolerance | **removed** | Accent folding covers the common miss; fuzzy fallback on 2k rows adds surprise matches for little gain. |
| P3.5 Undo "Clear all" | **removed** | Rare, and a drill-down is one Back + click away. |
| P3.6 Lazy-load Add Movie / drawer on Movies | **removed** | The Movies route costs 162 kB of its 200 kB gzip budget (`check:bundle`, 2026-12-10), and the server is local, so the saving buys no felt speed. |
| P3.7 Filter dot colour | **kept, rider** | Still a hardcoded `#38bdf8` (~2:1 on light) while `src/theme/tokens.ts` exists; take the accent token. One line, rides along. |

---

## P1 — worth doing next

### P1.1 Multi-word search
*✅ Done: `movies-search-feedback`, archived 2026-12-10.*
`matchesSearch` checks whether the **whole term** is a substring of the joined fields. So
"nolan 2010", "tom hanks drama" or "hindi 1995" match nothing, though each word matches a
different field of the same film. That is how most people type into a search box.
- Split the folded term on whitespace and require **every** token to be a substring of the
  haystack (AND; decided 2026-12-10: partial words per token, as today). Keep quoted phrases
  (`"star wars"`) as one token. The field separator already stops a single token from spanning
  two fields.
- Shared with the e2e `searchMatchCount`, so the expectations follow automatically. Unit-test the
  tokenizer (quotes, extra spaces, an unclosed quote).

### P1.2 Pure `filterMovies(movies, filters)` + unit tests
*✅ Done: `movies-filter-facets`, archived 2026-12-10.*
The filter predicate lives inline in `Movies.tsx`. The project's core consistency rule
(bucket ↔ filter: a chart bar's count must equal the list its drill-down opens) is only tested
by clicking canvas pixels in e2e.
- Move the predicate to `src/utils/filterMovies.ts`. Then unit-test, for every bucketed chart
  and the 0 = unknown rules, that `countIntoBuckets(...)[i] ===
  filterMovies(movies, { voteRange: bucketToRange(b) }).length`. These are cheap, exhaustive and
  deterministic, while the canvas e2e tests remain as a thin smoke layer.
- `tests/helpers.ts` can reuse it, like `matchesSearch`. First step of the facets change (P2.1).

### P1.3 Announce and show the result count
*✅ Done: `movies-search-feedback`, archived 2026-12-10.*
The table's pagination already says "1–10 of 42 movies" (the grid's only from `sm` up), but
phones see no count, nothing is announced, and the drawer hides the list while you filter.
- Show "42 of 1,989 movies" in the chips row, inside a polite live region that stays mounted (the
  TopBar status pattern), updated with the *debounced* result.
- The same number goes on the drawer's Done button: "Show 42 movies". The drawer covers the list
  (full-width on phones), so today you filter blind.

### P1.4 Revenue slider on a log scale
*✅ Done: `movies-revenue-and-view`, archived 2026-12-10.*
**Confirmed 2026-12-10** on the real CSV: 919 films with revenue from $10 to $2.92B (median
$129M); 53 % sit in the first 5 % of the linear track, and $10M–$100M (280 films) is about 3 % of
it, so the `niceStep(span/100)` track can't aim at it.
- Map the slider position logarithmically (handles move in decades: $1M, $10M, $100M, $1B),
  convert at commit, and keep `RangeSlider`'s exact-bound logic. Chips and the URL keep the real
  dollar bounds (`formatRevenue`).
- A $10 outlier would stretch the low end: start the log track at a floor (e.g. $1M or the 1st
  percentile) with everything below it reachable at the leftmost position.

---

## P2 — clear value, more design needed

### P2.1 One facet table drives every filter
*✅ Done: `movies-filter-facets`, archived 2026-12-10.*
Adding one filter today means editing about nine places (see diagram). Declare the facets once:
```
FACETS = [
  { key: 'languages', field: 'Language', multi: false, label: 'Language', display: getLanguageName },
  { key: 'genres',    field: 'Genres',   multi: true,  label: 'Genre', match: 'any' | 'all' },
  { key: 'directors', field: 'Director', multi: false, label: 'Director' },
  …
]
```
The drawer selects, chips, `isFiltersActive`, `sanitizeFilters`, the predicate (P1.2) and URL
encoding (today the hand-written `LIST_PARAMS`/`RANGE_PARAMS` in `src/utils/filterUrl.ts`) are
all generated from it. Decided 2026-12-10: built as the first step of the facets change, before
P2.2–P2.5, which then become one entry each. Existing URL parameter names (`lang`, `genre`,
`director`) must not change: bookmarks use them.

### P2.2 More facets: actor, country, company, keywords
*✅ Done: `movies-filter-facets`, archived 2026-12-10.*
Today the drawer offers Language / Genre / Director only. Decided 2026-12-10: add all four
comma-joined fields, `Actors/Actresses` (3,980 names), `Production Country` (42),
`Production Company` (1,525) and `Keywords/Tags` (4,559; filled on 1,276 of 1,989 rows), each
split with `splitNames()`. Large option lists stay usable with antd's virtual Select plus label
search (already used for Language). Check the Movies route budget (`check:bundle`) after: the
option lists are data, not code, so it should not move.

### P2.3 Counts in filter options; dead options disabled
*✅ Done: `movies-filter-facets`, archived 2026-12-10.*
"Drama (40)": facet counts computed against the *other* active filters, so the user sees what
each choice would return, and 0-result options are greyed out (still removable if selected). It
is cheap (one pass per facet over ~2k rows) and is the main thing that makes faceted filtering
feel helpful rather than trial-and-error, more so with 4k-option actor/keyword lists. Options
stay alphabetical.

### P2.4 "Match all" for multi-valued facets
*✅ Done: `movies-filter-facets`, archived 2026-12-10.*
Genres match *any* selected value. "Action **and** Comedy" is impossible. Add an Any/All toggle
per multi-valued facet (genres, actors, keywords, countries, companies: "films with *both* these
actors"). The chip text says which ("Genre: all of Action, Comedy"), and the URL carries it (a new
parameter per facet, absent = any, so old bookmarks keep their meaning).

### P2.5 A data-quality filter
*✅ Done: `movies-filter-facets`, archived 2026-12-10.*
"Missing: poster / director / runtime / rating / release date" (real CSV: 30 / 0 / 92 / 303 / 16
rows). It answers "what needs fixing?" in the app, and pairs with `Refresh from TMDB` (select the
filtered rows → refresh). The 0 = unknown rules (`movieNumbers`) already define "missing" for
each field. Missing revenue (1,069 rows) is left out: TMDB has no figure for them, so a refresh
can't fix it. Duplicate ids were dropped with Batch A P1.4 (none in the CSV).

### P2.7 Remember view and page size
*✅ Done: `movies-revenue-and-view`, archived 2026-12-10.*
Table/Grid resets to Table on every visit (phones: Grid), and both page sizes reset too
(component state in `Movies.tsx`, `MovieTable`, `MovieCardGrid`). Persist an explicit choice
(`localStorage`, written only on change, try/catch-wrapped, like the theme rule). The breakpoint
default still applies until the user picks.

### P2.8 The Dashboard promises "compare"
*✅ Done: `movies-revenue-and-view`, archived 2026-12-10.*
The Dashboard CTA says "Search, filter, and **compare** every movie", but there is no compare
feature. Decided 2026-12-10: fix the copy ("Search and filter every movie"); no compare feature.
A one-line rider on another change.

---

## P3 — nice to have / speculative

### P3.7 Filter dot colour
*✅ Done: `movies-revenue-and-view`, archived 2026-12-10.*
The Filters badge dot is hardcoded `#38bdf8` (about 2:1 against the light background; non-text
contrast asks 3:1). The accessible name already carries "active", so this is cosmetic. Take the
accent from `src/theme/tokens.ts` (`THEME[...].accentText`, 4.5:1+ on both themes). A one-line
rider on another change.

## Open questions (Batch G)
- ~~P1.1: partial words per token, or whole words only?~~ Settled 2026-12-10: partial (substring
  per token, as today).
- ~~P2.1: worth the refactor now, or only when the next filter is added?~~ Settled 2026-12-10:
  as the first step of the facets change.
- ~~P2.8: build compare, or just fix the Dashboard copy?~~ Settled 2026-12-10: fix the copy.
- ~~P1.4: where should the log track start (a fixed $1M floor, or the data's 1st percentile)?~~
  Settled 2026-12-10 in `movies-revenue-and-view`: a fixed $1M floor (stable decade marks; the
  percentile moves with every import).

---
---

# IDEAS — Batch H · Movies views + mutations + export

Scope: `BUG_BACKLOG.md` §6 Batch H. Rows 26 (`AddMovieModal.tsx`), 27 (`MovieDrawer.tsx`), 28
(`MovieTable.tsx`), 29 (`MovieCardGrid.tsx`), 52 (`utils/exportCsv.ts`); 859 lines. All are
CR/SR/Fix ☑ (B124–B130 + B14/B17/B19/B21/B24/B30/B31/B37, `fix-movies-views-review`). Explored
2026-12-03, reviewed 2026-12-10 (table below); four changes implemented and archived 2026-12-11 (0.20.0). Idea numbers are unchanged
from the first pass (other sections point at them), so the gaps are the removed ideas.
**(verify)** = from reading the code.

Already logged elsewhere (not repeated): undo delete + backups (Batch A `catalogue-safety-net`),
refresh / bulk actions / multi-import (A `catalogue-maintenance-ops`), person candidates +
poster sizes incl. the drawer preview (A P3.10, `tmdb-search-and-images`), live updates (A `live-catalogue-updates`), compare
(G P2.8, copy fix only), result count (G P1.3, ✅ `movies-search-feedback`), remembered view and
page size (G P2.7, ✅ `movies-revenue-and-view`).

```
 Movies ─┬─ MovieTable    13 columns (fixed set, 5 hidden by breakpoint) · column sorters · own sort state
         ├─ MovieCardGrid sort Select (9 keys, compareByNumber)          · own sort state
         │       └─ both: onDisplayedChange → displayedRef → exportCsv (all columns, BOM)
         ├─ MovieDrawer   poster · language/runtime/release · Descriptions (ID, genres, director,
         │                cast, company, country, vote, popularity) · Refresh · Delete (+ Undo)
         │                ✗ never shows: revenue, budget, keywords, and 11 imported columns
         └─ AddMovieModal name · actor/director · year → results (title, year, language) → Import
```

---

## Review 2026-12-10: which Batch H ideas stay

Checked against the code as of 0.19.0 and the real CSV (1,989 rows, all with numeric TMDB ids).
Same frame as the Batch D–G reviews: one user, server on the same machine, a TMDB-sourced
catalogue of ~2k rows.

**Proposed 2026-12-10** as four OpenSpec changes (implemented 2026-12-10, archived 2026-12-11). `movie-drawer-details` and `movies-sort-model` are independent; `movie-drawer-navigation` follows both (the drawer layout, the page address builder); `tmdb-search-results` is independent except its "View" task, which needs `movie-drawer-navigation`:

| Change | Ideas |
|---|---|
| `movie-drawer-details` | P1.1, P1.3 (drawer title colour), P3.5 (rider) |
| `movies-sort-model` | P1.2 (with P3.4's numeric collation), P2.1 |
| `movie-drawer-navigation` | P2.2, P2.3, P2.4 |
| `tmdb-search-results` | P2.5, P1.3 (Add Movie name label, announcements) |

| Idea | Verdict | Why |
|---|---|---|
| P1.1 Drawer shows the catalogue's data | **kept, grown** | Bigger than first written: `import-extended-columns` fills columns no screen shows. Real CSV: Overview 1,969 rows, IMDb ID 1,922, Music Director 1,799, Writer 1,736, Certification 1,705, Streaming (IN) 1,561, Trailer URL 1,342, Keywords 1,276, Tagline 1,061, Revenue 919, Budget 931, Collection 628. Decided 2026-12-10: money stays raw (no Profit/ROI; TMDB budgets are rough). |
| P1.2 Unknowns sort last | **kept, confirmed** | `compareByNumber` still reads unknown as 0: "Rating (Low–High)" opens with the 303 unrated films, ascending Runtime with 92 unknowns, and a blank Release Date (16) sorts first via `localeCompare`. antd passes `sortOrder` to the sorter, so "last in both directions" is feasible. Absorbs P3.4's numeric collation. |
| P1.3 Add Movie / drawer a11y | **kept, trimmed** | Done since: Actor/Director and Year inputs have `aria-label`s, the person status is a live region, popularity uses `var(--revenue-text)`. Left: the Movie name input is placeholder-only, an import and the result count aren't announced, the drawer title hardcodes `#fff`/`#1e1e3f`. Absorbs P3.5. |
| P2.1 One sort model, kept | **kept** | Table and grid still keep separate sort state; switching views or leaving Movies loses it, though view and page size are remembered now (G P2.7). Dashboard F P2.4 ("View all") was removed waiting on a sort in the address. |
| P2.2 Drawer fields drill down | **kept, confirmed** | Every target exists now: director, genre, actor, company, country facets (G P2.2, ✅ `movies-filter-facets`), and `useDrillDown` handles a link to `/movies?…` while on Movies. Keywords (P1.1) can drill down too. |
| P2.3 Browse inside the drawer | **kept** | `displayedRef` already holds the on-screen order, so Previous/Next is small. |
| P2.4 A URL per movie | **kept, decided** | Decided 2026-12-10: `?movie=<id>` next to the filters already in the Movies address (not a `/movies/:id` route). I1 P1.4 / I2 links to a movie build on it. |
| P2.5 Better TMDB search results | **kept** | Results still show title · year · language only; the search payload has overview, vote and original title. Pasting a TMDB/IMDb URL or id is the sure way past an ambiguous title. "Added · View" uses P2.4. |
| P2.6 Column chooser | **removed** | Decided 2026-12-10: once the drawer (P1.1) shows every field, extra table columns add little; Stats Top-N already ranks by revenue/budget. |
| P3.1 Edit a movie in the app | **removed** | Decided 2026-12-10: Refresh from TMDB fixes imported data and the CSV can still be edited by hand; not worth a second write path plus a form. |
| P3.2 Export options | **removed** | "Download catalogue file" already gives the raw stored data; visible-columns export died with P2.6; Letterboxd CSV is a niche one-off. |
| P3.3 Possible-duplicate warning | **removed** | Every row has a numeric TMDB id (the app is the only writer), and folded title + year collides once in 1,989 rows; the id check is enough. |
| P3.4 Natural title sorting | **folded into P1.2** | 147 names end in a number ("… 2", "… 10"), so numeric collation is worth it. Skipping leading articles (127 names) is not: the table would no longer match what it shows. |
| P3.5 Shared glass-drawer styles | **kept, rider** | `FiltersDrawer` repeats MovieDrawer's header/body rgba objects exactly. Rides along with P1.3's title-colour fix. |

---

## P1 — worth doing next

### P1.1 The drawer hides data the catalogue has
*✅ Done: `movie-drawer-details` (implemented 2026-12-10, archived 2026-12-11).*
`MovieDrawer` shows 11 fields. The catalogue has 30 columns, most of them filled by the import
(counts above), and the Stats Box Office tab is built on revenue and budget the drawer never shows.
- **Money**: Box Office Revenue and Budget, formatted per movie; `≤ 0` = "Unknown" (CLAUDE.md's
  single-movie rule, *not* `formatRevenue`'s `$0`). No Profit/ROI (decided 2026-12-10).
- **Story**: Tagline, Overview (clamped, expandable), Original Title only when it differs from
  Name, Collection.
- **People**: Writer and Music Director next to Director.
- **Facts**: Certification, Spoken Languages, Keywords as tags, Streaming (IN).
- **Links** (navigations, so no CSP change): Open on TMDB (`https://www.themoviedb.org/movie/<id>`),
  IMDb (`https://www.imdb.com/title/<tt…>`, only for a `tt\d+` value), Trailer (only an
  `https://www.youtube.com/` URL, as written by the import); `target="_blank" rel="noopener noreferrer"`.
- Any other non-blank column the user's CSV carries goes under "Other fields", generically.
- Blank fields are left out rather than shown as `—` rows; group into a few sections so 480 px
  stays readable.

### P1.2 Unknown values always sort last
*✅ Done: `movies-sort-model` (implemented 2026-12-10, archived 2026-12-11), with P3.4's numeric collation.*
Both views sort with `compareByNumber`, which reads `null` (unknown) as 0, so unrated films,
unknown runtimes and blank years sort as the *smallest* values, and the Release Date column's
`localeCompare` puts blank dates first. That contradicts the project's "0 / blank = unknown" rule,
which charts and filters already follow.
- One comparator helper (in `movieNumbers.ts`, next to `compareByNumber`): unknowns go to the
  end in **both** directions, known values compare normally. For the table it uses antd's
  `sortOrder` argument, since antd negates the result for descend; `MovieTable`'s displayed-order
  recompute and the grid's `sortMovies` use the same helper. Applies to Vote, Runtime, Year,
  Release Date, ID. Unit-test it.
- Text columns compare with one shared `Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })`
  (was P3.4), so "… 2" sorts before "… 10". Leading
  articles are *not* skipped.

### P1.3 Accessibility gaps in Add Movie and the drawer
*✅ Done: drawer part (title colour, P3.5 rider) in `movie-drawer-details`, Add Movie part in `tmdb-search-results` (both implemented 2026-12-10, archived 2026-12-11).*
- Give the **Movie name** input an `aria-label` (it has only a placeholder; the person and year
  inputs already have one), and point the inputs at the error `Alert` via `aria-describedby`.
- Announce in the existing always-mounted `role="status"` region: "12 results" after a search,
  "Imported <title>" after an import (today only a button turns into an "Added" tag).
- The drawer title hardcodes `#fff` / `#1e1e3f`; use `var(--text-primary)`.
- Rider (was P3.5): `MovieDrawer` and `FiltersDrawer` build identical header/body background
  objects keyed on `isDark`. Extract `glassDrawerStyles()` on CSS variables, the way
  `getCardStyle()` did for cards.

---

## P2 — clear value, more design needed

### P2.1 One sort model for table and grid, kept across navigation
*✅ Done: `movies-sort-model` (implemented 2026-12-10, archived 2026-12-11).*
The table's column sorters and the grid's `sortMovies` are two sort models with separate state.
Switching views loses the sort, and going to Stats and back resets it (view and page size are
remembered since G P2.7).
- A shared `MOVIE_SORTS` table (key → comparator, with P1.2's unknowns-last) used by both views.
  One `{ key, dir }` state lifted into `Movies.tsx`, written to the address next to the filters
  (`sort=vote-desc`, `src/utils/filterUrl.ts`), so it survives Back, reloads and the saved
  session filters. Export already follows the displayed order.
- The grid's Select offers the same keys as the table's sortable columns; the table's hidden-column
  rule (a sort on a column hidden at this width is cleared) stays.

### P2.2 Drawer fields drill down
*✅ Done: `movie-drawer-navigation` (implemented 2026-12-10, archived 2026-12-11).*
Director, each genre tag, each actor, the company, the country and each keyword (P1.1) become
buttons that open `/movies` filtered via `useDrillDown` (all are facets since G P2.2). "More by this
director" is the most natural next click from a movie's details, and it works from the Dashboard
drawer too. Close the drawer on drill-down.

### P2.3 Browse inside the drawer
*✅ Done: `movie-drawer-navigation` (implemented 2026-12-10, archived 2026-12-11).*
Previous/Next buttons (and ←/→ keys) step through the **displayed** order (`displayedRef`
already holds it), so the user can read details film by film without closing and reopening.
Show "12 of 42" in the header. With P2.4 each step REPLACEs `?movie=`, so Back still closes.

### P2.4 A URL per movie
*✅ Done: `movie-drawer-navigation` (implemented 2026-12-10, archived 2026-12-11).*
`?movie=<id>` (decided 2026-12-10, not a `/movies/:id` route) opens the drawer, next to the
filters already in the Movies address. Opening pushes an entry, so Back closes it; the link can be
reloaded and bookmarked; table rows' name buttons and grid cards can become real links
(middle-click / Ctrl-click opens a new tab). The drawer already looks the movie up by id in
`useMovies().movies`. An unknown id gives a "Movie not found" notice and drops the parameter.
The Dashboard drawer keeps its own state (settled 2026-12-10).

### P2.5 Better TMDB search results and direct import
*✅ Done: `tmdb-search-results` (implemented 2026-12-10, archived 2026-12-11).*
- Results show only title · year · language. Remakes and same-name films are hard to tell apart.
  Add TMDB's overview (two lines), vote average and original title (when different) from the
  search payload the server already receives.
- Paste a TMDB URL/id (`themoviedb.org/movie/603-…`) or an IMDb URL/`tt…` id into the name
  box → a direct single-result lookup (`/movie/{id}`, or `/find/{imdb}?external_source=imdb_id`
  on the server).
- After an import, the "Added" tag becomes "Added · View", which opens the new movie
  (`?movie=<id>`, P2.4).

---

## Open questions (Batch H)
- ~~P1.1: show Profit/ROI in the drawer, or keep money facts raw?~~ Settled 2026-12-10: raw.
- ~~P2.4: path (`/movies/:id`) or query (`?movie=`) for the movie URL?~~ Settled 2026-12-10:
  `?movie=<id>`.
- ~~P3.1: is in-app editing wanted?~~ Settled 2026-12-10: no (P3.1 removed).
- ~~P2.4: does the Dashboard drawer move to `/movies?movie=<id>`, or stay a Dashboard-local drawer?~~
  Settled 2026-12-10 in `movie-drawer-navigation`: it stays local (its movies aren't a list on
  screen, and the landing route stays free of Movies-page code); its fields still drill down.

---
---

# IDEAS — Batch I1 · Stats page, TopNExplorer, ChartBlock, Overview/Explore tabs

Scope: `BUG_BACKLOG.md` §6 Batch I1. Rows 25 (`pages/Stats.tsx`), 36 (`TopNExplorer.tsx`),
37 (`StatsTabs/ChartBlock.tsx`), 38 (`StatsTabs/OverviewTab.tsx`), 43 (`StatsTabs/ExploreTab.tsx`);
708 lines. All are CR/SR/Fix ☑ (B131–B135 + B4/B13/B24/B25/B34, `fix-stats-review`). Explored
2026-12-03, reviewed 2026-12-11 (table below); four changes implemented and archived 2026-12-11 (0.21.0). **(verify)** = from reading
the code. Idea numbers are kept from the first pass (other sections point at them), so the gaps
are the removed ideas, and two ideas sit under a new priority with their old number.

Already logged elsewhere (not repeated): filters in the Movies address (Batch E P2.1, ✅
`filters-in-url`), future release dates (F P1.2), hardcoded accent hex on the light theme
(F P1.1, D P2.3), Movies drawer browsing (H P2.3, ✅ `movie-drawer-navigation`), the page heading
outline (O P1.1: `PageTitle` h1, `ChartBlock` titles one level below their section).

```
 Stats ── PageTitle (h3) ── Release Year Range (not in the URL: lost on reload and on Back)
   │                            └─ scopedMovies ─▶ every tab · DrilldownScopeProvider(yearRange)
   └─ Tabs ?tab= ─┬─ Overview  4 MetricGroupCards (count-up from 0) · Language bar · Year line
                  ├─ People / Ratings / Runtime / BoxOffice   (Batch I2)
                  └─ Explore   Genre bar (top 20) · Decade×Genre heatmap (no click) · TopNExplorer
   ChartBlock = card + h5 title + PNG download; canvas is role="img" named by the title (B228)
```

## Review 2026-12-11: which Batch I1 ideas stay

Checked against the code as of 0.20.0 (`Stats.tsx`, `TopNExplorer.tsx`, `ChartBlock.tsx`,
`OverviewTab.tsx`, `ExploreTab.tsx`, `DrilldownContext.tsx`, `MatrixChart.tsx`). Same frame as
the Batch D–H reviews: one user, server on the same machine, a TMDB-sourced catalogue of ~2k rows.

**Proposed 2026-12-11** as four OpenSpec changes; all four implemented, tested and **archived 2026-12-11**. `stats-scope-in-address` and `stats-chart-data` are
independent; `stats-overview-honest` follows `stats-explore-tab` (the Stats drawer host):

| Change | Ideas |
|---|---|
| `stats-scope-in-address` | P2.4, P1.2 (drill-down rule settled: an inexpressible click shows an alert) |
| `stats-explore-tab` | P1.4, P2.1, P2.3 |
| `stats-overview-honest` | P1.3, P2.5 (heading part stays with O P1.1) |
| `stats-chart-data` | P1.1 (with Batch J P1.1's keyboard drill-down, Stats part), P3.1 |

| Idea | Verdict | Why |
|---|---|---|
| P1.1 Charts have no text alternative | **kept, trimmed** | Done since: every canvas is `role="img"` named by its card title (B228). Still open: exact values need hovering one element at a time, and a screen reader hears only the title. The data table (and its CSV) stays. |
| P1.2 Scope Stats by the Movies filters | **kept, moved to P2** | Much easier now: the address format (`filtersFromSearch`) and the pure `filterMovies()` exist. But a same-facet drill-down can't be expressed (below), so it needs design; the year part is split out as P2.4. |
| P1.3 Overview count-up | **kept, decided: drop it** | Decided 2026-12-11: remove the count-up, not rewrite it. It restarts from 0 on every scope change (~500 renders), a screen reader can hear a mid-count value, and the Dashboard has none. Reduced-motion part already done (0.16.0). |
| P1.4 Top-N rows go nowhere | **kept, grown** | Still `div`s with no action and a stray " · ". New: "Most Popular" ranks import-time popularity, which Batch F ruled not comparable; "Most Recent" puts future-dated films first; values print raw strings ("7.25 / 10"). |
| P2.1 More Top-N metrics | **kept, trimmed** | Box office, budget, profit, ROI (Top 20) and longest runtime (Top 50) already have charts on other tabs; only the metrics no tab ranks stay. No N select. |
| P2.2 Compare two periods | **removed** | Decided 2026-12-11: touches all 6 tabs, every chart and every drill-down. With the range in the address (P2.4), two scoped Stats views can be opened side by side. |
| P2.3 Heatmap that answers a question | **kept, trimmed** | Counts only, no click (`MatrixChart` has no click wiring), and the title says "Year" for decade columns. The genre bar `isClickable` bullet is dropped: every label is a real genre. |
| P2.4 Year scope keeps up | **kept, promoted to P1** | The range is lost on Back: drill down from a scoped chart, press Back, and Stats remounts unscoped. `year=lo-hi` already exists in the Movies address. Decade quick picks dropped (the slider and the address cover it). |
| P2.5 Overview cards say untrue things | **kept, grown** | "Hours/Days/Years Watched" is still there (Watched columns were dropped in Batch F). New: with no known runtime in scope, the Runtime card shows "0 mins" instead of "—". Heading bullet folded into O P1.1. |
| P3.1 Chart export improvements | **kept, trimmed** | A PNG with no title or scope is ambiguous once saved. "Copy image" and SVG dropped. |
| P3.2 Fullscreen chart | **removed** | 20 genre bars fit their 420 px card; P1.1's table gives exact values without a modal. |
| P3.3 Print / PDF | **removed** | Needs a `@media print` exception or a print route; PNG export (P3.1) covers sharing a chart. |
| P3.4 Lazy tab panes | **removed** | Measured with `check:bundle` (0.20.0): the whole Stats route chunk is 7.8 kB gzip; splitting six tabs saves a few kB at the cost of a loading state per tab. |

---

## P1 — worth doing next

### P1.1 Charts have no readable data ✅ Done (`stats-chart-data`)
Every chart is a `<canvas>` named by its card title (B228), so a screen reader hears "Movies by
Language, image" and nothing else, and exact numbers need hovering one element at a time.
`ChartBlock` is the one place to fix this for all 6 tabs (Dashboard's `MiniChartCard` could adopt
it later).
- A "Show data" toggle per `ChartBlock` that renders the chart's `labels × datasets` as a real
  `<table>` (caption = chart title). The wrappers already read `ChartTitleContext`; a sibling
  context lets each wrapper report its `ChartData` up to the block, so no tab hand-builds tables.
  Matrix data (`{ x, y, v }`) becomes a decade × genre table.
- The same data drives a "Download CSV" next to the PNG button (`escapeCsvField` /
  `sanitizeCsvValue` from `csvEscape.ts`).
- Rows of clickable charts can carry the drill-down as a button, the keyboard route Batch J P1.1
  ("Drill-downs are mouse-only") asks for.

### P1.3 Drop the Overview count-up ✅ Done (`stats-overview-honest`)
*◐ Reduced-motion part done in 0.16.0 (`reduced-motion`). Decided 2026-12-11: remove the
animation rather than rewrite it.*
On every scope change the five counters reset to 0 and count up via `setInterval` every 10–20 ms:
up to ~100 `setCounts` renders per counter, values a screen reader can catch mid-count, and every
number restarting from 0 when the year slider moves one year.
- Show the computed values directly (what reduced motion shows today). This deletes the
  intervals, `prevTargetsRef`, `StatsCounters` (types/movie.ts, used only here) and the
  StrictMode ref-gating gotcha CLAUDE.md documents for this file; the "Reduced motion" e2e test
  for Overview becomes the normal case.

### P1.4 TopNExplorer rows go nowhere, and two metrics mislead ✅ Done (`stats-explore-tab`)
The Top 10 list shows films but clicking one does nothing, unlike every chart on the page.
- Each row's name opens the movie's drawer in place (lazy `MovieDrawer` via `retryableLazy` +
  `ChunkErrorBoundary`, as on the Dashboard; its drill-down tags already work there).
- Render it as an `<ol>` (rank implied, `listitem`s), not stacked `div`s; blank Director/Genres
  leave a stray " · " (join only the non-blank parts).
- "Most Popular" ranks `Popularity`, which TMDB records at import time, so an old import and a
  new one aren't comparable (Batch F replaced it with vote count for the same reason). Replace it
  with "Most Voted" (`voteCount`).
- "Most Recent" puts announced (future-dated) films first; rank only released ones
  (`isReleased(movie, today)`, as the Dashboard does).
- Values print the stored strings ("7.25 / 10", "142 mins"): format them from `movieNumbers()`
  like the drawer (vote to 1 decimal).

### P2.4 Year scope survives Back, reload and sharing ✅ Done (`stats-scope-in-address`)
*Promoted from P2 on review 2026-12-11.*
The Release Year Range is component state only. Drill down from a scoped chart, press Back, and
Stats remounts with the full span; a reload or a shared `/stats?tab=ratings` link loses it too.
- Keep it in the address as `year=lo-hi` next to `?tab=` (the same parameter and parser as the
  Movies address, `filtersFromSearch`), written with `replace` on commit like `?tab=`, clamped to
  the data on read (`clampRange(…, true)`, as today); a full-span range writes nothing.
- The movie count beside the range becomes a link: "· 312 movies" → `/movies?year=1990-1999`.
- Session restore (like the Movies filters) is optional: with Back and reload covered by the
  address, a bare `/stats` starting unscoped is fine.

---

## P2 — clear value, more design needed

### P1.2 Scope the Stats page by the Movies filters ✅ Done (`stats-scope-in-address`)
*Moved to P2 on review 2026-12-11; the year part is P2.4.*
Stats can only be narrowed by release year. An "Analyse these 42 movies" button on Movies would
open `/stats?<the same filter parameters>` (`filtersToSearch`), Stats would scope with
`filterMovies()` and show the scope as removable chips (`buildFilterChips`), and the year slider
would apply inside it. The address makes it a snapshot (this settles the open question).
- Design needed: drill-downs from a scoped page must intersect, and `FilterState` can't express
  every intersection. Scoped to `genre=Drama&genre=Horror` (any), a click on "Comedy" means
  (Drama or Horror) and Comedy: one facet, two modes. Options: disable drill-downs on a facet the
  scope already filters, switch that facet to "all" only when the scope has one value, or let
  the drill-down carry a separate scope parameter.

### P2.1 More Top-N metrics ✅ Done (`stats-explore-tab`)
Five metrics today, one of them misleading (P1.4). Add only what no other tab ranks: Most Voted
(P1.4), Lowest Rated (same `ratingPool`), Shortest Runtime. Box office, budget, profit, ROI and
longest runtime already have Top 20/50 charts on the Box Office and Runtime tabs. A metric table
(`{ key, label, value(m), format, pool }`) replaces the `switch` and the `DATE_METRICS` special
case; remember the metric for the session.

### P2.3 A heatmap that answers a question ✅ Done (`stats-explore-tab`)
The Decade × Genre heatmap shows absolute counts, so recent decades (most films) dominate and the
interesting shift ("Westerns fade, Sci-Fi rises") is hard to see. Its cells can't be clicked, and
its title says "Year × Genre" although the columns are decades.
- A toggle: Count / Share of decade (% of that decade's films) / Share of genre.
- Clicking a cell drills down to genre + decade (`{ genres: [g], yearRange: [d, d + 9] }`),
  which `DrilldownScopeProvider` already intersects with the page range. Needs `useClickHandlers`
  in `MatrixChart` (CLAUDE.md lists it as having none) and an e2e that finds a cell by the
  pointer cursor like the other charts.
- Rename the card "Decade × Genre".

### P2.5 Overview cards say things that aren't true ✅ Done (`stats-overview-honest`)
- "Watch Time": "Hours / Days / Years **Watched**" assumes every catalogue film was watched.
  The CSV is a catalogue, not a watch log (Watched columns were dropped on review 2026-12-10,
  Batch F). Rename the card "Total runtime" and the rows "Minutes / Hours / Days / Years".
- With no known runtime in scope (all runtimes 0/blank), Average/Longest/Shortest Runtime and
  the totals show "0 mins": pass `null` so they read "—", like Earliest/Latest Release.
- Metric cards aren't clickable: Longest/Shortest Runtime could open that film (P1.4's drawer),
  Earliest/Latest Release drill down to that year.
- The h3 → h5 heading skip is O P1.1's to fix (the whole outline at once).

---

## P3 — nice to have / speculative

### P3.1 Chart export carries its title and scope ✅ Done (`stats-chart-data`)
The PNG holds only the canvas: saved or pasted elsewhere, nothing says what it shows. Draw the
title and the scope ("1990–1999 · 312 movies") above the chart on the export canvas
(`ChartBlock.handleExport` already composites onto `--export-bg`).

## Open questions (Batch I1)
- ~~P1.2: should a Movies-scoped Stats view follow later changes to the Movies filters, or is it a
  snapshot?~~ Settled 2026-12-11: a snapshot, carried in the address.
- ~~P2.5: rename "Watch Time", or add a real Watched column?~~ Settled 2026-12-11: rename (no
  Watched columns, Batch F).
- ~~P3.3: allow one `@media print` exception, or build a print route?~~ Moot: P3.3 removed.
- ~~P1.3: rewrite the count-up or drop it?~~ Settled 2026-12-11: drop it.
- ~~P1.2: which drill-down rule for a facet the scope already filters (see P1.2)?~~ Settled 2026-12-11
  in `stats-scope-in-address`: add in "all" mode or narrow to the clicked value where that is exact;
  otherwise stay on Stats and explain in an alert.

---
---

# IDEAS — Batch I2 · People / Ratings / Runtime / BoxOffice tabs

Scope: `BUG_BACKLOG.md` §6 Batch I2. Rows 39 (`StatsTabs/PeopleTab.tsx`), 40 (`RatingsTab.tsx`),
41 (`RuntimeTab.tsx`), 42 (`BoxOfficeTab.tsx`); 498 lines. All are CR/SR/Fix ☑ (B136–B138 +
B6/B13/B18, `fix-stats-tabs-review`). Explored 2026-12-03, reviewed 2026-12-11 (table below);
three changes implemented, tested and archived 2026-12-11 (0.22.0–0.22.1). Idea numbers are kept from the first pass (Batches J and K point at them),
so the gaps are the removed ideas.

Already logged elsewhere (not repeated): chart data tables / CSV / text alternative (Batch I1
P1.1, ✅ `stats-chart-data`), the Stats scope (I1 P1.2/P2.4, ✅ `stats-scope-in-address`), actor /
country / company facets (G P2.2, ✅ `movies-filter-facets`), a URL per movie (H P2.4, ✅
`movie-drawer-navigation`), the Stats drawer host `useOpenMovie()` (✅ `stats-explore-tab`).

```
 People   Top15 actors (✗click) · Top15 directors ✓ · Best-rated directors ✓ (2+ rated films)
          Best-rated actors (✗click) · Company doughnut (✗click)
 Ratings  Vote buckets ✓ · Language radar (✗click) · Avg by year ✓ · Avg by genre ✓ (no min n)
          Count × Avg scatter (linear x, ✗click)
 Runtime  Country polar (✗click) · Genre polar ✓ · Avg vote by length ✓ · Avg runtime by decade ✓
  & Geo   Top 50 longest (✗click)              ✗ no runtime distribution chart at all
 BoxOff.  Top20 gross / budget / profit / ROI (all ✗click) · Avg revenue by genre ✓
          ✗ no flops, no budget-vs-revenue, no coverage note
```

## Review 2026-12-11: which Batch I2 ideas stay

Checked against the code as of 0.21.0 (the four tab files, `statsMovie.ts`, `chartBuckets.ts`,
`statsHelpers.ts`, `main.tsx`) and against the real CSV (1,989 rows). Same frame as the Batch
D–I1 reviews: one user, server on the same machine, a TMDB-sourced catalogue of ~2k rows with a
large Hindi/Kannada/Telugu share.

**Proposed 2026-12-11** as three OpenSpec changes; all three implemented, tested and **archived 2026-12-11**, applied in this order (each builds on the one before):

| Change | Ideas |
|---|---|
| `stats-honest-averages` | P1.1, P1.2, P3.1 (figure modules for all four tabs; category minimum settled: 5 films, dropped when fewer than 3 categories qualify) |
| `stats-film-clicks` | P1.3 (film charts, actors, company), P1.4 |
| `stats-tabs-regroup` | P2.1, P2.2, P2.3, P2.4, P2.5, P1.3's language and country clicks (pairs settled: a chart, not a Top 10 metric) |

What the real catalogue says:

| Fact | Value | Bears on |
|---|---|---|
| Rows with known revenue / budget / both | 919 (46%) / 931 / 854 | P1.1 |
| Rated rows (vote > 0) / of those with < 50 votes | 1,685 / 629 (37%, average 5.93 vs 6.78 at ≥ 50) | P1.2 |
| #1 "Highest Rated Director" today | 9.3 from 5 films with 1–5 votes each (10.0/1, 10.0/1, …) | P1.2 |
| Same ranking, Bayesian over film count (m = 3) | still #1 at 8.25: the problem is votes, not film count | P1.2 |
| Kannada: rated films / with ≥ 50 votes | 265 / 5 (Telugu 105 / 20, Malayalam 30 / 8) | P1.2 |
| Genres with few rated films | Western 3, TV Movie 4, Documentary 13, Music 17 | P1.2 |
| Vote count: median / p75 / max; under 50 | 65 / 2,856 / 36,854; 933 rows | P1.4 |
| Revenue-known films from 2000 on | 787 of 854 (92%) | P2.1 (CPI) |
| Loss-making films (revenue < budget) | 72 | P2.1 (flops) |
| Suspect budget/revenue (< $1,000 or > 500×) | 3 rows, 2 already below the $100K ROI floor | P2.1 (sanity) |
| Director × actor pairs sharing 2+ films | 772 (top: 8 films; self-pairs excluded) | P2.5 |
| Films storing exactly 5 actors | 1,852 (the import keeps the top 5 billed) | P2.5 (lead roles) |
| Runtime histogram (known 1,897) | < 60: 19 · 60–90: 44 · 90–120: 475 · 120–150: 846 · 150–180: 469 · > 180: 44 | P2.3 |

| Idea | Verdict | Why |
|---|---|---|
| P1.1 Say how much data a chart stands on | **kept** | Box office stands on 46% of the catalogue, ratings on 85% (and P1.2's rankings on fewer). Nothing says so. Pairs with `stats-honest-averages`' `extras` (tooltips with n). |
| P1.2 Rankings by average reward small samples | **kept, rule changed** | Decided 2026-12-11: the split rule, not a Bayesian average. The real bias is films with 1–5 votes, which a film-count prior doesn't fix; a global vote floor would erase Kannada (5 of 265 left). |
| P1.3 Film charts should open the film | **kept, grown** | `useOpenMovie()` exists now. Grown: the category charts that still can't be clicked (actors, best-rated actors, company, country, language) all have a facet since 0.19.0. |
| P1.4 The scatter can't show what it's for | **kept, verified** | Median vote count 65, max 36,854: on a linear axis nearly every point sits at the left edge. Absorbs P3.3's quadrant. |
| P2.1 Box office: inflation, flops, budget vs revenue, sanity | **kept, trimmed** | Decided 2026-12-11: inflation adjustment dropped (92% of revenue-known films are 2000+, and the CPI table needs a hand update each year). The junk-value filter dropped (3 rows, 2 already hidden by the ROI floor). Flops (72 films) and the log–log scatter (854 films) stay. |
| P2.2 Medians beside means | **kept, trimmed** | Decided 2026-12-11: keep for revenue by genre. Runtime by decade isn't skewed enough to need it. |
| P2.3 Re-cut "Runtime & Geography" | **kept, decided** | Decided 2026-12-11: six tabs, regrouped (below). The `RUNTIME_BUCKETS` move is already done (it's in `chartBuckets.ts`). |
| P2.4 Chart forms that read correctly | **kept** | The polar and radar charts are used only in these two tabs: replacing them also drops `RadarController`, `PolarAreaController` and `RadialLinearScale` from `main.tsx` and two wrapper files. |
| P2.5 People: deeper than counts | **kept, trimmed** | Decided 2026-12-11: collaborations stay. "Lead roles only" dropped (the catalogue already stores only the top 5 billed). The career view is dropped: a director/actor filter on Movies, sorted by year, already shows it. The clickable actor bars moved to P1.3. |
| P3.1 Pure per-tab models with unit tests | **kept** | Same direction as `computeDashboard`, `overviewFigures`, `topNMetrics`. Best done by the change that touches each tab, not on its own. |
| P3.2 Rolling averages on yearly lines | **removed** | The swings are years with 1–2 films (16 of 65 years have fewer than 3). P1.1's n in the tooltip plus the data table already show that. A smoothed line on top hides gaps that the line deliberately breaks at. |
| P3.3 Rating vs popularity quadrant | **removed** | Popularity is recorded at import and isn't comparable (Batch F). With vote count instead, it's P1.4's scatter plus its trust zone. |
| P3.4 Decade small multiples | **removed** | It was paired with I1 P2.2's period compare (removed). The decade × genre heatmap with "% of decade" (✅ `stats-explore-tab`) already shows the genre mix over time. |

---

## P1 — worth doing next

### P1.1 Say how much data a chart stands on ✅ Done (`stats-honest-averages`)
*✅ Done (`stats-honest-averages`).*
Every tab drops unknowns without saying so (vote 0, runtime ≤ 0, revenue/budget ≤ 0). That's
the right rule, but the reader isn't told. Box office is the extreme case: 919 of 1,989 films have a
revenue. "Average Box Office Revenue by Genre" describes that half, which leans to recent and
big releases.
- A one-line footnote in `ChartBlock` (`coverage={{ known, total, what: 'revenue' }}`):
  "Based on 919 of 1,989 movies with known revenue". Each chart's compute already knows both
  numbers. It goes into the PNG header band and the data table caption too.
- Average charts show the sample size per bar in the tooltip and the data table
  ("7.8 avg · 12 films"). The wrapper side is `stats-honest-averages`' `extras` (Batch J P2.2 keeps only the doughnut share).

### P1.2 Rankings by average reward small samples ✅ Done (`stats-honest-averages`)
*✅ Done (`stats-honest-averages`).*
*Rule decided 2026-12-11: the split rule below, not the Bayesian average.*
The #1 "Highest Rated Director" averages 9.3 over films with 1–5 votes each (10.0 from a single
vote, three times). `MIN_FILMS = 2` counts films, not votes, and a Bayesian average over film
count still keeps that director first (8.25). Of the 1,685 rated films, 629 have fewer than 50
votes, and they average 5.93 against 6.78 for the rest. But a global vote floor would erase whole
languages: Kannada has 265 rated films, 5 of them with 50+ votes.
- **Person rankings** (Highest Rated Directors / Actors) average only films in `ratingPool`
  (≥ `MIN_VOTES_FOR_RATING` 50 votes, the cutoff dropped when < 10 qualify). That's the rule
  the Dashboard's Top Rated and the Top 10 Explorer already use, so the three agree. Keep the
  2-film minimum and say both in the title ("2+ films with 50+ votes").
- **Category averages** (genre, language, year, runtime bucket) keep every rated film, so
  regional cinema stays visible. They need a minimum of 5 rated films per category (Western 3,
  TV Movie 4 drop out of "Average Vote by Genre"), and show n (P1.1).
- The rule lives once in `statsHelpers.ts` (e.g. `rankedAverages(movies, keysOf, { pool, minFilms })`
  on top of `averagesBy`), unit-tested.

### P1.3 Charts of films should open the film, and every category should drill down ✅ Done (`stats-film-clicks`, `stats-tabs-regroup`)
*✅ Done (`stats-film-clicks`; language and country bars by `stats-tabs-regroup`).*
Top 50 Longest, Top 20 Gross / Budget / Profit / ROI and the vote scatter are lists of
**movies**, but clicking a bar or point does nothing. They are the most natural "who is that?"
clicks on the page.
- Film bars and points open the Stats drawer (`useOpenMovie()`, ✅ `stats-explore-tab`). Each
  dataset keeps its `Movie` objects next to the labels, as the scatter already does with
  `pointLabels`. The data table rows (✅ `stats-chart-data`) get the same action.
- Category charts that can't be clicked yet drill down through their facet, which has existed
  since 0.19.0: Top 15 Actors and Highest Rated Actors (`actors`), Movies by Production
  Company (`companies`), Movies by Country (`countries`), the language chart (`languages`,
  after P2.4 makes it a bar). "Other" stays plain (`isDrillableLabel`).
- "Average Vote by Genre" and "Average Box Office Revenue by Genre" pass no `isClickable`. That
  works today because every label is a real genre, but use `drillableLabelAt` like the rest.

### P1.4 The scatter can't show what it's for ✅ Done (`stats-film-clicks`)
*✅ Done (`stats-film-clicks`).*
*Verified 2026-12-11: vote counts run from 1 to 36,854, median 65.*
"Vote Count vs Vote Average (outlier check)" puts vote count on a linear x-axis, so almost every
point is pressed against the left edge.
- **Logarithmic x-axis** (register `LogarithmicScale` in `main.tsx`; check the
  `vendor-charts` size with `check:bundle`).
- Shade the `< MIN_VOTES_FOR_RATING` zone as "too few votes to trust" (the `ratingPool` rule
  P1.2 uses). That zone is where the 10.0-from-one-vote films sit. With the shading this chart
  also covers P3.3's "hidden gems" quadrant (high rating, above the floor, few votes). The band
  is an inline plugin in `ScatterChart` (Batch J P3.3 moved here).
- Points open the film (P1.3).

---

## P2 — clear value, more design needed

### P2.1 Box office: flops and budget vs revenue ✅ Done (`stats-tabs-regroup`)
*✅ Done (`stats-tabs-regroup`).*
*Trimmed 2026-12-11: no inflation adjustment (92% of revenue-known films are from 2000 on, and
the CPI table would need a hand update each year), no junk-value filter (3 suspect rows, 2
already below the ROI floor).*
- **Biggest flops**: the 20 lowest profits (revenue − budget < 0) with a minimum budget (the
  `MIN_BUDGET_FOR_ROI` $100K floor). There are 72 loss-making films. `topProfitData` already
  colours negatives with `CHART_NEGATIVE`, but a top-20-by-profit list never contains one.
- **Budget vs revenue scatter** (log–log, the 854 films with both) with a break-even line
  (revenue = budget) and a 2.5× "rule of thumb" line (the same inline plugin). It shows hits,
  flops and outliers in one picture; points open the film (P1.3).

### P2.2 Median revenue by genre ✅ Done (`stats-tabs-regroup`)
*✅ Done (`stats-tabs-regroup`).*
*Trimmed 2026-12-11: revenue only.* A genre's mean revenue is dominated by its few blockbusters.
Show the median (`medianBy` next to `averagesBy`, unit-tested), or draw both (bar = median,
dot = mean). Retitle the chart to match. Runtime by decade isn't skewed enough to need it.

### P2.3 Re-cut the "Runtime & Geography" tab ✅ Done (`stats-tabs-regroup`)
*✅ Done (`stats-tabs-regroup`).*
*Decided 2026-12-11: keep six tabs, regrouped.*
```
 Overview   … Movies by Language (bar) · + Movies by Country (from Runtime, as a bar)
 People     unchanged (+ collaborations, P2.5); company stays here
 Ratings    language average as a bar (P2.4)
 Runtime    + Runtime distribution · Avg vote by length · Avg runtime by decade · Longest films
            (tab renamed "Runtime"; key `runtime` unchanged, so old ?tab= links still work)
 Box Office + flops · budget vs revenue (P2.1)
 Explore    Genre Distribution stays the one genre-count chart on Stats
```
- **Runtime distribution** (new): count bars over `RUNTIME_BUCKETS`, clickable like the vote
  distribution (`bucketToRange(bucket, 1, runtimeMax)`). 120–150 min holds 846 of 1,897 films:
  the catalogue's long-film lean is the tab's headline and isn't shown anywhere today.
- The genre polar is dropped: Explore's "Genre Distribution" and the Dashboard doughnut
  already count genres.

### P2.4 Chart forms that read correctly ✅ Done (`stats-tabs-regroup`)
*✅ Done (`stats-tabs-regroup`).*
- **Polar area** (country) encodes value as radius, so a slice with twice the count looks about
  4× bigger by area and close values are hard to compare. Make it a sorted horizontal bar
  (clickable, readable labels) when it moves to Overview (P2.3).
- **Radar** for language averages implies a cyclic order between unrelated languages, and its
  shape changes with the arbitrary spoke order. Make it a sorted bar with n per bar (P1.1) and the
  5-film minimum (P1.2).
- After both, nothing uses `RadarChart`/`PolarAreaChart`: delete the wrappers and unregister
  `RadarController`, `PolarAreaController`, `RadialLinearScale` in `main.tsx`; re-run `check:bundle` and update `REQUIRED_CHUNKS`/budgets if they
  shift. A `dataviz` skill pass first.

### P2.5 People: collaborations ✅ Done (`stats-tabs-regroup`)
*✅ Done (`stats-tabs-regroup`: director × actor pairs).*
*Trimmed 2026-12-11: "lead roles only" dropped (1,852 films already store exactly the top 5
billed), the career view dropped (a director or actor filter on Movies, sorted by year, shows it).
Clickable actor bars moved to P1.3.*
- **Most frequent director × actor pairs** ("Rohit Shetty × Ajay Devgn: 8 films"; 772 pairs share
  2+ films), a horizontal bar of the top 15. Leave out a director acting in their own film
  ("V. Ravichandran × V. Ravichandran: 11" would top the list). A click drills down to
  `{ directors: [d], actors: [a] }`, which the Movies filters can already express (two facets).
  Under a Stats scope with a different director or actor, `mergeDrilldown` decides (it may show
  the inexpressible alert).
- Actor × actor pairs only if the director pairs prove interesting: 5 actors per film gives 10
  pairs a film, and the drill-down needs `actors` in "all" mode.

---

## P3 — nice to have / speculative

### P3.1 Pure per-tab models with unit tests ✅ Done (`stats-honest-averages`)
*✅ Done (`stats-honest-averages`: `peopleFigures`, `ratingsFigures`, `runtimeFigures`, `boxOfficeFigures`).*
Each tab computes 5–6 datasets inline in `useMemo`. Pull them into pure functions
(`computePeopleStats(movies)`, …) that return labels + values + films + coverage. Then
unit-test the rules there: unknowns skipped, null not 0, the P1.2 split rule, drill-down
matches count. Today only e2e canvas tests check them. Same direction as `computeDashboard`,
`overviewFigures` and `topNMetrics` (all done). Do it tab by tab inside whichever change
touches that tab (P1.1–P2.5), not as a change of its own.

## Open questions (Batch I2)
- None left: the category minimum (fixed 5 with a 3-category fallback) and the pairs form (a
  chart) were settled in the proposals.

---
---

# IDEAS — Batch J · Chart wrappers

Scope: `BUG_BACKLOG.md` §6 Batch J. Rows 44–51 (`Charts/BarChart`, `HorizontalBarChart`,
`LineChart`, `DoughnutChart`, `PolarAreaChart`, `RadarChart`, `MatrixChart`, `ScatterChart`) plus
their shared `chartHelpers.ts`; 774 lines today (with `chartTitle.ts` and `chartTable.ts` from
`stats-chart-data`). All are CR/SR/Fix ☑ (B139–B142 + B13/B26, `fix-chart-wrappers-review`).
Explored 2026-12-03, reviewed 2026-12-11 (table below); three changes implemented, tested and archived
2026-12-11 (0.22.0–0.22.1). Idea numbers are kept
from the first pass (other sections point at them), so the gaps are the removed ideas.

Already logged elsewhere (not repeated): chart data table / CSV / text alternative (Batch I1 P1.1,
✅ `stats-chart-data`), log axis + clickable scatter + reference band/lines (I2 P1.3, P1.4, P2.1 →
`stats-film-clicks`, `stats-tabs-regroup`), n per bar (I2 P1.1 → `stats-honest-averages`'
`extras`), polar/radar → bars (I2 P2.4 → `stats-tabs-regroup`), reduced motion (D P2.4, ✅),
palette checks (K P1.2).

```
            chartHelpers: useClickHandlers (useLatest) · NOT_CLICKABLE · formatNumber
            chartTitle:   role="img" name · useReportChartTable → ChartBlock "Show data" + CSV
                 │
   ┌──────┬──────┼───────┬─────────┬──────────┬────────┬──────────┐
   Bar   HBar   Line  Doughnut   PolarArea   Radar   Matrix    Scatter
   ✓clk  ✓clk   ✓clk   ✓clk       ✓clk       ✗clk    ✓clk      ✗clk → ✓ (stats-film-clicks)
                                  └── removed by stats-tabs-regroup ──┘
   keyboard: Stats ✓ (table row buttons) · Dashboard mini cards ✗ (no table)
   touch: one tap = tooltip + navigate in the same tap
   fonts: legends 'Segoe UI', ticks/tooltips Chart.js default (Helvetica/Arial)
```

## Review 2026-12-11: which Batch J ideas stay

Checked against the code as of 0.21.0 (the eight wrappers, `chartHelpers.ts`, `chartTitle.ts`,
`chartTable.ts`, `Dashboard.tsx`'s `MiniChartCard`, `main.tsx`, `vite.config.ts`, the e2e chart
helpers), and against the three proposed Batch I2 changes, which take over several ideas here.

**Proposed 2026-12-11** as three OpenSpec changes; all three implemented, tested and **archived 2026-12-11**. `chart-test-registry` went first, so the Batch I2
changes' tests can use it; `chart-readability` goes after the Batch I2 changes (same wrappers, and it sizes
their long-label charts); `dashboard-chart-access` can go any time after the registry:

| Change | Ideas |
|---|---|
| `chart-test-registry` | P2.4 (test infrastructure, no spec delta) |
| `dashboard-chart-access` | P1.1, P1.2 (touch hint settled: on every clickable chart) |
| `chart-readability` | P1.3 (key top end settled: the highest value shown), P2.1, P2.2, P2.3 |

| Idea | Verdict | Why |
|---|---|---|
| P1.1 Drill-downs are mouse-only | **kept, rewritten** | Decided 2026-12-11: the Dashboard gets Stats' data table (rows = drill-down buttons), not arrow-key navigation on the canvas. Stats is done (`stats-chart-data`). Only the three Dashboard mini charts are left, and `MiniChartCard` provides no `ChartTableContext`. |
| P1.2 On touch, a tap navigates before the tooltip | **kept, verified** | Chart.js listens to `touchstart` (shows the tooltip) and `click` (fires `onElementClick`) by default, so one tap does both. Open question settled: two taps. Detection changed: `evt.native.pointerType` isn't reliable on WebKit's `click`, so record the last `pointerdown` type instead. |
| P1.3 Heatmap: no colour key, zeros hidden | **kept, trimmed** | Still alpha 0.1–0.95 of one colour with no key. A 0 is alpha 0.1 (looks like "few"), and the shown value can now be a % (`stats-explore-tab`). The data table gives exact values, so numbers inside cells are optional (crowded on phones). |
| P2.1 One base options builder | **trimmed to fonts** | Confirmed: legends say `'Segoe UI'` (5 wrappers), ticks and tooltips use Chart.js's Helvetica/Arial, so one chart mixes two fonts. The rest of the duplication is 2 lines per wrapper, and after `stats-tabs-regroup` there are 6 wrappers, so a builder isn't worth it. |
| P2.2 Tooltips that answer the question | **trimmed** | "n per bar" moved to `stats-honest-averages` (`extras`). "One formatter for every wrapper" removed: no `BarChart`/`LineChart` shows money, and `extras.format` covers the rest. The doughnut share stays (Dashboard genres, People companies). |
| P2.3 Horizontal bars size themselves | **kept, grown** | Worse than noted: no wrapper sets `autoSkip`, so on "Top 50 Longest Films" (500 px, ~9 px per bar) Chart.js silently drops about half of the film names. `stats-tabs-regroup` adds long "Director × Actor" labels. |
| P2.4 Deterministic chart tests | **kept, decided** | Decided 2026-12-11: add the dev-only registry, use it in new tests (the Batch I2 changes add many), and migrate the 28 pointer-scan call sites only when a test is touched. The option-builder unit tests are dropped along with P2.1's builder. |
| P3.1 Show the selection after a drill-down | **removed** | Back already restores the tab, scope and scroll position (`stats-scope-in-address`, `ScrollToTop` skips POP), so the user keeps their place. A highlighted element has to survive a remount through `location.state`, which costs more than it gives. |
| P3.2 Move the matrix plugin off the landing chunk | **removed** | Measured: `chartjs-chart-matrix` is 3.5 kB min / ~1.4 kB gzip against a landing budget of 400 kB (about 331 kB used). Not worth a group exception, and `stats-tabs-regroup` removes more than that (radar, polar, radial scale). |
| P3.3 Annotation support | **removed (moved)** | The band and the two ratio lines are built into `ScatterChart` by `stats-film-clicks` / `stats-tabs-regroup` (an inline per-chart plugin). Average lines on bars and a "today" marker have no asking chart. |
| P3.4 Sparkline wrapper | **removed** | No card asks for one. It would add chart instances to the landing page, and the Dashboard already has a 10-year trend chart. |
| P3.5 Pattern fills | **removed** | There's no settings page to toggle them. Category charts have labelled legends and now data tables, and palette distinctness for colour-blind readers is K P1.2's check. |

---

## P1 — worth doing next

### P1.1 Dashboard mini charts are mouse-only ✅ Done (`dashboard-chart-access`)
*✅ Done (`dashboard-chart-access`).*
*Stats part ✅ Done (`stats-chart-data`). Decided 2026-12-11: reuse the data table, no canvas
keyboard navigation.*
The Dashboard's release trend, genre doughnut and rating distribution drill down only on a
canvas click. `MiniChartCard` names the canvas but provides no `ChartTableContext`, so the
wrappers report their figures to nobody.
- Extract the table part of `ChartBlock` (toggle button, captioned `<table>`, row buttons, CSV
  button) into a shared `ChartDataTable` (or a `useChartTable()` hook + component).
  `MiniChartCard` provides `ChartTableContext` and renders a compact "Show data" toggle.
  The rows drill down exactly as the chart does (`isClickable` respected, "Other" plain).
- Landing-bundle cost: the table component moves onto the landing route. Check it with
  `check:bundle` (expected ~1 kB gzip) and keep `ChartBlock`'s PNG export on Stats.
- Spec: extend accessible-ui "Chart figures can be read as a table" from "every chart card on
  the Stats page" to the Dashboard charts too.

### P1.2 On touch, a tap navigates before you can read the tooltip ✅ Done (`dashboard-chart-access`)
*✅ Done (`dashboard-chart-access`).*
*Verified from Chart.js's defaults (`events` includes `touchstart` and `click`). Open question
settled 2026-12-11: two taps.*
On a phone, one tap shows the tooltip and runs the drill-down at once, so the user lands on
`/movies` without seeing the value. Nothing hints that the chart can be clicked, either: the
cursor is the only hint, and a touch screen has none.
- Two-step on touch, inside `clickHandlers` (so every clickable wrapper gets it): the first tap
  on an element makes it active (tooltip shown) and stores its index; a second tap on the same
  element drills down; a tap elsewhere clears. Mouse and pen keep one click.
- Detect touch from the last `pointerdown`'s `pointerType`, recorded by a listener on the
  canvas, not from `evt.native.pointerType`. Chart.js hands over the `click` event, and WebKit
  doesn't reliably make that a `PointerEvent`.
- A one-line hint under clickable charts: "Tap a bar twice to see those movies" on touch,
  "Click a bar to see those movies" otherwise (`ChartBlock` and `MiniChartCard`). The cursor
  stays too, since e2e relies on it.
- e2e: the `webkit-mobile` smoke project can cover one two-tap drill-down.

### P1.3 The heatmap has no colour key and hides zeros ✅ Done (`chart-readability`)
*✅ Done (`chart-readability`).*
`MatrixChart` colours cells with alpha 0.1–0.95 of `CHART_PRIMARY`, with no key. A 0 cell
(alpha 0.1) reads as "a few", the lightest shades almost vanish on the light theme, and since
`stats-explore-tab` the shown value may be a share (% of decade / % of genre), which a reader
can't decode from the shade.
- Zero cells drawn empty (no fill, a hairline border), so "none" is distinct from "few".
- A key under the chart: a gradient strip from the lowest to the highest shown value, labelled
  in the current unit ("0 – 120 movies", "0 – 38%"). An HTML element under the canvas, so it's
  readable text and no plugin is needed.
- A sequential ramp that doesn't depend on the page background (two-hue, light → dark, checked
  with the dataviz validator) instead of alpha over the theme.
- Numbers inside the cells: optional, only when a cell is at least ~36 × 20 px (desktop). The
  data table already gives exact values.

---

## P2 — clear value, more design needed

### P2.1 One chart font ✅ Done (`chart-readability`)
*✅ Done (`chart-readability`).*
*Trimmed 2026-12-11: the base options builder is dropped.*
Legends set `font.family: 'Segoe UI'` (5 wrappers), and ticks and tooltips fall back to Chart.js's
`'Helvetica Neue', Helvetica, Arial`, so one chart mixes two fonts. Segoe UI also exists only on
Windows.
- Set `ChartJS.defaults.font.family` once in `main.tsx` to the app's stack (the `body` font in
  `index.css`, read with `getComputedStyle` or kept as one constant next to the ConfigProvider
  `fontFamily`), and delete the per-wrapper `family`. `ChartBlock`'s PNG title band
  (`"Segoe UI", sans-serif`) uses the same constant.

### P2.2 Doughnuts show the share ✅ Done (`chart-readability`)
*✅ Done (`chart-readability`).*
*Trimmed 2026-12-11: n per bar → `stats-honest-averages`. One formatter prop per wrapper:
removed.*
A part-of-whole chart's question is "what share?", but the doughnut tooltip gives only the
count, and the legend shows no values.
- Tooltip "Drama: 412 (21%)", the share of the chart's total (Other included), in
  `DoughnutChart` (Dashboard genres, People companies).
- The data table gets a "Share" column (the `extras` mechanism from `stats-honest-averages`).

### P2.3 Horizontal bars size themselves and keep every label ✅ Done (`chart-readability`)
*✅ Done (`chart-readability`).*
*Grown 2026-12-11: Chart.js's `autoSkip` silently drops labels today.*
`HorizontalBarChart` takes a fixed `height`. On "Top 50 Longest Films" (500 px) each bar gets
about 9 px, so the category axis's default `autoSkip` hides about every other film name, and
the bars without a label can only be identified by hovering.
- Height from the item count (`max(min, n × 22 px)`) unless one is passed; `ChartBlock`'s
  `height` follows it.
- `autoSkip: false` on the category axis once each bar has room for its label.
- Truncate y labels to ~28 characters with "…" in the tick callback. The full name stays in
  the tooltip and the data table. This matters for film names and `stats-tabs-regroup`'s
  "Director × Actor" pairs.

### P2.4 Deterministic chart tests ✅ Done (`chart-test-registry`)
*✅ Done (`chart-test-registry`).*
*Decided 2026-12-11: yes, used for new tests, migrated gradually.*
E2E finds chart elements by scanning the canvas for the pointer cursor (`findPointer`,
`pointerRuns`, `clickVerticalBar`, `isPointerAt`; 28 call sites in `tests/app.spec.ts`). That is
slow and tied to pixel layout, and it once hit a neighbouring year under a loaded parallel run.
- A dev-only registry: each wrapper registers its Chart.js instance in `window.__charts` under
  its card title, inside `if (import.meta.env.DEV)` so the production build drops it. e2e runs
  on the Vite dev server, so the registry is there. Check with `check:bundle` that it's
  absent from `dist`.
- `tests/helpers.ts`: `chartElementPoint(page, title, index)` reads
  `getDatasetMeta(0).data[index]` → page coordinates, and `clickChartElement(page, title, index)`.
- Use them in new tests (the three Batch I2 changes add many). Move old tests over only when
  they're touched. Keep one smoke test that checks the cursor and the click agree
  (`clickHandlers` relies on that).

---

## P3 — nice to have / speculative

(none left after the 2026-12-11 review)

## Open questions (Batch J)
- None left: the touch hint shows on every clickable chart, and the heatmap key ends at the highest
  value shown (settled in the proposals).

---
---

# IDEAS — Batch K · Remaining utils + types

Scope: `BUG_BACKLOG.md` §6 Batch K. Rows 53 (`utils/statsHelpers.ts`), 56 (`chartTheme.ts`),
57 (`formatDate.ts`), 58 (`languages.ts`), 59 (`path.ts`), 60 (`poster.ts`), 61
(`types/movie.ts`), 75 (`slugify.ts`). All are CR/SR/Fix ☑ (B143–B151; B146/B147
were open at review time, `fix-utils-types-review`). Explored 2026-12-03; reviewed 2026-12-11
(below); all three proposed changes implemented, tested and archived 2026-12-12 (0.23.0). **(verify)** = from reading the code. Checked against the real CSV
(1,989 rows): every `Language` code is in `LANGUAGE_MAP`, and no name collides with
`Other`/`Unknown`/`constructor`.

Already logged elsewhere (not repeated): parsed-numbers layer `movieNumbers()` (Batch E P2.2, ✅ `movie-numbers-layer`),
rating-ranking rule + median revenue (I2 P1.2, P2.2, ✅), single theme-token source (D P2.3), unknowns-last
comparator (H P1.2, ✅). The CPI table (I2 P2.1) was dropped on review 2026-12-11.

```
 statsHelpers.ts (280 lines, as of 0.22.1)
   ├─ aggregation   splitNames · groupByField · averagesBy · medianBy · topBy/topN · topNWithOther
   │                (groupByField/averagesBy/medianBy accumulate into plain {} → P1.3)
   ├─ drill labels  isDrillableLabel · drillableLabelAt · continuousYears
   ├─ buckets       Bucket · bucketIndexOf · countIntoBuckets · bucketToRange   ←┐ definitions in
   ├─ votes         VOTE_STEP/MAX · ratingPool · MIN_VOTES…                      │ chartBuckets.ts
   ├─ figures       Coverage · coverage · qualifyingCategories · FigureSeries · topFilms · filmSeries
   ├─ chart data    bars · makeDoughnut   (runtime import of CHART_PALETTE)
   └─ money         formatRevenue (parseVote/parseRevenue re-exported from movieNumbers)
 types/movie.ts: Movie · CATALOGUE_COLUMNS · EXTRA_COLUMNS · FilterState
```

## Review 2026-12-11: which Batch K ideas stay

Checked against the code as of 0.22.1 (`statsHelpers.ts`, `chartTheme.ts`, `chartBuckets.ts`,
`languages.ts`, `poster.ts`, `slugify.ts`, `formatDate.ts`, `movieNumbers.ts`, the Stats tabs and
`Dashboard.tsx`, `server/__tests__/tmdbRow.test.ts`) and the real CSV.

**Proposed 2026-12-11** as three OpenSpec changes, in this order (they touch the same file). The palette was
run through the dataviz validator first: the current one fails four of five gates in both themes
(adjacent plum ↔ sky deutan ΔE 1.1, amber ↔ terracotta ΔE 6.8 with normal vision, seven colours too
grey); the reference palette's dark steps, rotated to start at violet, pass every gate on both
surfaces, wrap-around pair included:

| Change | Ideas | Status |
|---|---|---|
| `stats-aggregation-safe-keys` | P1.3 (B297) | archived 2026-12-12 |
| `chart-palette-validated` | P1.1, P1.2 (new palette; aqua/orange signed pair, not red/green; "Other" a per-theme grey) | archived 2026-12-12 (screenshot check found B304–B308, none a palette problem) |
| `stats-helpers-tidy` | P2.1, P2.2 (no spec delta; direct imports, no re-exports) | archived 2026-12-12 |

| Idea | Verdict | Why |
|---|---|---|
| P1.1 One category, one colour | **kept, trimmed** | Only two charts colour categories by slot: the Dashboard genre doughnut (always the whole catalogue, so its colours never move) and People's company doughnut (scoped, legend-labelled). Ranking colours over the whole catalogue isn't worth it for one chart. What's left: "Other" in a fixed neutral, and Overview's language and country bars, which still pass the whole `CHART_PALETTE` to one series (against the "one colour per single-series chart" rule; the axis already names each bar). |
| P1.2 Check the palette | **kept, verified** | No test covers `CHART_PALETTE` (`chartTheme.test.ts` checks only the ramp). Violet (slot 4) and sky (slot 5) are adjacent and close to indigo (slot 0); an 8-slice doughnut uses all three. |
| P1.3 Plain-object aggregations | **kept, verified (bug)** | Ran it: `groupByField` on a genre `constructor` gives `'function Object() { [native code] }1'`, `toString` likewise, `__proto__` disappears; `averagesBy` returns `{}` for both (the values are lost). `medianBy` has the same pattern. `topNWithOther`'s `Object.fromEntries` is safe. The tie-break part is dropped: "ties keep catalogue order" is the app-wide convention (Dashboard, Top 10, rankings). |
| P2.1 Split `statsHelpers.ts` | **kept, trimmed** | A full five-file split is churn for no behaviour change. Two moves still pay: bucket functions next to their definitions in `chartBuckets.ts`, and the chart-data builders (`bars`, `makeDoughnut`, P1.1's "Other" colour) into their own file, so the pure helpers stop importing the palette at runtime. |
| P2.2 One column schema | **removed** | The Python copy is gone (0.14.0) and parity is already tested: `tmdbRow.test.ts` checks `NEW_FILE_COLUMNS` holds `CATALOGUE_COLUMNS` + `EXTRA_COLUMNS` + `Date Added` and equals the template header. Extra columns are read with `movieField()`. A JSON schema plus generator costs more than the one remaining copy (the README table). |
| P2.3 Dates as data | **removed (done)** | `movie-numbers-layer` did it: `movieNumbers().releaseTime`, `releaseCutoff(today)`/`isReleased` handle the UTC-midnight day, `formatDateDDMMYYYY` uses a regex and no `Date`, and lint/CLAUDE.md forbid parsing elsewhere. |
| P2.4 Leftover parameters and tokens | **kept, trimmed** | `getCardStyle(_isDark?)` still ignores its argument, with 7 call sites passing one. `StatsCounters` is gone (`stats-overview-honest`). The `SPACING`/`FONT_SIZE` lint rule is dropped: CLAUDE.md already settles it (use them only where a raw number matches exactly). |
| P3.1 `Intl.DisplayNames` | **removed** | The table covers every code in the real CSV, the saving is ~1.5 kB gzip against a landing budget with ~70 kB to spare, and engine-provided names could change what the language search matches. |
| P3.2 Sentinel labels | **removed** | No real name is "Other"/"Unknown", and changing `topNWithOther`'s shape touches every category chart. P1.3 covers the real hazard of user data as keys. |
| P3.3 Generated poster placeholders | **removed** | 30 of 1,989 rows have no poster (1.5%); one fallback image is enough. |
| P3.4 Accent-safe slugs | **removed** | `slugify` only names chart PNG/CSV files, and every chart title is a fixed English string in the code ("Decade × Genre" → `decade-genre` is fine). |
| P3.5 Locale-aware formatting | **removed** | A one-person app; the entry itself said it's only worth it if shared. |

---

## P1 — worth doing next

### P1.1 "Other" in a fixed colour; single-series bars in one colour ✅ Done (`chart-palette-validated`)
*✅ Done (`chart-palette-validated`).*
*Trimmed 2026-12-11: whole-catalogue colour ranks dropped.*
- `makeDoughnut` gives "Other" a fixed neutral (a ninth, non-palette colour, checked like the
  palette in P1.2) instead of whichever slot it lands on, so "everything else" never looks like a
  category. Same for "Unknown" if a doughnut ever shows it.
- Overview's "Movies by Language" and "Movies by Country" bars pass `CHART_PALETTE` as one
  series' `backgroundColor`; give them one entry, like every other single-series chart.

### P1.2 Check the palette, don't trust it ✅ Done (`chart-palette-validated`)
*✅ Done (`chart-palette-validated`): the old palette failed; replaced by a measured one.*
`CHART_PALETTE` has three blue-violet neighbours: indigo `#7C93E0` (slot 0), violet `#8E8FC7`
(slot 4) and sky `#6FA8C9` (slot 5). In an 8-slice doughnut (Dashboard genres, People companies)
those may be hard to tell apart, especially for colour-blind readers, and the same mid-tone
colours serve both the dark and the light background.
- Run the palette through the dataviz skill's validator (pairwise ΔE under deuteranopia/
  protanopia simulation, contrast against `--export-bg` on both themes). Reorder so adjacent
  slots differ most, or adjust the weakest pair.
- Add a unit test in `chartTheme.test.ts` that locks the checked properties (minimum pairwise
  distance, P1.1's "Other" neutral included) so a later palette edit can't silently regress.

### P1.3 Aggregations on plain objects break on `constructor`/`toString`/`__proto__` ✅ Done (`stats-aggregation-safe-keys`)
*✅ Done (`stats-aggregation-safe-keys`, B297).*
*Verified 2026-12-11 (ran it). A bug, not only an idea: log it as the next B-ID when proposed.*
`groupByField`, `averagesBy` and `medianBy` accumulate into `{}` keyed by user data (genres,
companies, actors, directors). `acc['constructor'] ?? 0` returns `Object`, so the count becomes
the string `'function Object() { [native code] }1'`; `__proto__` re-parents the object and the
key vanishes; `averagesBy` loses both keys entirely. Names come from TMDB and hand edits.
- Accumulate in a `Map` and return `Object.fromEntries(map)` (safe: it defines own properties),
  keeping the public return shape. Unit test with those three names in each function.

---

## P2 — clear value, more design needed

### P2.1 Two moves out of `statsHelpers.ts` ✅ Done (`stats-helpers-tidy`)
*✅ Done (`stats-helpers-tidy`): direct imports, no re-exports.*
*Trimmed 2026-12-11: no full split.*
- Bucket functions (`Bucket`, `bucketIndexOf`, `countIntoBuckets`, `bucketToRange`) move into
  `chartBuckets.ts` beside `RATING_BUCKETS`/`VOTE_BUCKETS`/`RUNTIME_BUCKETS`.
- Chart-data builders (`bars`, `makeDoughnut`, P1.1's neutral) move to a `chartData.ts`, so the
  pure helpers no longer import `CHART_PALETTE` at runtime.
- `statsHelpers.ts` re-exports both at first, so no call site has to change in the same change.

### P2.2 Drop `getCardStyle`'s ignored parameter ✅ Done (`stats-helpers-tidy`)
*✅ Done (`stats-helpers-tidy`).*
*Trimmed 2026-12-11: `StatsCounters` is already gone; the spacing lint rule is dropped.*
`getCardStyle(_isDark?)` no longer branches, but 7 call sites still pass `isDark`. Drop the
parameter and the arguments (mechanical; the type checker finds stragglers), and the CLAUDE.md
note that it's "kept only for call-site compatibility".

---

## P3 — nice to have / speculative

(none left after the 2026-12-11 review)

## Open questions (Batch K)
- None left: colours stay by slot (only "Other" fixed), the column lists keep their parity tests,
  and `SPACING`/`FONT_SIZE` stay as CLAUDE.md describes.

---
---

# IDEAS — `requirements.txt` / `requirements-dev.txt`

> **Moot since 2026-12-08:** both files were deleted with the Python tools (`retire-python-tools`). Kept for history only. The same applies to `.env.example` P2.4 and the Python halves of package-lock P1.2 and Batch O P1.3.

Scope: the Python dependency files. `requirements.txt` is 2 unpinned lines (`requests`,
`python-dotenv`). `requirements-dev.txt` is 3 comment lines plus `ruff==0.17.3`. Neither is in the
§6 tracker. Explored 2026-12-04; nothing implemented. **(verify)** = checked locally.

Already logged elsewhere (not repeated): no pins and no lock, `pip-audit`, `pyproject.toml` with
`requires-python >= 3.10` (Batch B P2.6); pyright/mypy, `hypothesis`, `coverage.py` as dev deps
(Batch N's old P2.2, moot).

```
 requirements.txt ──▶ movie-search.py ──── tkinter (stdlib, but needs an OS package on Linux)
   requests  ─────┐   backfill_posters.py
   python-dotenv  │   catalogue_io.py ──── from urllib3.util.retry import Retry  ← not declared
                  └── urllib3 (transitive) ┘
 requirements-dev.txt ──▶ CI: pip install both → ruff check (no config file) → unittest (3.13 only)
```

---

## P1 — worth doing next (undeclared deps, reproducibility)

### P1.1 `urllib3` is imported but not declared
`catalogue_io.py:26` does `from urllib3.util.retry import Retry`, and `:100–103` uses
`allowed_methods=` (urllib3 ≥ 1.26; it was `method_whitelist` before). It only works because
`requests` pulls in urllib3 (2.3.0 here **(verify)**). Changes to requests' urllib3 range, or a
urllib3 3.x API change to `Retry`, would break the import with no requirement to point at.
- Declare `urllib3>=1.26,<3` explicitly (or use `requests.adapters.Retry`, which re-exports it,
  so there's one dependency to track).

### P1.2 Python tests need the runtime deps, and nothing says so up front
`tests/python` imports `backfill_posters` → `dotenv`, `requests`. Run `python -m unittest` in a
bare env and it fails at import, not with a clear message. The dev file's comment says "needs
requirements.txt installed", but nothing enforces it.
- Make `requirements-dev.txt` start with `-r requirements.txt`, so one install covers dev and
  CI (CI then runs `pip install -r requirements-dev.txt`).

### P1.3 Install into a venv, not the global or base env
README `pip install -r requirements.txt` (`README.md:177`, `:396`) installs into whatever Python
is active. Here that's the Anaconda base env **(verify)**, so it shares packages with everything
else on the machine. `.gitignore` already expects `.venv/`, but the README never creates one. Add
`python -m venv .venv` + activate (Windows and POSIX lines) before the install.

### P1.4 Ruff runs with defaults only
There's no `ruff.toml` or `[tool.ruff]` **(verify)**, so `ruff check` uses its default rule set
(pyflakes + a pycodestyle subset). The pin makes it reproducible but not strict. Add a config:
`target-version = "py310"`, plus `I` (imports), `B` (bugbear), `UP` (pyupgrade), `S` (bandit:
subprocess, `requests` without timeout) and `SIM`. Optionally `ruff format --check`. That gives
the Python side a lint level comparable to the TS side's `--max-warnings 0` ESLint.

---

## P2 — valuable (supply chain, upkeep, one-command dev)

### P2.1 Dependabot / Renovate for every ecosystem
**→ Merged into Batch O P1.3** (Dependabot for `npm`, `pip` and `github-actions`, SHA-pinned
actions). The pip part is the only thing that surfaces Python advisories today.

### P2.2 npm scripts for the Python side
**→ Merged into Batch O P2.4** (`npm run verify`, which now lists `py:lint` / `py:test`).

### P2.3 Test the oldest supported Python too
CI runs 3.13 only. If the floor is 3.10 (Batch B P2.6), add a `[3.10, 3.13]` matrix for the two
Python steps (seconds each), or 3.10 code could quietly start using 3.11+ features (`tomllib`,
`ExceptionGroup`, `typing.Self`). Add a `.python-version` file for local tools (pyenv, uv).

### P2.4 Declare the hidden system dependency
`movie-search.py` needs `tkinter`, which isn't pip-installable: Linux needs `python3-tk`, and
some minimal or Homebrew Pythons lack it. Document it next to the requirements, and have the
script print a one-line hint when `import tkinter` fails, instead of a traceback.

---

## P3 — speculative (fewer dependencies, modern tooling)

### P3.1 PEP 723 inline script metadata + `uv run`
Each script declares its own deps in a `# /// script` header (`requires-python`,
`dependencies = ["requests>=2.31", "python-dotenv>=1"]`). `uv run movie-search.py` then builds a
cached, isolated env on the fly. That means no venv step, no global install, and the right
Python. `requirements.txt` stays for pip users, or gets generated from the headers.

### P3.2 Zero runtime dependencies
**Removed.** Was merged into Batch B P3.4 (stdlib-only tools), which the 2026-12-08 review
dropped: it trades one small dependency for a hand-written `.env` parser and retry loop.

### P3.3 Generate the requirements from one source
If `pyproject.toml` lands (Batch B), `requirements*.txt` become *outputs* (`uv export` /
`pip-compile`), kept in sync by a CI check (`git diff --exit-code` after regenerating), like the
template-from-seed idea. Contributors edit one file.

## Open questions (requirements)
- Keep `requests` + `python-dotenv` (well tested), or go zero-dependency (P3.2)?
- pip + venv + lock (Batch B P2.6), or `uv` with PEP 723 headers (P3.1)? These pick different
  file layouts, so choose once.
- Which Python floor: 3.10 (what the annotations need), or match CI's 3.13 and say so?

---
---

# Single ideas from open sections

### Batch N (old) P2.2 Python test depth to match the TS side — *moot*
*Moot since 2026-12-08: `catalogue_io.py` and its tests were deleted (`retire-python-tools`).
L P1.1's round-trip properties now cover the only writer.*
`test_catalogue_io.py` (454 lines) is example-based with ruff as the only static check.
- Type-check `catalogue_io.py` and the tests in CI (`pyright` or `mypy --strict` on that one
  module first; it's the shared I/O core), pinned in `requirements-dev.txt`.
- `hypothesis` (dev-only) for the same round-trip properties as L P1.1, so both writers are
  checked against identical properties, not only identical fixtures.
- `coverage.py` with a floor for `catalogue_io.py`.

### `README.md` P2.6 Python prerequisites stated — *moot*
*Moot since 0.14.0: the project needs only Node.*
Getting Started says Node 22.22+. Python's version (3.10+ by the annotations, CI 3.13), the
Tkinter requirement and the venv are never mentioned (requirements P1.3, P2.3, P2.4).
