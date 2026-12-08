# MovieDash v2

A full-stack movie analytics dashboard: a React frontend backed by an Express API, serving data from a local CSV. Browse, filter, and explore a movie dataset through an interactive table and rich statistics visualisations — with a light/dark theme toggle.

[![CI](https://github.com/SanjayJoshi116/movie-dash-v2/actions/workflows/ci.yml/badge.svg)](https://github.com/SanjayJoshi116/movie-dash-v2/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/SanjayJoshi116/movie-dash-v2)](./LICENSE)
![React](https://img.shields.io/badge/React-19-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6)
![Ant Design](https://img.shields.io/badge/Ant%20Design-5.24-1677ff)

**Highlights:** Table/grid movie catalogue with poster art · add, refresh, bulk-delete or undo-delete movies without leaving the browser (TMDB search by title, actor or director) · 6 analytics tabs with click-to-filter drill-down, a global year-range slider, and per-chart PNG export · mobile bottom nav · hardened Express API (helmet, rate limiting, CORS allowlist) with gzip + caching · CSV export · 161 Playwright E2E + 188 server API + 64 frontend unit + 43 Python tool tests · light/dark theme · filter state persisted per-session

No hosted demo — this project runs locally against your own CSV dataset. See [Getting Started](#getting-started).

---

## Screenshots

| Dashboard | Statistics |
|---|---|
| ![Dashboard](./docs/screenshots/dashboard.png) | ![Statistics Overview](./docs/screenshots/stats-overview.png) |

| Movie Detail Drawer | Mobile |
|---|---|
| ![Movie drawer](./docs/screenshots/movie-drawer.png) | ![Mobile view](./docs/screenshots/mobile.png) |

---

## Features

Dashboard, Movies, and Statistics are split into separate pages (`/`, `/movies`, `/stats`) rather than one crowded screen — a landing summary, the filterable catalogue, and deep-dive analytics each get their own layout and loading state instead of competing for space. All three, plus every other breakpoint-dependent element (sidebar/bottom-nav, drawer widths, table columns), are responsive via Ant Design's `Grid.useBreakpoint()` — see [Known gotchas](./CLAUDE.md#known-gotchas) for why there are no `@media` queries in the codebase.

### Dashboard (`/`)
- Landing summary: stat cards (total movies — hero-styled, average rating, average runtime, total box office), each with an icon
- Highlight cards — top rated, most popular, newest release — with a poster thumbnail; clickable/keyboard-activatable to open that movie's detail drawer
- Total Box Office stat card is clickable, jumping straight to the Stats page's Box Office tab
- Recent Releases list with poster thumbnails, keyboard-accessible (`Enter`/`Space`) like the rest of the app
- Trend/breakdown mini-charts (release year, genre, rating distribution) are clickable — clicking a data point/slice/bar jumps to Movies pre-filtered to that year, genre, or rating range (years and bars with no movies aren't clickable)
- Skeleton placeholder layout while data loads, instead of a bare spinner; the page heading stays above it (and above a load error), so the tab title and screen-reader focus are right in every state
- Empty state (0 movies) shows a "Go to Movies" CTA instead of zeroed-out stat cards/charts
- CTA cards linking through to Movies and Stats

### Movies (`/movies`)
- Table or grid view, toggled with a `Segmented` control — grid shows poster cards (up to 6/row on wide screens) with its own sort dropdown (name, year, rating, runtime), table is the dense sortable list
- Always-visible search box (name, director, actor, genre, production company/country, release year, language; accents ignored, so `amelie` finds *Amélie*) plus a **Filters** button — clicking it opens a right-side drawer with grouped Category filters (language, genre, director) and Range filters (year, vote average, runtime, box-office revenue), so the page stays uncluttered until you need it. Moving one slider handle never changes the other end, the revenue slider steps by a readable amount from the keyboard, and search ignores leading/trailing spaces
- The Filters button shows a small dot when any filter is active
- Removable filter chips summarising every active filter, plus a one-click "Clear all", shown directly on the page (no need to open the drawer); each chip's remove button is reachable by keyboard
- Filter state persisted for the tab/session (`sessionStorage`) — survives navigating away and back, resets on a new tab or browser restart
- Sortable columns, pagination (5 / 10 / 20 / 50 per page) in table view
- Click any row/card to open a detail drawer with full movie info, vote count, and popularity score — rows/cards are keyboard-accessible (`Enter`/`Space`) with `aria-label`s
- Export filtered results to CSV (UTF-8 with BOM, so Excel shows accented titles correctly; formula-like cells and column names guarded). The file is `movies-filtered-N.csv` while a search/filter is active, else `movies-N.csv`; the button explains itself on hover, on keyboard focus and to screen readers
- **Add Movie** button opens a modal to search TMDB (by movie name and/or an actor or director — when a name matches several people it shows whose films you're seeing and lets you pick another — optionally narrowed by release year) and import a result straight into the running catalogue — no restart, no leaving the browser. Requires `TMDB_API_KEY` in `.env` (see [Where to get the data](#where-to-get-the-data--tmdb-api)); `movie-search.py` remains available for bulk/offline imports.
- Detail drawer has a **Delete** button (confirm required) to remove a movie from the catalogue. The notice that follows offers **Undo** for 10 seconds (the server remembers the last 20 deletes until it restarts)
- Tick rows in table view to **Refresh from TMDB** (updates votes, revenue, posters and other TMDB values in place; your own columns and any value TMDB no longer reports are kept) or **Delete** them in one go; the drawer has its own **Refresh from TMDB** button
- **Download catalogue file** saves `src/movies.csv` exactly as stored (every row and column, BOM and line endings kept), unlike Export CSV. Before every full rewrite (a delete) the server also copies the file to `src/.backups/movies.<timestamp>.csv` and keeps the newest 5; if that copy fails, the delete is refused and the file is left as it was
- Posters load at a size suited to where they are shown (a small TMDB size for thumbnails and cards, plus a 2x variant for sharp screens) instead of the stored `w500` file everywhere; the stored `Poster URL` is never rewritten
- Sidebar auto-collapses to icon rail below 768px (Ant Design `md` breakpoint); manual toggle (a keyboard-operable "Collapse/Expand sidebar" button) still works within a breakpoint
- Below the `sm` breakpoint the sidebar is replaced by a fixed bottom nav bar, table/drawer widths go full-screen, grid view is the default, and table columns (Genres, Actors, Production Company, Country) progressively hide to fit narrow viewports

### Statistics — 6 tabs
A global Release Year Range slider at the top of the page scopes every tab to a chosen year span at once, with a "Reset" button once it's been narrowed. Most charts are clickable — clicking a bar/slice/point jumps to Movies pre-filtered to that value (genre, language, director, vote range, runtime bucket, decade). Every chart card has a PNG-download button. The active tab is synced to a `?tab=` URL query param, so a reload or shared link lands back on the same tab.

| Tab | Contents |
|---|---|
| 📊 Overview | Animated stat cards (total, avg/longest/shortest runtime, total watch time in mins/hrs/days/yrs) · Movies by language · Movies per year |
| 🎬 People | Top 15 actors · Top 15 directors · Movies by production company · Highest rated directors · Highest rated actors & actresses (2+ films) |
| ⭐ Ratings | Vote distribution · Avg vote by language (radar) · Avg vote by year (trend) · Avg vote by genre · Vote count vs vote average (scatter, outlier check) |
| ⏱ Runtime & Geography | Movies by country & genre (polar area) · Avg vote by runtime bucket · Avg runtime by decade · Top 50 longest films |
| 💰 Box Office | Top 20 highest-grossing films · Top 20 highest-budget films · Top 20 most profitable films (revenue − budget) · Top 20 by ROI (revenue / budget) · Avg revenue by genre |
| 🔭 Explore | Genre distribution · Year × genre heatmap · Top 10 Explorer (highest rated, longest, most recent, oldest, most popular) |

### Theme
- Light / dark toggle (sun/moon button in the top bar)
- Follows the OS light/dark setting (including live changes) until you use the toggle; only a toggled choice is saved, to `localStorage` under `movieDash_theme`
- The theme is applied before the first paint (`public/theme-init.js`), so there's no white flash and the browser's own scrollbars/controls match it
- On the light theme, selected and hovered navigation (Stats tabs, the sidebar item, the bottom-nav item) uses a darker indigo (`#4f46e5`) so it stays readable; the dark theme keeps `#818cf8`
- Refined glassmorphism design system — shared surface, spacing, and typography tokens (CSS custom properties + `src/utils/chartTheme.ts`) applied consistently across the sidebar/top bar and every page, with a calmer border/shadow and a muted 8-color chart palette used by every chart (single-series charts use one palette color, profit/loss a positive/negative pair); doughnut legends switch to a compact layout on phones so no legend row is dropped

### Accessibility
- Keyboard-operable movie lists: each table row's movie name is a real button (rows keep their table semantics for screen readers), grid cards (which also expose their visible details as an accessible description) and the Dashboard's Recent Releases are focusable with `aria-label`s — `Tab` to focus, `Enter`/`Space` to open
- Icon-only buttons (theme toggle, template download, chart PNG download) and the collapsed sidebar logo link have accessible names; the Filters button announces when filters are active; decorative heading/tab emoji and nav-link icons are hidden from screen readers; the background catalogue refresh is announced as a status
- Readable in both themes (Top-10 ranks, chart PNG exports on an opaque background); release dates consistently DD-MM-YYYY
- `BottomNav`'s active link sets `aria-current="page"` for assistive tech
- Semantic headings (`<Title>`) per page instead of relying on the top bar for page identity; each page names the browser tab ("Movies · MovieDash") and its heading takes focus after an in-app navigation, so screen readers announce the new page (the first page of a visit keeps normal focus)
- The desktop sidebar is a `<nav>` landmark; range-slider handles are named ("Release year minimum"); filter chips have real "Remove …" buttons
- A page whose code failed to download (flaky connection) offers **Try Again**, which downloads it again without a full reload, plus **Reload page**

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript 6, Vite 8 |
| UI | Ant Design v6 (dark + light algorithm) |
| Charts | Chart.js 4 + react-chartjs-2, chartjs-chart-matrix |
| Routing | React Router v8 (`react-router` package — `react-router-dom` is deprecated as of v8) |
| HTTP | Axios |
| Backend | Express 5 (TypeScript, tsx) |
| Data | CSV file via csv-parser |
| Testing | Playwright (161 E2E tests), Node `node:test` via tsx (188 server API tests, 64 frontend unit tests), Python `unittest` (43 tool tests) |
| Linting | ESLint (typescript-eslint, react-hooks, unused-imports) |

---

## Getting Started

Requires **Node.js 22.22+** (raised from 20+ — `react-router@8` requires it).

### 1. Install dependencies

```bash
npm install
```

### 2. Add your data

The repository ships with a CSV template at `public/movies.template.csv`. Copy it to `src/movies.csv` and populate it with your data:

```bash
cp public/movies.template.csv src/movies.csv
```

The expected columns are:

```
Movie ID, Name, Language, Runtime, Release Year, Genres, Director,
Actors/Actresses, Production Company, Production Country,
Box Office Revenue, Budget, Popularity Score, Vote Average,
Vote Count, Poster URL, Release Date
```

- **Language** — ISO 639-1 code (`en`, `fr`, `ja`, …)
- **Genres** — comma-separated (`Action, Adventure`)
- **Box Office Revenue / Budget** — plain numbers (e.g. `150000000`)
- **Poster URL** — optional, full image URL (e.g. TMDB's `https://image.tmdb.org/t/p/w500/<poster_path>`); leave blank to fall back to a placeholder in the grid view and detail drawer
- **Release Date** — `YYYY-MM-DD`

A download button in the top bar also lets users grab the template directly from the running app.

`src/movies.csv` is gitignored and read by the Express server at runtime — it isn't placed in `public/` because it's not a static asset the browser fetches directly; the frontend only ever sees it through the `/api/movies` API. Keeping it out of `public/` also keeps it out of the Vite production bundle.

#### Where to get the data — TMDB API

This project was populated using the [TMDB (The Movie Database) API](https://www.themoviedb.org/documentation/api), which is free for non-commercial use. This product uses the TMDB API but is not endorsed or certified by TMDB — check [TMDB's terms of use](https://www.themoviedb.org/documentation/api/terms-of-use) before using fetched data beyond personal/non-commercial purposes.

1. Create a free account at [themoviedb.org](https://www.themoviedb.org) and generate an API key under **Settings → API**.
2. Use the [`/discover/movie`](https://developer.themoviedb.org/reference/discover-movie) endpoint to fetch movies in bulk, paginating through results.
3. For each movie, map the TMDB fields to the CSV columns:

| CSV column | TMDB field |
|---|---|
| `Movie ID` | `id` |
| `Name` | `title` |
| `Language` | `original_language` |
| `Runtime` | `runtime` (from `/movie/{id}`) |
| `Release Year` | `release_date` (year part) |
| `Genres` | `genres[].name` joined with `, ` |
| `Director` | `credits.crew` where `job == "Director"` |
| `Actors/Actresses` | `credits.cast[0..4].name` joined with `, ` |
| `Production Company` | `production_companies[].name` joined with `, ` |
| `Production Country` | `production_countries[].name` joined with `, ` (full country names, e.g. `United Kingdom, United States of America` — not ISO codes) |
| `Box Office Revenue` | `revenue` |
| `Budget` | `budget` |
| `Popularity Score` | `popularity` (a whole number keeps its `.0`, e.g. `12.0`) |
| `Vote Average` | `vote_average` (likewise, e.g. `7.0`) |
| `Vote Count` | `vote_count` |
| `Poster URL` | `https://image.tmdb.org/t/p/w500` + `poster_path` |
| `Keywords/Tags` | `keywords.keywords[].name` joined with `, ` (optional column, not shown in the UI; the import fills it only if your header has it) |
| `Release Date` | `release_date` |

Leave a field **empty** when TMDB has no value — don't write a placeholder like `N/A` (the app reads a legacy `N/A` as empty, but it would otherwise show up in charts as a director/year called "N/A"). Multi-value columns (`Genres`, `Actors/Actresses`, `Production Company`, `Production Country`, `Keywords/Tags`) are split on commas in the charts, so a UK/US co-production counts toward both countries. A comma inside a single name is replaced by a space before joining (`Example Films, Inc.` → `Example Films Inc.`), so it isn't split into two. This is the same format the in-app **Add Movie** import and `movie-search.py` write.

`credits` and `keywords` require appending `append_to_response=credits,keywords` to the `/movie/{id}` request.

#### Or use the included search tool

`movie-search.py` is a small Tkinter GUI that does the above for you — search TMDB by movie or actor name, filter by language, and append picked results straight to `src/movies.csv`. It checks `Movie ID` against existing rows first and skips (with a dialog) anything already in the CSV, so re-running a search is safe. TMDB requests run in the background, so the window stays responsive; a language-filtered search reads up to 10 TMDB pages per view (Next Page continues).

```bash
pip install -r requirements.txt
cp .env.example .env   # then set TMDB_API_KEY=<your key> in .env
python movie-search.py
```

`.env.example` contains a single placeholder line:

```
TMDB_API_KEY=your_tmdb_api_key_here
```

`.env` is gitignored — the key never gets hardcoded or committed.

The same `.env`/`TMDB_API_KEY` also powers the in-app **Add Movie** button on the Movies page (`server/server.ts` reads it directly — no separate config needed). Without it, Add Movie shows a "not configured" error but the rest of the app works normally.

**Running the Python tools while the server is up:** the server notices when `src/movies.csv` changes on disk and reloads it before its next import or delete, so rows added by `movie-search.py` or `backfill_posters.py` aren't overwritten. The scripts do the same in the other direction: both share `catalogue_io.py`, which refuses to replace a file that changed since it was read, and `backfill_posters.py` re-reads the CSV at every checkpoint, so movies you add in the app while it runs are kept. Both scripts also read Excel-saved (BOM) files and keep the file's BOM and line endings, read header names the way the server does (trimmed, blank cells ignored), and refuse to write a file whose header repeats a column.

#### Backfilling posters into an existing CSV

If your `src/movies.csv` predates the `Poster URL` column (or has rows with it blank), `backfill_posters.py` fills them in by looking each row's `Movie ID` up on TMDB:

```bash
python backfill_posters.py
```

It checkpoints every 100 rows and prints a specific reason for any row it can't fill (not found on TMDB, no poster on TMDB, timeout, etc.). Each checkpoint is written to a temp file and atomically swapped in, so interrupting it leaves a complete CSV. On Ctrl+C or an unexpected error it saves the posters found so far before exiting. It stops at once if TMDB rejects the API key, and doesn't touch the file when it finds nothing to add. Backing up `src/movies.csv` first is still a good idea.

### 3. Run

```bash
npm run dev
```

Opens the frontend at **http://localhost:3000** and the API at **http://127.0.0.1:5000**. Both listen on this machine only: the API has no authentication, so other devices on your network can't reach it.

To open the app from a phone or another device on the same network (e.g. to check the mobile layout), run `npm run dev:lan` instead. It opens the web app on port 3000 at your machine's LAN address. Port 5000 stays on loopback, but Vite's proxy forwards `/api` to it, so **any device on that network can list, add and delete movies** — use it only on a trusted network.

---

## Scripts

### Development
| Script | Description |
|---|---|
| `npm run dev` | Start Vite dev server + Express backend concurrently |
| `npm run dev:lan` | Same as `dev`, but the web app — and, through Vite's `/api` proxy, the API — is reachable from other devices on your network (`vite --host`); trusted networks only |
| `npm run preview` | Preview the production build locally |

### Build
| Script | Description |
|---|---|
| `npm run build` | Type-check and build frontend for production (`dist/`) |
| `npm run check:bundle` | After `build`: check the bundle budget (landing-page JS ≤ 400 kB gzip, no chunk > 500 kB minified) and print per-chunk sizes |
| `npm run build:server` | Compile Express backend to `server/dist/` |
| `npm run server:prod` | Run the compiled backend in production mode (`--production`): serves the built app from `dist/` and the API on one port |
| `npm start` | `build` + `build:server` + `server:prod` in one go |
| `npm run type-check` | Type-check the app (`tsconfig.json`) and the e2e specs + Vite/Playwright configs (`tsconfig.node.json`) without emitting files |
| `npm run type-check:server` | Type-check the Express server (`server/tsconfig.json`) |

### Testing
| Script | Description |
|---|---|
| `npm run lint` | Run ESLint across the project; any warning fails (`--max-warnings 0`) |
| `npm run test:server` | Run server API tests (temp CSVs + stubbed TMDB — never touches `src/movies.csv`) |
| `npm run test:unit` | Run frontend unit tests for the shared `src/utils` helpers (no browser or server) |
| `npm run test:e2e` | Run Playwright E2E tests (headless) |
| `npm run test:e2e:ui` | Run Playwright E2E tests with interactive UI |
| `npm run test:e2e:report` | Open the last Playwright HTML report |

---

## Project Structure

React talks only to the Express API (`/api/movies`, `/api/movies/:id`, `/api/health`); the API is the sole reader of the CSV, so the frontend never touches the filesystem directly. `MoviesContext` and `ThemeContext` (both under `src/contexts/`) plus the shared hooks in `src/hooks/` keep data-fetching, theme, and filter-persistence logic in one place rather than duplicated per component.

```
React (Vite, port 3000) → Express API (port 5000) → src/movies.csv → Chart.js / Ant Table
```

In production (`npm start`), Express on port 5000 also serves the built React app from `dist/`, so the whole app is one process and one origin — see [Deployment](#deployment).

```
movie-dash-v2/
├── public/
│   ├── movies.template.csv     # CSV template for your own data
│   ├── favicon.svg             # App icon
│   └── theme-init.js           # Applies the saved/OS theme before first paint
├── server/
│   ├── server.ts               # Entry point: env, createApp(), listen (port 5000)
│   ├── bootstrap.ts            # Startup helpers: PORT/TRUST_PROXY/ALLOWED_HOSTS parsing, .env, listen, shutdown
│   ├── app.ts                  # createApp() — middleware wiring, readiness, error handling
│   ├── catalogueStore.ts       # CSV catalogue store: load, op queue, append, rewrite, id index
│   ├── routes/                 # catalogue.ts (list/get/delete/restore/bulk-delete/file download), tmdb.ts (search/import/refresh)
│   ├── tmdbRow.ts              # TMDB details → catalogue row (import + refresh merge)
│   ├── pool.ts                 # mapWithConcurrency() for the refresh fetches
│   ├── hosting.ts              # Built SPA + client-route fallback (production)
│   ├── hostCheck.ts            # Host-header allowlist (DNS-rebinding guard)
│   ├── tmdb.ts                 # TMDB client (axios + retries)
│   └── __tests__/              # Server API tests (node:test, 188 tests)
├── tests/
│   ├── app.spec.ts             # Playwright E2E tests (161 tests)
│   ├── helpers.ts              # Shared e2e helpers + mutation-guard fixture
│   ├── unit/                   # Frontend unit tests (node:test, 64 tests)
│   └── python/                 # Python tool tests (unittest, 43 tests)
├── movie-search.py             # Tkinter TMDB search → appends to src/movies.csv
├── backfill_posters.py         # One-off Poster URL backfill
├── catalogue_io.py             # Shared CSV I/O + TMDB session for both Python tools
├── docs/
│   ├── screenshots/            # README screenshots
│   └── audit-findings-2026-10-08.md  # Codebase audit; findings tracked as OpenSpec changes
├── openspec/
│   ├── specs/                  # Current behaviour specs (15 capabilities, e.g. catalog-persistence,
│   │                           # analytics-drilldown, movie-browsing, accessible-ui, dev-quality-gates)
│   └── changes/                # In-flight changes; archive/ holds completed ones
├── playwright.config.ts        # Playwright configuration
├── scripts/
│   └── check-bundle.mjs        # Bundle-size budget check (npm run check:bundle)
├── src/
│   ├── contexts/
│   │   ├── MoviesContext.tsx    # Global movie data provider (first-load vs background refresh)
│   │   ├── ThemeContext.tsx     # Light/dark theme provider (follows the OS until the user toggles)
│   │   └── DrilldownContext.tsx # useDrillDown(): chart click → /movies pre-filtered (+ Stats year scope)
│   ├── components/
│   │   ├── Charts/             # BarChart, LineChart, HorizontalBar, Radar,
│   │   │                       # PolarArea, Doughnut, Matrix, Scatter (all theme-aware)
│   │   ├── StatsTabs/          # OverviewTab, PeopleTab, RatingsTab,
│   │   │                       # RuntimeTab, BoxOfficeTab, ExploreTab,
│   │   │                       # ChartBlock (shared card wrapper + PNG export)
│   │   ├── Sidebar.tsx
│   │   ├── TopBar.tsx          # Catalogue count, refresh indicator, template download, theme toggle (pages render their own heading)
│   │   ├── DashboardSection.tsx # Title + content wrapper, standardizes Dashboard sections
│   │   ├── FiltersDrawer.tsx   # Category/range filters, opened via the Filters button
│   │   ├── RangeSlider.tsx     # Range slider that applies on release (filters drawer, Stats year range)
│   │   ├── ActiveFilters.tsx   # Removable filter chips + "Clear all"
│   │   ├── LoadingError.tsx    # Shared skeleton-loading / error alert wrapper for page bodies (Dashboard, Movies, Stats)
│   │   ├── BottomNav.tsx       # Fixed mobile nav bar, replaces Sidebar below the `sm` breakpoint
│   │   ├── MovieTable.tsx
│   │   ├── MovieCardGrid.tsx
│   │   ├── MovieDrawer.tsx     # Detail drawer + Delete button
│   │   ├── AddMovieModal.tsx   # TMDB search (name/actor/year) + import, opened from the Movies toolbar
│   │   ├── PosterThumb.tsx     # Shared poster <img> w/ fallback-on-error, used by Dashboard
│   │   ├── StatCard.tsx
│   │   └── TopNExplorer.tsx
│   ├── pages/
│   │   ├── Dashboard.tsx       # landing page: stat cards, highlights, mini charts, CTAs
│   │   ├── Movies.tsx          # filterable table/grid catalogue
│   │   └── Stats.tsx
│   ├── utils/
│   │   ├── chartTheme.ts       # CHART_PALETTE + CHART_PRIMARY/POSITIVE/NEGATIVE, withAlpha(), getCardStyle(), SPACING/FONT_SIZE tokens
│   │   ├── statsHelpers.ts     # groupByField, topNWithOther, chart bucket helpers, parseRevenue, formatRevenue
│   │   ├── filterChips.ts      # buildFilterChips, isFiltersActive — shared by the Filters button and chips row
│   │   ├── formatDate.ts       # formatDateDDMMYYYY — release dates rendered as DD-MM-YYYY
│   │   ├── exportCsv.ts        # moviesToCsv() + download: on-screen order, all catalogue columns, formula-safe, UTF-8 BOM
│   │   ├── posterSize.ts       # posterSrc(): TMDB poster size + 2x srcset for the displayed width
│   │   ├── filterSpans.ts      # Data min/max for range sliders + clamping restored ranges
│   │   ├── path.ts             # normalizePath — trailing-slash-safe nav highlighting
│   │   ├── search.ts           # SEARCHABLE_FIELDS + matchesSearch() — Movies search (shared with e2e)
│   │   ├── slugify.ts          # Chart title → PNG file name
│   │   └── languages.ts        # ISO code → display name
│   ├── hooks/
│   │   ├── useMovies.ts
│   │   ├── useDebounce.ts
│   │   └── usePersistedFilters.ts  # sessionStorage filters, validated on restore
│   └── types/
│       └── movie.ts
```

---

## E2E Testing

Playwright tests cover the full user journey across 13 suites (161 tests):

- **Dashboard** — layout, highlight cards (click-to-drawer), CTA navigation to Movies/Stats, Total Box Office stat click-to-tab, empty-catalogue state, a click well above a release-trend point still drilling down to that year, no legend on the single-series rating chart, Top Rated matching Stats › Explore Highest Rated (vote-count minimum), a failed movie-details download keeping the page up, retrying on the next click and offering a page reload, a drawer crash shown as the error view (not as a failed download), unknown revenue/ratings not shown as real values, accessible names on cards, Recent Releases as a list of buttons, h4 section headings, Recent Releases' empty message when no movie has a date, a failed route download recovering on Try Again (without waiting for the catalogue) and Try Again waiting for the catalogue reload after a crash, sections in order, Total Movies emphasised, a genre slice drilling down and the Other slice not clickable
- **Movies** — layout, table/grid toggle, drawer from row and card, search, filters drawer (open/close, language/genre filters), empty state, clear/reset, active-filter dot indicator, sorting, pagination, page size, CSV export
- **Movies Grid View** — poster image renders (real or fallback), card keyboard-activatable (Enter), grid pagination page-size changer
- **Movies Grid Sort** — every grid sort option orders the cards as expected (mocked catalogue)
- **Movies Advanced Filters** — director, runtime and revenue filters narrowing mocked rows to exact counts (unknown runtime/revenue excluded), revenue keyboard step of 1/100 of the span, a year-slider drag applied once on release, the language picker found by typing its name
- **Movies Add & Delete** — Add Movie search → import → "Added" → refetch, and Delete via Popconfirm → refetch → drawer closes, the background refresh announced as a status, a new search replacing a running one, a `409` shown as "Added", a blank server error still showing a message, Import offered again after a delete, an earlier import error kept visible, a delete finishing after switching movies leaving the new drawer alone, a delete from page 3 keeping the rating sort and page, two imports in flight each with their own progress, and unknown runtime/rating/date shown as unknown (TMDB and every write are `page.route`-mocked) Also: Undo in the delete notice restoring the movie, bulk delete and bulk refresh of ticked rows (one request, a summary of what happened), a new search clearing the selection, the drawer's Refresh from TMDB showing the new values, picking another matching person, the Director toggle, and result posters loading a small TMDB size
- **Navigation** — sidebar links, 404 page, back-to-dashboard, sidebar collapse, page title and tab title updates with focus moving to the new heading (but not on the first page, even after Stats rewrites `?tab=` or a reload), the 404 heading, navigating away from a crashed page and re-opening the crashed section from its default tab, the keyboard-operable sidebar toggle and `nav` landmark, sidebar collapsed on a tablet-width load, the collapsed logo link's name, Back keeping the scroll position while a nav link opens the new section at the top
- **Mobile** — phone viewport shows the bottom nav instead of the sidebar, and its links work (named by their visible label only); a sort on a column hidden by narrowing the window is cleared, also for the export
- **Stats Page** — all 6 tabs load, charts render, TopN explorer metric switching, tab persistence, Release Year Range slider + Reset, chart PNG download, tab switches that don't remount the page, whole-number count tooltips, a continuous per-year chart with no Unknown point, empty states (empty catalogue, a range with no releases), the year range clamped or reset after a refresh, Top 10 "Oldest" by release date, the Top 10 toolbar at 320 px, rating averages leaving out unrated films, no Unknown radar spoke, a gap-filled average-vote-by-year line that drills down, a co-production counted toward each country
- **Theme** — default dark, toggle to light, reload persistence, OS changes followed live until a toggle (and ignored after), nothing saved on a first visit, another app's bare `theme` key ignored, the theme painted before React mounts, a first visit on a light-mode OS opening in light, the selected Stats tab readable on the light theme (darker accent)
- **Filter Persistence** — search filter survives route changes via `sessionStorage`; filters still restore when `localStorage` is blocked, and the app works with all site storage blocked
- **Edge Cases** — search ignoring accents and surrounding whitespace, filter chips removable by keyboard, named slider handles, a saved genre filter on a catalogue without Genres, runtime 0 treated as unknown, Export CSV's screen-reader hint and filtered filename, Language sorted by its shown name, a row missing Genres/Release Date rendering in every view (table, grid, drawer, Stats tabs), grid-card accessible descriptions, CSV export BOM + guarded header names, combined filters, pagination, sort + filter combo, a failed first load showing the server's reason with no catalogue count (and still naming the page and moving focus on navigation), a first-load 503 retried once, a non-list `/api/movies` response showing the load error (not the crash screen), Clear all dropping the search without waiting for the debounce (Playwright clock)
- **Drill-down consistency** — clicking a Dashboard rating bar opens exactly the movies it counted (and opening the filters drawer doesn't rewrite the range, nor does moving the other vote handle); a Stats drill-down carries the Release Year Range scope; `?tab=bogus` falls back to Overview; a drill-down never renders the filters saved earlier in the session; a decade drill-down past the data is clamped like a restored range; a decade partly outside the year range lists only the years inside; a 90-minute movie lands in 90–120, not 60–90; the "> 180 min" bar lists every longer movie; an "Unknown" bar has no pointer and doesn't navigate. Bars are located on the canvas via the pointer cursor the chart wrappers set over clickable elements; expected counts come from `/api/movies`, so the tests work on any dataset

Tests run automatically on every push and pull request to `main` via GitHub Actions (see `.github/workflows/ci.yml`).

### Run tests locally

```bash
# Install browsers (first time only)
npx playwright install chromium

# Run headless
npm run test:e2e

# Interactive UI mode
npm run test:e2e:ui

# View HTML report after a run
npm run test:e2e:report
```

Tests require both the Vite frontend (port 3000) and Express backend (port 5000) to be reachable. The Playwright config starts `npm run dev` automatically if no server is already running — locally it will *reuse* whatever is already listening on port 3000, so stop other dev servers first (or run with `CI=1` to force a fresh one). Vite uses `strictPort`, so if port 3000 is held by something else `npm run dev` fails with a port-in-use error instead of quietly moving to 3001. In CI a stray `test.only` fails the run (`forbidOnly`).

### Server API tests

```bash
npm run test:server
```

188 tests (Node's built-in `node:test`, run via `tsx --test`, ~5s) exercise the Express API through `createApp()` (`server/app.ts`), plus the catalogue store on its own (`server/catalogueStore.ts`). Each test gets its own CSV in an OS temp directory — **they never read or write `src/movies.csv`** — and TMDB is stubbed, so no network or API key is needed. Coverage includes every route, helmet headers, rate limiting, TMDB retry/backoff, and the catalogue-safety guarantees: serialized writes (concurrent deletes, import during delete), duplicate-import rejection, external edits surviving in-app writes, BOM / CRLF / missing-trailing-newline files (kept as they are on rewrite), blank trailing header cells, formula-escaping round-trips, commas inside a name stripped on import, `Language` codes trimmed and lower-cased on load, failed-write rollback, and accurate error codes. Also covered: the TMDB key never reaching the logs, a 15 s TMDB deadline (`Retry-After` honoured), unusable TMDB bodies rejected with `502`, unexpected handler errors returning `500` without crashing the server, duplicate-header files never being rewritten, the `ETag` changing across restarts, deletes surviving a concurrent external write, and retries on transient Windows file locks. The startup helpers (`server/bootstrap.ts`) are covered too: strict `PORT` parsing, `.env` read errors, port-in-use errors, graceful shutdown waiting for catalogue writes, and a failed startup load reported as an error instead of an empty list. Production hosting is covered as well: hashed assets cached as immutable and `index.html` as `no-cache`, the client-route fallback, JSON `404` for unknown `/api` paths, the Content-Security-Policy, and `TRUST_PROXY` (off by default; per-client rate limiting behind a proxy). The 0.13.0 routes are covered too: a backup before every rewrite (pruned to the newest 5; a failed backup refuses the rewrite), restoring a deleted movie, the byte-for-byte file download, refresh from TMDB and bulk delete (one rewrite each, a concurrent external write redone), keywords on import, person and director search, and the `Host` allowlist (`421` for unknown names). Runs in CI before e2e.

### Frontend unit tests

```bash
npm run test:unit
```

64 tests (Node's built-in `node:test`, run via `tsx --test`, no browser or server) for the shared display helpers in `src/utils` and the chart wrappers' `formatNumber`: revenue labels at unit boundaries (`$1.0M`, not `$1000K`), `withAlpha` colour parsing (`#RGB`/`#RRGGBB`, anything else throws), `DD-MM-YYYY` date formatting (input trimmed, other shapes passed through, missing or blank values give an empty string), language-name lookup (including inherited keys like `constructor`), multi-valued grouping, top-7-plus-Other, the half-open chart buckets used by drill-downs, the range-slider helpers (rc-slider step alignment, readable revenue step, runtime 0 left out of the slider span), `parseVote` (vote 0 = unrated), accent-folded search, saved-filter validation, the shared ranking/average helpers, chart ink colours, CSV formula escaping, and the install-script allowlist matching the locked esbuild version, distinct colours for 7 + Other categories, and the CSV export's columns (every row's keys, not just the first row's; header names guarded). Poster size selection (`posterSrc`: the smallest TMDB width that fits, a 2x variant, non-TMDB URLs left alone) is covered too. Playwright ignores `tests/unit/`. Runs in CI after the server tests.

### Python tool tests

```bash
pip install -r requirements.txt
python -m unittest discover -s tests/python -v
```

43 stdlib `unittest` tests for `catalogue_io.py` and `backfill_posters.py`, against temp files with no network or API key: BOM files read with the right `Movie ID`, BOM and CRLF/LF kept on rewrite and append, a missing trailing newline fixed before appending, stray extra cells dropped instead of crashing, a file changed by another writer never replaced, a file with no readable header never overwritten, formula-escaping (tab/CR included, same characters as the server) that keeps real leading apostrophes, Windows lock retry, rows added during a backfill kept, a busy checkpoint postponed instead of ending the backfill, a rejected API key stopping the backfill, a no-op backfill leaving the file untouched, header names read like the server (trimmed, blank and repeated columns), appends that stay aligned under a blank header cell, the column list matching `src/types/movie.ts`, duplicate re-checks before appending, an interrupted backfill keeping its posters, and commas inside a name replaced the same way as the server's import, and the in-app import building the same row as `movie-search.py` for the same TMDB response (`WriterParityTests`). Runs in CI after `ruff`.

---

## API

The Express server exposes JSON endpoints — every response, success or error, is a JSON body:

| Endpoint | Description |
|---|---|
| `GET /api/health` | `{ status: "ok" \| "loading" \| "error", movies: <count> }`. `error` means the CSV exists but couldn't be loaded at startup (e.g. a repeated column name); catalogue routes then return `500` until the file is fixed, and the next request retries the load |
| `GET /api/movies` | All movies as a JSON array. Returns `503 { error: "Data still loading" }` while the CSV is still being read on boot. Sent with `Cache-Control: no-cache` + `ETag` (`304` when unchanged). Re-reads the CSV first if another tool changed it on disk |
| `GET /api/movies/:id` | A single movie by `Movie ID` (re-reads the CSV first if another tool changed it). Returns `404 { error: "Movie not found" }` if no match, or `400 { error: "Invalid movie id" }` if the param is missing/too long |
| `DELETE /api/movies/:id` | Removes the movie from the catalogue and rewrites `src/movies.csv`. Returns the deleted movie, `404` if no match, or `500` if the file write fails (the file and the served catalogue are left unchanged). Redone on the new contents if another tool writes the file mid-delete; refused (`500`) while the CSV header repeats a column name. Backs the file up to `src/.backups/` first (newest 5 kept); a failed backup is a `500` with nothing changed |
| `POST /api/movies/:id/restore` | Undo for one of the last 20 deletes since the server started: appends the remembered row again and returns it (`201`). `404` if nothing is remembered for the id, `409` if it's already back in the catalogue, `500 { error: "Failed to restore movie" }` if the write fails |
| `POST /api/movies/refresh` `{ ids }` | Re-fetches 1–50 catalogue movies from TMDB (4 requests at a time) and updates their TMDB-derived columns in one rewrite, keeping row order, `Movie ID`, columns the import doesn't produce, and any stored value TMDB returns empty. Returns `{ results: [{ id, status: "refreshed" \| "not_found" \| "failed" }] }`; `400` for a bad id list, `503` without `TMDB_API_KEY` |
| `POST /api/movies/bulk-delete` `{ ids }` | Removes every row for 1–200 ids in one rewrite (backed up first). Returns `{ deleted, missing }`; `500` leaves the file unchanged; `400` for a bad id list |
| `GET /api/catalogue/file` | `src/movies.csv` byte-for-byte as an attachment (`movies-YYYY-MM-DD.csv`). Works even while the file can't be parsed; `404` if there is no file yet |
| `GET /api/tmdb/search?query=&person=&role=&personId=&year=` | Proxies a TMDB movie/person search (server-side only — `TMDB_API_KEY` never reaches the client). `year` (4 digits) narrows by release year. `person` (alias `actor`) searches a person's films: `role=cast` (default) or `director` (`400` otherwise); the reply adds `people` (up to 5 matches with `knownFor`, `department`, `profileUrl`) and the `personId` shown — pass another `personId` to see that person's films. Returns `{ results: [...] }`, each flagged `alreadyImported` against the current file. Person results list each movie once, most popular first. `503` if `TMDB_API_KEY` isn't configured or the CSV is still loading, `400` if both `query` and `actor` are empty |
| `POST /api/tmdb/import` `{ movieId }` | Fetches the movie's details, credits and keywords from TMDB in one request and appends it to `src/movies.csv`. Returns the new movie (`201`); `409` if already in the catalogue (including a duplicate import still in flight); `404` if TMDB has no such movie; `502` if the TMDB request fails after retries; `500 { error: "Failed to save movie" }` if the CSV write fails; `503` while the CSV is still loading; `400` for an invalid `movieId` |

Responses are gzip-compressed; `/api/movies` is sent with `Cache-Control: no-cache` plus an `ETag`, so browsers revalidate (cheap `304` when nothing changed) and always see a just-added or just-deleted movie. Routes live under `/api` so Vite's dev proxy can forward API calls to Express without colliding with the client-side `/movies` route — a bare `/movies` proxy prefix would intercept the browser's SPA navigation and return raw JSON instead. In development, Vite proxies `/api` requests to the Express server automatically (see `vite.config.ts`).

---

## Security

- **`helmet()`** sets standard security headers on every response. The Content-Security-Policy keeps helmet's defaults (`default-src 'self'`, `script-src 'self'`, `object-src 'none'`, …) and adds only what the app loads: TMDB posters and the `data:` poster placeholder (`img-src 'self' data: https://image.tmdb.org`), and Ant Design's runtime `<style>` tags (`style-src 'self' 'unsafe-inline'`). `upgrade-insecure-requests` is left out so a plain-HTTP deployment (e.g. on a LAN) keeps working.
- **Local-only by default** — the API listens on `127.0.0.1` (override with `HOST`, e.g. `HOST=0.0.0.0` for a deployment), and the Vite dev server listens on `localhost`. The API has no authentication, so nobody else on your Wi-Fi can list or delete your movies. `npm run dev:lan` opens the dev web app to the network, and its `/api` proxy lets LAN devices use the API too (port 5000 itself stays loopback), so use it only on a trusted network.
- **Host-name allowlist** — requests whose `Host` header isn't a local name, the listen address or an `ALLOWED_HOSTS` entry get `421 Misdirected Request` before any route runs. That stops a DNS-rebinding page (a hostile site whose name is pointed at `127.0.0.1`) from using the API same-origin. On by default; it only switches off for `HOST=0.0.0.0` without `ALLOWED_HOSTS`.
- **Rate limiting** — `/api/*` is capped at 300 requests/minute per client (`express-rate-limit`); over the limit returns `429`. Behind a reverse proxy, set `TRUST_PROXY` (see [Deployment](#deployment)) so clients are told apart by `X-Forwarded-For` instead of all sharing the proxy's bucket; it's off by default because trusting that header without a proxy lets clients spoof it.
- **CORS allowlist** — only `CLIENT_ORIGIN` (env var, defaults to `http://localhost:3000`) may call the API cross-origin, instead of an open `cors()` reflecting any origin. Only needed when a frontend on another origin calls the API — the single-process production setup is same-origin.
- **Input validation** — `Movie ID` route params are length-checked before use.
- **Error handling** — a catch-all Express error-handling middleware returns a generic `500 { error: "Internal server error" }` instead of leaking stack traces; errors are still logged server-side. Every async route forwards its errors there, so one bad request can't crash the process. Client errors from body parsing pass through as their real status (`400` malformed JSON, `413` body over 10 KB).
- **TMDB key stays server-side** — `TMDB_API_KEY` (same `.env` var `movie-search.py` uses) is only ever read in `server/server.ts`; the browser never sees it, and it never appears in server logs (TMDB failures are logged as a status/code/path summary, never the raw HTTP-client error, which would contain the key). CSV rows appended via the in-app Add Movie import are sanitized against formula injection (`=`, `+`, `-`, `@` prefixes get a leading `'`), same guard as `movie-search.py`; the server strips that `'` when reading, so the UI shows the original title and rewrites never double-escape.
- CI runs `npm audit --audit-level=high` (no high/critical advisories; `shell-quote` is pinned via `overrides`) before lint, Python lint (`ruff`, pinned in `requirements-dev.txt`) and Python unit tests (`tests/python/`, stdlib `unittest`), server type-check, build, bundle budget (`npm run check:bundle`), server tests, frontend unit tests and e2e.
- `movie-search.py` sends the TMDB API key via `requests`' `params=` (never string-interpolated into a URL) and never echoes raw request exceptions — which could include the URL/key — back to the user in an error dialog.

---

## Performance

- **gzip compression** on all API responses (`compression` middleware)
- **HTTP caching** — `/api/movies` sent with `Cache-Control: no-cache` + `ETag` (revalidates with a `304` when unchanged). In production, Vite's content-hashed `/assets/*` files are served `public, max-age=31536000, immutable`, while `index.html` (and the other un-hashed files) are `no-cache`, so a redeploy takes effect on the next load
- **Debounced search** — table search input debounced via `useDebounce` to avoid re-filtering on every keystroke
- **Single fetch, shared context** — movie data fetched once in `MoviesContext` and reused across the dashboard and all stats tabs, not re-fetched per component
- **Memoization** — derived data (filtered/sorted movie lists, chart datasets, stat aggregations) computed with `useMemo` throughout, so expensive recalculation only happens when the underlying movies or filters actually change; every chart wrapper in `src/components/Charts/*` also memoizes its Chart.js `options` object, so an unrelated parent re-render doesn't force a full chart rebuild
- **Tree-shaken Chart.js** — `src/main.tsx` registers only the specific controllers/elements/scales/plugins actually used, instead of Chart.js's `registerables` (the entire library)
- **Code splitting** — Movies and Stats are `React.lazy` routes, and the Dashboard's movie drawer loads on first open. antd isn't forced into one vendor chunk, so each route only downloads the antd components it uses (Table, Slider, Drawer, Modal and so on stay out of the landing page). React and Chart.js get their own long-lived vendor chunks, and antd's theme engine plus the components every route uses go in `vendor-antd-core`/`vendor-antd-shell` (see `vite.config.ts`)
- **Bundle budget** — `npm run check:bundle` (run in CI after the build) fails if the landing page's initial JavaScript (the entry chunk plus everything it statically imports, gzipped) goes over **400 kB**, or if any chunk is over **500 kB** minified. It prints a per-chunk size table. It's currently about 362 kB gzip, down from 517 kB
- **CSS hover lift** — stat cards and grid cards lift on hover with a CSS transform transition (`.lift-on-hover` in `src/index.css`) instead of an animation library

---

## Deployment

Production is a single Node process: the Express server serves the built app from `dist/` **and** the `/api` routes on one port, so the frontend's relative `/api` calls just work — no separate static host, no CORS setup.

Requires **Node.js 22.22+** (`engines` in `package.json`).

```bash
npm ci
npm start            # = npm run build && npm run build:server && npm run server:prod
```

Then open **http://localhost:5000**. To rebuild and start separately (e.g. build in CI, run on the host), use `npm run build`, `npm run build:server`, then `npm run server:prod`. Run all of them from the repo root — `src/movies.csv`, `dist/` and `.env` are resolved from the working directory.

- **Production mode** — `server:prod` passes `--production` (equivalent to `NODE_ENV=production`; a flag rather than `NODE_ENV=production node …` because that syntax doesn't work in Windows' `cmd`). Only then does the server serve `dist/`; if `dist/index.html` is missing it logs a warning and serves the API only. In dev (`npm run dev`) Vite serves the app and a leftover `dist/` is ignored.
- **Routing and caching** — client routes like `/movies` or `/stats?tab=people` get `index.html`, so deep links and reloads work; unknown `/api/...` paths return a JSON `404`. Hashed `/assets/*` files are cached for a year (`immutable`); `index.html` is `no-cache`, so a returning user gets a new build on the next load.
- **Data** — the server reads (and the in-app Add/Delete write) `src/movies.csv` on the host, so deploy it alongside the app. The API has **no authentication**: anyone who can reach the server can delete movies. Keep it on `127.0.0.1` behind your own access control, or only expose it on a network you trust.
- **Environment variables** (all optional; put them in `.env` at the repo root or the host's environment — see `.env.example`):

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5000` | Listen port; must be a whole number 1–65535 or the server refuses to start |
| `HOST` | `127.0.0.1` | Listen address. Loopback only by default; set `0.0.0.0` to accept external connections (see [Security](#security)) |
| `ALLOWED_HOSTS` | unset | Comma-separated extra host names the server answers to (e.g. `192.168.1.20,media-pc`; ports ignored). Any other `Host` header gets `421`. `localhost`, `127.0.0.1`, `[::1]` and a specific `HOST` are always allowed. With `HOST=0.0.0.0` and this unset the check is off and a startup warning says so; behind a reverse proxy, list the public name here |
| `TMDB_API_KEY` | — | Enables the in-app Add Movie search/import; without it those routes return `503` |
| `TRUST_PROXY` | unset | Set when running behind a reverse proxy (nginx, Caddy, a PaaS router) so rate limiting sees real client IPs: a hop count (`1` = one proxy in front) is recommended; an address list Express understands (e.g. `loopback`) also works. `true` is rejected at startup, because it would trust any client-supplied `X-Forwarded-For`. Leave unset without a proxy |
| `CLIENT_ORIGIN` | `http://localhost:3000` | CORS allowlist. Not needed for the same-origin production setup; set it only if a frontend on another origin calls the API |

- **HTTPS** — terminate TLS at a reverse proxy in front of the server (and set `TRUST_PROXY`); the server itself speaks plain HTTP.
- Nothing is deployed anywhere by default — this is a local-first project.

---

## Roadmap

Ideas under consideration, not commitments:

- Pluggable data backend (SQLite/Postgres) as an alternative to CSV
- Basic auth for multi-user deployments
- Dockerfile / docker-compose for one-command setup
- Bulk CSV import/export improvements in `movie-search.py`

---

## Contributing

1. Fork the repo and create a branch off `main`.
2. Make your changes, keeping with the existing code style (`npm run lint`).
3. Run `npm run lint`, `npm run test:server`, `npm run test:unit` and `npm run test:e2e` before opening a PR.
4. Open a PR describing the change and why.

---

## License

MIT — see [LICENSE](./LICENSE).

---

## Changelog

`package.json` version follows [Semantic Versioning](https://semver.org/). See [CHANGELOG.md](./CHANGELOG.md) for release notes. See [features.txt](./features.txt) for a plain-text feature list, [BUG_BACKLOG.md](./BUG_BACKLOG.md) for open bugs and the per-module review tracker, and [CLAUDE.md](./CLAUDE.md) for repo/architecture notes aimed at AI coding agents.
