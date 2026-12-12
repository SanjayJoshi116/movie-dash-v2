# MovieDash v2

A full-stack movie analytics dashboard: a React frontend backed by an Express API, serving data from a local CSV. Browse, filter, and explore a movie dataset through an interactive table and rich statistics visualisations — with a light/dark theme toggle.

[![CI](https://github.com/SanjayJoshi116/movie-dash-v2/actions/workflows/ci.yml/badge.svg)](https://github.com/SanjayJoshi116/movie-dash-v2/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/SanjayJoshi116/movie-dash-v2)](./LICENSE)
![React](https://img.shields.io/badge/React-19-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178c6)
![Ant Design](https://img.shields.io/badge/Ant%20Design-6.7-1677ff)

**Highlights:** Table/grid movie catalogue with poster art · add, refresh, bulk-delete or undo-delete movies without leaving the browser (TMDB search by title, actor or director) · 6 analytics tabs with click-to-filter drill-down, a global year-range slider, and per-chart PNG export · mobile bottom nav · hardened Express API (helmet, rate limiting, CORS allowlist) with gzip + caching · CSV export · 232 Playwright (207 E2E + 24 axe accessibility scans + 1 WebKit phone smoke) + 227 server API + 222 frontend unit · light/dark/system theme · filters in the address (bookmarkable, reloadable) · actor/country/company/keyword/missing-data filters with any/all matching and live option counts · multi-word search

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
- Landing summary: stat cards (total movies — hero-styled, average rating, average runtime, total box office), each with an icon; values stay readable on the light theme (a darker shade of each accent, 4.5:1 or more)
- Every stat card opens the Stats tab behind its figure: Total Movies → Overview, Average Rating → Ratings, Average Runtime → Runtime, Total Box Office → Box Office (click or `Enter`/`Space`)
- Highlight cards — top rated, most voted (by vote count, e.g. "36,110 votes"), newest release, last added (the latest addition to the catalogue, with the day it was added) — with a poster thumbnail; clickable/keyboard-activatable to open that movie's detail drawer
- "Pick something to watch" opens a random well-rated, already released film (rated 7+); press again for a different one
- Recent Releases list with poster thumbnails, keyboard-accessible (`Enter`/`Space`) like the rest of the app. Films dated after today (announced films) never appear as Newest Release or in Recent Releases, and the release trend stops at the current year
- Trend/breakdown mini-charts (release year, genre, rating distribution) are clickable — clicking a data point/slice/bar jumps to Movies pre-filtered to that year, genre, or rating range (years and bars with no movies aren't clickable). Each says how under its title, and has "Show data": the figures as a table whose rows drill down from the keyboard. On touch, the first tap shows the value and a second tap on the same element drills down (the same on Stats)
- Skeleton placeholder layout while data loads, instead of a bare spinner; the page heading stays above it (and above a load error), so the tab title and screen-reader focus are right in every state
- A catalogue server that isn't running yet is retried for about 7 s with the skeleton up; if it never answers, the page says "Can't reach the catalogue server" and names `npm run dev` / `npm start`. Returning to the tab after more than a minute quietly re-checks the catalogue (no spinner; sort and page kept)
- Empty state (0 movies) shows a "Go to Movies" CTA instead of zeroed-out stat cards/charts
- CTA cards linking through to Movies and Stats

### Movies (`/movies`)
- Table or grid view, toggled with a `Segmented` control — grid shows poster cards (up to 6/row on wide screens) with its own sort dropdown (name, year, rating, runtime), table is the dense sortable list
- Always-visible search box (name, director, actor, genre, production company/country, release year, language; accents ignored, so `amelie` finds *Amélie*). Every word must match, in any field and any order (`nolan 2010`, `tom hanks drama`); text in double quotes (`"star wars"`, curly quotes too) is one phrase. Plus a **Filters** button that opens a right-side drawer: Category filters (language, genre, director, actor, country, company, keyword), a Data quality section (missing poster, director, runtime, rating or release date — rows worth a Refresh from TMDB) and Range filters (year, vote average, runtime, box-office revenue). Multi-valued filters (genre, actor, country, company, keyword) have an **Any / All** switch ("All" = films with every selected value). Each option shows how many films it has with the other filters applied; an option with none is disabled unless already selected. The revenue slider is spread by order of magnitude ($1M, $10M, $100M, $1B evenly spaced) and its handles announce dollar amounts; moving one handle never changes the other end
- A live count under the chips ("42 of 1,989 movies"), announced to screen readers; the drawer's button reads "Show 42 movies"
- The view (Table/Grid) and each view's rows per page are remembered in this browser once you change them
- The Filters button shows a small dot when any filter is active
- Removable filter chips summarising every active filter, plus a one-click "Clear all", shown directly on the page (no need to open the drawer); each chip's remove button is reachable by keyboard
- **Filters live in the address**: `/movies?q=nolan&genre=Drama&year=2010-2015&vote=7-10` (only active filters; none = bare `/movies`). Bookmark, reload or open it in a new tab and the same filters apply, even with site storage blocked. Editing filters rewrites the address without adding Back entries; drill-downs open a new entry, so Back returns to the chart. An invalid parameter is ignored, language codes are matched case-insensitively (`lang=EN`), and ranges are clamped to the data (one covering all of it is no filter). Clicking Movies in the navigation while on a filtered Movies page keeps the filters and adds no Back entry
- Filter state is also kept for the tab/session (`sessionStorage`): a bare `/movies` restores it after navigating away and back; a new tab or browser restart starts clean
- Sortable columns, pagination (5 / 10 / 20 / 50 per page) in table view
- Click any row/card to open a detail drawer with full movie info, vote count, and popularity score — rows/cards are keyboard-accessible (`Enter`/`Space`) with `aria-label`s
- Export filtered results to CSV (UTF-8 with BOM, so Excel shows accented titles correctly; formula-like cells and column names guarded). The file is `movies-filtered-N.csv` while a search/filter is active, else `movies-N.csv`; the button explains itself on hover, on keyboard focus and to screen readers
- **Add Movie** button opens a modal to search TMDB (by movie name and/or an actor or director — when a name matches several people it shows whose films you're seeing and lets you pick another — optionally narrowed by release year) and import a result straight into the running catalogue — no restart, no leaving the browser. Requires `TMDB_API_KEY` in `.env` (see [Where to get the data](#where-to-get-the-data--tmdb-api)).
- Detail drawer has a **Delete** button (confirm required) to remove a movie from the catalogue. The notice that follows offers **Undo** for 10 seconds (the server remembers the last 20 deletes until it restarts)
- Tick rows in table view to **Refresh from TMDB** (updates votes, revenue, posters and other TMDB values in place; your own columns and any value TMDB no longer reports are kept) or **Delete** them in one go; the drawer has its own **Refresh from TMDB** button
- **Download catalogue file** saves `src/movies.csv` exactly as stored (every row and column, BOM and line endings kept), unlike Export CSV. Before every full rewrite (a delete) the server also copies the file to `src/.backups/movies.<timestamp>.csv` and keeps the newest 5; if that copy fails, the delete is refused and the file is left as it was
- Posters load at a size suited to where they are shown (a small TMDB size for thumbnails and cards, plus a 2x variant for sharp screens) instead of the stored `w500` file everywhere; the stored `Poster URL` is never rewritten
- Sidebar auto-collapses to icon rail below 768px (Ant Design `md` breakpoint); manual toggle (a keyboard-operable "Collapse/Expand sidebar" button) still works within a breakpoint; collapsed, each section link shows its name in a tooltip on hover and keyboard focus
- Below the `sm` breakpoint the sidebar is replaced by a fixed bottom nav bar, table/drawer widths go full-screen, grid view is the default, and table columns (Genres, Actors, Production Company, Country) progressively hide to fit narrow viewports

### Statistics — 6 tabs
A global Release Year Range slider at the top of the page scopes every tab to a chosen year span at once, with a "Reset" button once it's been narrowed. The scope can also be any Movies filter: "Stats for these N movies" on the Movies page opens Stats for exactly that list, and the filters other than the year show as removable chips. The scope and the tab live in the address (`/stats?tab=ratings&year=1990-1999&genre=Drama`), so Back, a reload or a shared link keep both; the movie count beside the range opens Movies with the same scope. Most charts are clickable — clicking a bar/slice/point jumps to Movies pre-filtered to that value (genre, language, director, actor, company, vote range, runtime bucket, decade), within the scope, and a bar or point that is one film (longest, highest-grossing, scatter) opens that film's details; a click Movies filters can't express (Comedy within "Drama or Horror") explains why instead. Every chart card has a PNG-download button (the image carries the chart title and the scope), a "Show data" toggle that shows its figures as a table — rows of drill-down charts are buttons, so drill-downs work from the keyboard — and a CSV download of the same figures. A chart that leaves movies out (unknown revenue, unrated films, …) says so under its title ("Based on 919 of 1,989 movies with known revenue"); every average shows the films behind it in its tooltip and table; Highest Rated Directors/Actors count only films with 50+ votes, and genre/language averages need 5 films per category.

| Tab | Contents |
|---|---|
| 📊 Overview | Summary cards (total, earliest/latest release, avg/longest/shortest runtime, total runtime in mins/hrs/days/yrs; longest/shortest open the film, earliest/latest the year) · Movies by language · Movies by country · Movies per year |
| 🎬 People | Top 15 actors · Top 15 directors · Highest rated directors · Highest rated actors & actresses (2+ films, 50+ votes) · Movies by production company · Frequent director × actor pairs |
| ⭐ Ratings | Vote distribution · Avg vote by language (ranked bar) · Avg vote by year (trend) · Avg vote by genre · Vote count (log) vs vote average (scatter; shades films with fewer than 50 votes; a point opens the film) |
| ⏱ Runtime | Runtime distribution · Avg vote by runtime bucket · Avg runtime by decade · Top 50 longest films |
| 💰 Box Office | Top 20 highest-grossing films · Top 20 highest-budget films · Top 20 most profitable films (revenue − budget) · Top 20 by ROI (revenue / budget) · Biggest flops · Budget vs revenue (log–log, break-even and 2.5× lines) · Median revenue by genre (mean and films beside it) |
| 🔭 Explore | Genre distribution · Decade × genre heatmap (count, % of decade, % of genre; cells drill down) · Top 10 Explorer (highest/lowest rated, most voted, longest/shortest runtime, most recent, oldest; a name opens the movie's drawer) |

### Theme
- Theme button in the top bar cycles three settings: **System** (the default: follows the OS light/dark setting, live) → the opposite of the OS theme → the OS theme → System, so the first click always changes what you see. Its name says the current setting and what the click does ("Theme: follows system (dark). Switch to light mode")
- Only a light/dark choice is saved, to `localStorage` under `movieDash_theme`; System removes it. A change in one tab reaches the app's other open tabs at once
- The theme is applied before the first paint (`public/theme-init.js`), so there's no white flash and the browser's own scrollbars/controls match it
- On the light theme, selected and hovered navigation (Stats tabs, the sidebar item, the bottom-nav item) uses a darker indigo (`#4f46e5`) so it stays readable; the dark theme keeps `#818cf8`
- Refined glassmorphism design system — shared surface, spacing, and typography tokens (CSS custom properties + `src/utils/chartTheme.ts`) applied consistently across the sidebar/top bar and every page, with a calmer border/shadow and one measured 8-colour chart palette used by every chart: neighbouring colours stay apart for colour-blind readers too, checked by a unit test (single-series charts use one palette colour, profit/loss an aqua/orange pair, "Other"/"Unknown" a neutral grey per theme); doughnut legends switch to a compact layout on phones so no legend row is dropped

### Accessibility
- Keyboard-operable movie lists: the movie name in each table row and each grid card is a real button (table rows keep their table semantics; a grid card's other visible details are its button's accessible description), and the Dashboard's Recent Releases are buttons — `Tab` to focus, `Enter`/`Space` to open. Clickable cards and list items are named by the text they show, so voice-control users can say what they see
- Every chart is announced as an image named by its card title
- Text, buttons, tags, placeholders and the top bar's movie count meet WCAG AA contrast (4.5:1) in both themes (the shell's colours live in `src/theme/tokens.ts`, and a unit test checks the stylesheet copies and their contrast); an automated axe scan of every main view in both themes fails the e2e run on any serious or critical WCAG 2.1 A/AA violation
- Icon-only buttons (theme toggle, template download, chart PNG download) and the collapsed sidebar logo link have accessible names; the Filters button announces when filters are active; decorative heading/tab emoji and nav-link icons are hidden from screen readers; the background catalogue refresh is announced as a status
- Readable in both themes (Top-10 ranks, chart PNG exports on an opaque background); release dates consistently DD-MM-YYYY
- `BottomNav`'s active link sets `aria-current="page"` for assistive tech
- Semantic headings (`<Title>`) per page instead of relying on the top bar for page identity; each page names the browser tab ("Movies · MovieDash") and its heading takes focus after an in-app navigation, so screen readers announce the new page (the first page of a visit keeps normal focus)
- The desktop sidebar's sections are a list of links in a `<nav>` landmark (Tab between them; the current one has `aria-current="page"`), not a `role="menu"`; range-slider handles are named ("Release year minimum"); filter chips have real "Remove …" buttons
- A page whose code failed to download (flaky connection, or the app was updated) offers **Reload page** first, plus **Try Again**, which downloads it again without a full reload
- If the whole app crashes, a plain error screen (no UI library, readable in both themes) offers **Reload page**
- **Reduced motion:** when the OS asks for it (followed live, no in-app toggle), drawers, modals and tabs don't animate, newly drawn charts don't animate, and the card hover lift stays still (Stats Overview never counts its numbers up)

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
| Testing | Playwright (298 E2E tests, 32 accessibility scans, 1 WebKit phone smoke test, 4 production-build smoke tests), Node `node:test` via tsx (258 server API tests, 409 frontend unit tests) |
| Linting | ESLint (typescript-eslint, react-hooks, unused-imports) |

---

## Getting Started

Requires **Node.js 24.20+** (`.nvmrc` pins 24.20.0, which CI uses too; `.npmrc` sets `engine-strict`, so `npm install` refuses an older Node).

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

This project was populated using the [TMDB (The Movie Database) API](https://www.themoviedb.org/documentation/api), which is free for non-commercial use. This product uses the TMDB API but is not endorsed or certified by TMDB (the app shows the same notice in the Add Movie dialog) — check [TMDB's terms of use](https://www.themoviedb.org/documentation/api/terms-of-use) before using fetched data beyond personal/non-commercial purposes.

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
| `Date Added` | not from TMDB: the time of the import, local, `YYYY-MM-DD HH:mm` (set once; Refresh never changes it) |
| `IMDb ID` | `imdb_id` |
| `Original Title` | `original_title` |
| `Overview` | `overview`, whitespace collapsed to one line |
| `Collection` | `belongs_to_collection.name` |
| `Music Director` | `credits.crew` with job `Original Music Composer`, `Music`, `Music Director` or `Composer`: first 3 distinct names |
| `Writer` | `credits.crew` with job `Screenplay`, `Writer`, `Story`, `Dialogue`, `Author` or `Novel`: first 3 distinct names |
| `Tagline` | `tagline` |
| `Spoken Languages` | `spoken_languages[].english_name` (else `name`) joined with `, ` |
| `Trailer URL` | `videos.results`: one YouTube video, type `Trailer` first, then official first → `https://www.youtube.com/watch?v=<key>` |
| `Certification` | `release_dates.results`: first non-blank certification for `IN`, else `US` → `UA (IN)`, `PG-13 (US)` |
| `Streaming (IN)` | `watch/providers.results.IN`: `flatrate`, then `free`, then `ads` provider names joined with `, ` (no rent/buy) |

The columns from `Keywords/Tags` down are optional and not shown in the UI. The in-app import fills each one only if your header has it, and never adds a column to an existing file. A file the app creates (first import with no `src/movies.csv`) gets all 30 columns, as `public/movies.template.csv` has. **Refresh from TMDB** fills these columns for older rows too (blank cells are filled; a stored value is kept when TMDB has none).

Leave a field **empty** when TMDB has no value — don't write a placeholder like `N/A` (the app reads a legacy `N/A` as empty, but it would otherwise show up in charts as a director/year called "N/A"). Multi-value columns (`Genres`, `Actors/Actresses`, `Production Company`, `Production Country`, `Keywords/Tags`) are split on commas in the charts, so a UK/US co-production counts toward both countries. A comma inside a single name is replaced by a space before joining (`Example Films, Inc.` → `Example Films Inc.`), so it isn't split into two. This is the format the in-app **Add Movie** import writes.

`credits`, `keywords`, `videos`, `release_dates` and `watch/providers` require appending `append_to_response=credits,keywords,videos,release_dates,watch/providers` to the `/movie/{id}` request (the app sends exactly that, one request per movie).

#### Or add movies from the app

You don't have to build the CSV by hand: the **Add Movie** button on the Movies page searches TMDB and writes the row for you, and **Refresh from TMDB** fills blank cells (a missing poster, trailer, keywords…) in rows you already have. Both need a TMDB key:

```bash
cp .env.example .env   # then set TMDB_API_KEY=<your key> in .env
```

`.env` is gitignored — the key never gets hardcoded or committed. `server/server.ts` reads it directly; without it, Add Movie shows a "not configured" error but the rest of the app works normally.

**The web app is the only tool that writes `src/movies.csv`.** The Python tools that used to ship with the project (`movie-search.py`, `backfill_posters.py`) were retired; they are in the git history up to 0.13.0. The server still notices when the file changes on disk (a hand edit, a save from Excel) and reloads it before its next import or delete, so such edits aren't overwritten. Don't copy another program's `movies.csv` over `src/movies.csv` while you also add or delete movies in the app: the copy would replace the app's changes.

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
| `npm run dev` | Start the Vite dev server and the Express backend together (`scripts/dev.ts`): if port 3000 or 5000 is taken it names the process holding it and starts nothing; Ctrl+C, or either server exiting, stops both and everything they started |
| `npm run verify` | The static checks CI runs before its tests: lint, both type-checks, the spec-scenario check and the review-tracker report (no test suites); stops at the first failure |
| `npm run dev:lan` | Same as `dev`, but the web app — and, through Vite's `/api` proxy, the API — is reachable from other devices on your network (`vite --host`); trusted networks only |
| `npm run preview` | Preview the production build locally |

### Build
| Script | Description |
|---|---|
| `npm run build` | Type-check and build frontend for production (`dist/`) |
| `npm run check:bundle` | After `build`: check the bundle budget (landing-page JS ≤ 400 kB gzip, no chunk > 500 kB minified, per-route first-visit budgets) and its composition (no Movies/Stats-only module or heavy antd component on the landing page, named vendor chunks present, no chunk cycle); prints per-chunk sizes. `-- --list <chunk>` prints a chunk's modules |
| `npm run build:server` | Compile Express backend to `server/dist/` |
| `npm run server:prod` | Run the compiled backend in production mode (`--production`): serves the built app from `dist/` and the API on one port |
| `npm start` | `build` + `build:server` + `server:prod` in one go |
| `npm run type-check` | Type-check the app (`tsconfig.json`) and the e2e specs + Vite/Playwright configs (`tsconfig.node.json`) without emitting files |
| `npm run type-check:server` | Type-check the Express server (`server/tsconfig.json`) |

### Testing
| Script | Description |
|---|---|
| `npm run lint` | Run ESLint across the project (any warning fails, `--max-warnings 0`), including the codebase's own rules (e.g. no antd `List`, no bare `React.lazy`, no raw error objects in server logs), then fail on any `@media` rule in `src/` |
| `npm run test:server` | Run server API tests (temp CSVs + stubbed TMDB — never touches `src/movies.csv`) |
| `npm run test:server:coverage` | Same tests, then print line/branch coverage per server file (no threshold, not in CI) |
| `npm run test:unit` | Run frontend unit tests for the shared `src/utils` helpers (no browser or server) |
| `npm run test:e2e` | Run Playwright E2E tests (headless): the Chromium suite and accessibility scans, plus a phone smoke test on WebKit |
| `npm run test:e2e:ui` | Run Playwright E2E tests with interactive UI |
| `npm run test:e2e:report` | Open the last Playwright HTML report |
| `npm run check:spec-tests` | Check that every OpenSpec scenario is named by a test (`// spec: <capability> \| <Scenario>`) or listed in `openspec/untested-scenarios.txt`, a list that may only shrink. `-- --list` prints scenario → test files |
| `npm run check:review-tracker` | List source files with no review row in `BUG_BACKLOG.md` §6, and rows whose file is gone (a warning; never fails) |
| `npm run record:tmdb [-- <id>]` | Manual, calls TMDB with your key: re-record the TMDB details response the import tests use (`server/__tests__/fixtures/tmdb-details.json`) |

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
│   ├── bootstrap.ts            # Startup helpers: PORT/TRUST_PROXY/ALLOWED_HOSTS/MOVIES_CSV parsing, .env, listen, shutdown
│   ├── app.ts                  # createApp() — middleware wiring, readiness, error handling
│   ├── catalogueStore.ts       # CSV catalogue store: load, op queue, append, rewrite, id index
│   ├── routes/                 # catalogue.ts (list/get/delete/restore/bulk-delete/file download), tmdb.ts (search/import/refresh)
│   ├── tmdbRow.ts              # TMDB details → catalogue row (import + refresh merge)
│   ├── pool.ts                 # mapWithConcurrency() for the refresh fetches
│   ├── hosting.ts              # Built SPA + client-route fallback (production)
│   ├── hostCheck.ts            # Host-header allowlist (DNS-rebinding guard)
│   ├── tmdb.ts                 # TMDB client (axios + retries)
│   └── __tests__/              # Server API tests (node:test, 258 tests; generate.ts = seeded value generator, fixtures/ = one recorded TMDB response)
├── tests/
│   ├── *.spec.ts               # Playwright E2E tests, one file per area (290 tests: dashboard, movies, movies-filters,
│   │                           # movies-mutations, movie-drawer, navigation, stats, charts, theme-motion, edge-cases)
│   ├── a11y.spec.ts            # axe accessibility scans: 16 views × dark/light (32 tests)
│   ├── smoke.mobile.spec.ts    # Phone smoke test on WebKit (iPhone 13 profile)
│   ├── e2eTeardown.ts          # Deletes the e2e run's catalogue copy
│   ├── helpers.ts              # Shared e2e helpers + mutation-guard fixture
│   ├── canvas.ts               # Chart test helpers: canvas text recording, pointer-cursor probing
│   ├── unit/                   # Frontend unit tests (node:test, 388 tests)
├── docs/
│   ├── screenshots/            # README screenshots
│   └── audit-findings-2026-10-08.md  # Codebase audit; findings tracked as OpenSpec changes
├── openspec/
│   ├── specs/                  # Current behaviour specs (15 capabilities, e.g. catalog-persistence,
│   │                           # analytics-drilldown, movie-browsing, accessible-ui, dev-quality-gates)
│   └── changes/                # In-flight changes; archive/ holds completed ones
├── playwright.config.ts        # Playwright configuration
├── scripts/
│   ├── check-bundle.ts         # Bundle size + composition check (npm run check:bundle)
│   ├── bundleChecks.ts         # Its pure checks (unit-tested)
│   ├── check-no-media.mjs      # Lint step: no @media in src/**/*.css
│   ├── check-spec-tests.ts     # Spec scenarios ↔ tests check (npm run check:spec-tests); logic in specTests.ts
│   ├── check-review-tracker.ts # Source files without a BUG_BACKLOG §6 row (npm run check:review-tracker); logic in reviewTracker.ts
│   ├── record-tmdb-details.ts  # Manual: re-record the TMDB fixture (npm run record:tmdb)
│   └── e2e-api.mjs             # Starts the e2e API on a temp copy of the template CSV
├── src/
│   ├── contexts/
│   │   ├── MoviesContext.tsx    # Global movie data provider (first-load vs background refresh)
│   │   ├── moviesLoad.ts        # Pure load decisions: error kind, first-load retry delays, tab-return re-check
│   │   ├── ThemeContext.tsx     # Theme provider: system / light / dark, synced across tabs
│   │   └── DrilldownContext.tsx # useDrillDown(): chart click → /movies?… pre-filtered (+ Stats scope, utils/drilldownScope.ts)
│   ├── components/
│   │   ├── Charts/             # BarChart, LineChart, HorizontalBar, Doughnut, Matrix,
│   │   │                       # Scatter (all theme-aware), ChartDataTable, chartRegistry (dev-only)
│   │   ├── StatsTabs/          # OverviewTab, PeopleTab, RatingsTab,
│   │   │                       # RuntimeTab, BoxOfficeTab, ExploreTab,
│   │   │                       # ChartBlock (shared card wrapper + PNG export)
│   │   ├── Sidebar.tsx         # Section links (a list of links, tooltips when collapsed)
│   │   ├── navItems.tsx        # The sections, shared by Sidebar and BottomNav
│   │   ├── AppCrashBoundary.tsx # Outermost error screen: plain HTML, one Reload page button
│   │   ├── TopBar.tsx          # Catalogue count, refresh indicator, template download, theme toggle (pages render their own heading)
│   │   ├── DashboardSection.tsx # Title + content wrapper, standardizes Dashboard sections
│   │   ├── FiltersDrawer.tsx   # Category/data-quality/range filters with option counts, opened via the Filters button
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
│   │   ├── api.ts              # The browser's API requests over fetch (getJson/postJson/deleteJson, ApiRequestError)
│   │   ├── chartMotion.ts      # Chart.js animation on/off for reduced motion
│   │   ├── chartTheme.ts       # CHART_PALETTE + CHART_PRIMARY/POSITIVE/NEGATIVE, STAT_ACCENTS/statValueColor(), withAlpha(), getCardStyle(), SPACING/FONT_SIZE tokens
│   │   ├── dashboardData.ts    # computeDashboard(movies, today): every Dashboard figure; Last Added and the random pick
│   │   ├── statsHelpers.ts     # groupByField, topNWithOther, averages and medians, parseRevenue, formatRevenue
│   │   ├── chartBuckets.ts     # Rating/vote/runtime buckets + countIntoBuckets/bucketToRange (shared with e2e)
│   │   ├── chartData.ts        # Chart.js data builders: bars(), makeDoughnut()
│   │   ├── filterChips.ts      # buildFilterChips, isFiltersActive — shared by the Filters button and chips row
│   │   ├── filterFacets.ts     # LIST_FACETS/RANGE_FACETS — every Movies filter declared once
│   │   ├── filterMovies.ts     # filterMovies() + countFacetOptions() — the Movies predicate and drawer counts
│   │   ├── preferences.ts      # readPref/writePref — remembered view and page sizes (localStorage)
│   │   ├── formatDate.ts       # formatDateDDMMYYYY — release dates rendered as DD-MM-YYYY
│   │   ├── exportCsv.ts        # moviesToCsv() + download: on-screen order, all catalogue columns, formula-safe, UTF-8 BOM
│   │   ├── posterSize.ts       # posterSrc(): TMDB poster size + 2x srcset for the displayed width
│   │   ├── filterSpans.ts      # Data min/max for range sliders + clamping restored ranges
│   │   ├── filterUrl.ts        # Filters ↔ /movies?… query string
│   │   ├── movieNumbers.ts     # movieNumbers(): every numeric column parsed once per row, null = unknown
│   │   ├── path.ts             # normalizePath — trailing-slash-safe nav highlighting
│   │   ├── search.ts           # SEARCHABLE_FIELDS + matchesSearch() — Movies search (shared with e2e)
│   │   ├── searchTokens.ts     # foldForSearch + searchTokens — search words/phrases (no language table)
│   │   ├── slugify.ts          # Chart title → PNG file name
│   │   └── languages.ts        # ISO code → display name
│   ├── hooks/
│   │   ├── useMovies.ts
│   │   ├── useDebounce.ts
│   │   ├── useReducedMotion.ts # Follows the OS reduced-motion setting, live
│   │   └── usePersistedFilters.ts  # Filters: address first, else sessionStorage; validated on restore
│   ├── theme/
│   │   ├── resolveTheme.ts     # The theme rule + cycle order (public/theme-init.js checked against it)
│   │   └── tokens.ts           # Shell colours, one source (checked by tests/unit/themeTokens.test.ts)
│   └── types/
│       ├── api.ts              # Every API reply/request shape, shared by server, client and tests
│       └── movie.ts
```

---

## E2E Testing

Playwright tests cover the full user journey across 30 suites (290 tests), one spec file per area (`tests/dashboard.spec.ts`, `movies`, `movies-filters`, `movies-mutations`, `movie-drawer`, `navigation`, `stats`, `charts`, `theme-motion`, `edge-cases`), so `npx playwright test tests/stats.spec.ts` runs one area:

- **Dashboard** — layout, highlight cards (click-to-drawer), CTA navigation to Movies/Stats, Total Box Office stat click-to-tab, empty-catalogue state, a click well above a release-trend point still drilling down to that year, no legend on the single-series rating chart, Top Rated matching Stats › Explore Highest Rated (vote-count minimum), a failed movie-details download keeping the page up, retrying on the next click and offering a page reload, a drawer crash shown as the error view (not as a failed download), unknown revenue/ratings not shown as real values, accessible names on cards, Recent Releases as a list of buttons, h4 section headings, Recent Releases' empty message when no movie has a date, every stat card opening its Stats tab (click and keyboard), future-dated films kept out of Newest/Recent but counted in Total Movies, Most Voted by vote count, Last Added with and without an added date, the random pick (only qualifying film, a second press changes it, hidden when nothing qualifies), a failed route download recovering on Try Again (without waiting for the catalogue) and Try Again waiting for the catalogue reload after a crash, sections in order, Total Movies emphasised, a genre slice drilling down and the Other slice not clickable
- **Movies** — layout, table/grid toggle, drawer from row and card, search, filters drawer (open/close, language/genre filters), empty state, clear/reset, active-filter dot indicator, sorting, pagination, page size, CSV export
- **Movies Grid View** — poster image renders (real or fallback), card keyboard-activatable (Enter), grid pagination page-size changer
- **Movies Grid Sort** — every grid sort option orders the cards as expected (mocked catalogue)
- **Movies Advanced Filters** — director, runtime and revenue filters narrowing mocked rows to exact counts (unknown runtime/revenue excluded), a year-slider drag applied once on release, the language picker found by typing its name, the actor/country/company/keyword and missing-data filters, Any/All matching (the toggle disabled until something is selected), option counts with a selected dead option still removable, the log-scale revenue slider announcing dollars
- **Movies view and page size are remembered** — Table/Grid and each view's page size survive a reload once chosen; the phone default (Grid) applies only while nothing is saved
- **Movies Add & Delete** — Add Movie search → import → "Added" → refetch, and Delete via Popconfirm → refetch → drawer closes, the background refresh announced as a status, a new search replacing a running one, a `409` shown as "Added", a blank server error still showing a message, Import offered again after a delete, an earlier import error kept visible, a delete finishing after switching movies leaving the new drawer alone, a delete from page 3 keeping the rating sort and page, two imports in flight each with their own progress, and unknown runtime/rating/date shown as unknown (TMDB and every write are `page.route`-mocked) Also: Undo in the delete notice restoring the movie, bulk delete and bulk refresh of ticked rows (one request, a summary of what happened), a new search clearing the selection, the drawer's Refresh from TMDB showing the new values, picking another matching person, the Director toggle, result posters loading a small TMDB size, and the dialog's TMDB notice and link
- **Navigation** — sidebar links, 404 page, back-to-dashboard, sidebar collapse, page title and tab title updates with focus moving to the new heading (but not on the first page, even after Stats rewrites `?tab=` or a reload), the 404 heading, navigating away from a crashed page and re-opening the crashed section from its default tab, the keyboard-operable sidebar toggle and `nav` landmark, sidebar collapsed on a tablet-width load, the collapsed logo link's name, Back keeping the scroll position while a nav link opens the new section at the top, sidebar links as a list of links (keyboard, a collapsed link's tooltip on focus, focus kept when the sidebar collapses)
- **Mobile** — phone viewport shows the bottom nav instead of the sidebar, and its links work (named by their visible label only); a sort on a column hidden by narrowing the window is cleared, also for the export
- **Stats Page** — all 6 tabs load, charts render, TopN explorer metric switching, tab persistence, Release Year Range slider + Reset, chart PNG download, tab switches that don't remount the page, whole-number count tooltips, a continuous per-year chart with no Unknown point, empty states (empty catalogue, a range with no releases), the year range clamped or reset after a refresh, Top 10 "Oldest" by release date, the Top 10 toolbar at 320 px, rating averages leaving out unrated films, no Unknown radar spoke, a gap-filled average-vote-by-year line that drills down, a co-production counted toward each country
- **Dashboard chart data** — every chart card showing its figures as a captioned table, a genre row drilling down from the keyboard with the genre's total, a zero year and an empty rating bucket as plain rows, each card's click hint
- **Stats chart data** — "Show data" listing every Movies by Language bar with its count (`aria-expanded` toggling), a row button drilling down like the bar, an "Other" row without a button, the scatter table listing films, the CSV download (BOM, raw numbers), the PNG export drawing the title and the scope
- **Stats coverage and averages** — the "Based on N of M movies" line on a Box Office chart (none when nothing is left out, recounted for a narrowed scope), the films behind each genre average in its data table, a director whose films have one vote each left out of Highest Rated Directors once 10+ films have 50+ votes
- **Stats film clicks** — the first Top 50 Longest bar opening the longest film, two same-named films each opening their own, data-table rows and vote-scatter points opening the film, an actor bar and a company segment drilling down (within the scope; "Other" not a target), the log vote axis and its "Fewer than 50 votes" band (none in a small catalogue)
- **Stats regrouped tabs** — a Runtime Distribution bar listing exactly the films it counts, Movies by Country on Overview, Biggest Flops (largest loss first, a sentence when nothing lost money), Budget vs Revenue guide lines and rows, median revenue by genre with mean and films, a director × actor pair drilling down by both
- **Chart readability** — Top 50 Longest naming every film (a long name shortened on the axis, whole in the tooltip), doughnut shares in the tooltip and table, heatmap empty cells unfilled and a key following the mode, an exact registry click on a bar drilling down with its count
- **Stats Overview** — Total runtime (nothing "Watched"), final numbers on first paint and after a scope change (no count-up), "—" for unknown runtimes, Longest Runtime opening its film, a shared Shortest Runtime opening Movies with those films, Earliest Release opening that year within the scope
- **Stats Explore tab** — a Top 10 name opening the drawer on Stats, a drawer drill-down ignoring the Stats scope, Lowest Rated and Most Voted order and formatting, Most Recent leaving out a future film, the ranking kept after leaving Stats, heatmap share tooltips, empty cells not clickable and a cell drilling down to genre + decade
- **Stats scope** — the year range in the address without a history entry, Back after a drill-down restoring it, a scoped address surviving a reload, an invalid year ignored, a range outside the data dropped, "Stats for these N movies" from Movies, chip removal and Clear all, the count link opening Movies with the same list, an inexpressible drill-down explained (and one inside the scope opening Movies), a scope with no movies
- **Theme** — default dark, toggle to light, reload persistence, OS changes followed live until a toggle (and ignored after), nothing saved on a first visit, another app's bare `theme` key ignored, the theme painted before React mounts, a first visit on a light-mode OS opening in light, the selected Stats tab readable on the light theme (darker accent), the button cycling back to System (nothing saved, OS changes followed again), its name stating setting and action, a change reaching another open tab
- **Reduced motion** — with the OS preference set: `data-motion="reduce"` on the page, Stats Overview showing its final numbers with timers paused, the movie drawer opening with no running animation, and the card hover lift not moving
- **Filter Persistence** — search filter survives route changes via `sessionStorage`; filters still restore when `localStorage` is blocked, and the app works with all site storage blocked
- **Filters in the address** — a bookmarked filtered view opening the same filters in a fresh session, a drill-down kept after a reload, Back after a Stats drill-down showing its tab, three filter edits and one Back returning to the Dashboard, an invalid parameter ignored, an address range clamped to the data (chip and address), an address range covering all the data dropped, filters kept on reload with all storage blocked, a bare `/movies` with no parameters
- **Edge Cases** — search ignoring accents and surrounding whitespace, filter chips removable by keyboard, named slider handles, a saved genre filter on a catalogue without Genres, runtime 0 treated as unknown, Export CSV's screen-reader hint and filtered filename, Language sorted by its shown name, a row missing Genres/Release Date rendering in every view (table, grid, drawer, Stats tabs), grid-card accessible descriptions, CSV export BOM + guarded header names, combined filters, pagination, sort + filter combo, a failed first load showing the server's reason with no catalogue count (and still naming the page and moving focus on navigation), a first-load 503 retried automatically, a server that starts late retried until it answers, a server that never answers reported as unreachable with the start commands, a refresh finding the server stopped keeping the data, a tab-return re-check after a minute (silent, sort and page kept), a non-list `/api/movies` response showing the load error (not the crash screen), Clear all dropping the search without waiting for the debounce (Playwright clock)
- **Drill-down consistency** — clicking a Dashboard rating bar opens exactly the movies it counted (and opening the filters drawer doesn't rewrite the range, nor does moving the other vote handle); a Stats drill-down carries the Release Year Range scope; `?tab=bogus` falls back to Overview; a drill-down never renders the filters saved earlier in the session; a decade drill-down past the data is clamped like a restored range; a decade partly outside the year range lists only the years inside; a 90-minute movie lands in 90–120, not 60–90; the "> 180 min" bar lists every longer movie; an "Unknown" bar has no pointer and doesn't navigate. Bars are located on the canvas via the pointer cursor the chart wrappers set over clickable elements; expected counts come from `/api/movies`, so the tests work on any dataset

Tests run automatically on every push and pull request to `main` via GitHub Actions (see `.github/workflows/ci.yml`).

### Run tests locally

```bash
# Install browsers (first time only)
npx playwright install chromium webkit

# Run headless
npm run test:e2e

# Interactive UI mode
npm run test:e2e:ui

# View HTML report after a run
npm run test:e2e:report
```

The e2e run starts its own servers: the API on port 5100, serving a fresh temporary copy of `public/movies.template.csv` (in `movie-dash-e2e` under your OS temp folder, deleted when the run ends), and Vite on port 3100. It never reuses a running `npm run dev` and never reads your `src/movies.csv`. To run it on a copy of another file, set `E2E_CSV` (e.g. `E2E_CSV=src/movies.csv npm run test:e2e` in Git Bash, or `$env:E2E_CSV='src/movies.csv'; npm run test:e2e` in PowerShell). If port 3100 or 5100 is busy the run fails at once, before any catalogue is copied. In CI a stray `test.only` fails the run (`forbidOnly`). A few smoke tests (`tests/prod.smoke.spec.ts`, project `chromium-prod`) run against the production build served by the API itself, with its Content-Security-Policy, and fail on any policy violation; locally they need `npm run build` first and are skipped without it. A test also fails when a page logs a console error or throws an uncaught error it didn't declare as expected ("Failed to load resource" lines from mocked error responses don't count), and the job summary lists any test that only passed on CI's retry. Tests run in parallel; a local failure keeps a Playwright trace.

**Accessibility scans** (`tests/a11y.spec.ts`, 32 tests): axe (`@axe-core/playwright`, WCAG 2.1 A/AA) scans the Dashboard (also with a chart data table open), the Movies table, grid, movie drawer, filters drawer and Add Movie dialog, every Stats tab, a scoped Stats page, a shown chart data table and the Stats movie drawer, in dark and light. A serious or critical violation fails the test unless a short reviewed allowlist (`A11Y_ALLOWLIST` in `tests/helpers.ts`, one entry today: an antd-internal table row) covers it; an entry that no longer matches fails too. Each test attaches the full axe report as JSON.

**Phone smoke test** (`tests/smoke.mobile.spec.ts`): one walk-through on WebKit with an iPhone 13 profile (Dashboard, bottom nav, search, a movie's drawer, a genre filter, a Stats tab, the theme toggle, a Dashboard rating bar taking two taps). The test has a 90 s budget (`test.slow()`). The rest of the suite runs on Chromium only.

### Server API tests

```bash
npm run test:server
```

258 tests (Node's built-in `node:test`, run via `tsx --test`, ~5s) exercise the Express API through `createApp()` (`server/app.ts`), plus the catalogue store on its own (`server/catalogueStore.ts`). Each test gets its own CSV in an OS temp directory — **they never read or write `src/movies.csv`** — and TMDB is stubbed, so no network or API key is needed. Coverage includes every route, helmet headers, rate limiting, TMDB retry/backoff, and the catalogue-safety guarantees: serialized writes (concurrent deletes, import during delete), duplicate-import rejection, external edits surviving in-app writes, BOM / CRLF / missing-trailing-newline files (kept as they are on rewrite), blank trailing header cells, formula-escaping round-trips, commas inside a name stripped on import, `Language` codes trimmed and lower-cased on load, failed-write rollback, and accurate error codes. Also covered: the TMDB key never reaching the logs, a 15 s TMDB deadline (`Retry-After` honoured), unusable TMDB bodies rejected with `502`, unexpected handler errors returning `500` without crashing the server, duplicate-header files never being rewritten, the `ETag` changing across restarts, deletes surviving a concurrent external write, and retries on transient Windows file locks. The startup helpers (`server/bootstrap.ts`) are covered too: strict `PORT` parsing, `.env` read errors, port-in-use errors, graceful shutdown waiting for catalogue writes, and a failed startup load reported as an error instead of an empty list. Production hosting is covered as well: hashed assets cached as immutable and `index.html` as `no-cache`, the client-route fallback, JSON `404` for unknown `/api` paths, the Content-Security-Policy, and `TRUST_PROXY` (off by default; per-client rate limiting behind a proxy). The 0.13.0 routes are covered too: a backup before every rewrite (pruned to the newest 5; a failed backup refuses the rewrite), restoring a deleted movie, the byte-for-byte file download, refresh from TMDB and bulk delete (one rewrite each, a concurrent external write redone), keywords on import, person and director search, and the `Host` allowlist (`421` for unknown names). The 0.14.0 work is covered too: the import's extended columns and `Date Added` (lenient parsing, names de-duplicated as stored, the 30-column header of a new file matching the template), refresh filling blank extended columns without touching `Date Added`, and `MOVIES_CSV` path checks. Also `API_RATE_LIMIT` parsing, and the richer search results (overview, rating, original title) and the TMDB/IMDb id lookup (malformed ids rejected before any TMDB call). Generated cases go beyond hand-picked ones: seeded random values (separators, quotes, line breaks, formula characters, a stray byte-order mark, emoji, right-to-left and long text) round-trip through the file in every format, and seeded random sequences of concurrent adds, deletes, restores, refreshes and outside edits keep the file and the list in step; a failure prints its seed (`MOVIE_DASH_SEED=<n>` replays it). CORS, gzip compression and the `RateLimit-*` headers have their own tests, and the import tests also run on one recorded TMDB response. Runs in CI before e2e, on Linux and on Windows.

### Frontend unit tests

```bash
npm run test:unit
```

409 tests (Node's built-in `node:test`, run via `tsx --test`, no browser or server) for the shared display helpers in `src/utils` and the chart wrappers' `formatNumber`: revenue labels at unit boundaries (`$1.0M`, not `$1000K`), `withAlpha` colour parsing (`#RGB`/`#RRGGBB`, anything else throws), `DD-MM-YYYY` date formatting (input trimmed, other shapes passed through, missing or blank values give an empty string), language-name lookup (including inherited keys like `constructor`), multi-valued grouping, top-7-plus-Other, the half-open chart buckets used by drill-downs, the range-slider helpers (rc-slider step alignment, readable revenue step, runtime 0 left out of the slider span), `parseVote` (vote 0 = unrated), accent-folded search, saved-filter validation, the shared ranking/average helpers, chart ink colours, CSV formula escaping, and the install-script allowlist matching the locked esbuild version, distinct colours for 7 + Other categories, and the CSV export's columns (every row's keys, not just the first row's; header names guarded). Poster size selection (`posterSrc`: the smallest TMDB width that fits, a 2x variant, non-TMDB URLs left alone) is covered too, and so are the shell theme colours (`themeTokens.test.ts`: the copies in `index.css`/`index.html` match `src/theme/tokens.ts`, and shell text keeps 4.5:1), the theme rule (`themeInit.test.ts`: `public/theme-init.js` run in `node:vm` agrees with `resolveTheme` for every saved value × OS setting), filters ↔ address encoding (`filterUrl.test.ts`), the catalogue number rules (`movieNumbers.test.ts`), the stat value colours (`statAccents.test.ts`: every accent and its light-theme shade at 4.5:1 or more, plain and on the hero tint), the Dashboard figures (`dashboardData.test.ts`: unknown values, Most Voted, future dates, the trend end, Last Added and the random pick) the catalogue load decisions (`moviesLoad.test.ts`: error kinds, retry delays, tab-return re-check), the Movies predicate (`filterMovies.test.ts`: every filter, Any/All, option counts, and each rating/vote/runtime bucket equal to its drill-down's list), multi-word and quoted search (`search.test.ts`) the log-scale revenue slider (`filterSpans.test.ts`), the drawer's sections and allow-listed links (`movieDetails.test.ts`), the shared sort with unknowns last and its address form (`movieSorts.test.ts`) the pasted TMDB/IMDb link parser (`tmdbLink.test.ts`), the Stats drill-down merge with its scope (`drilldownScope.test.ts`), the Top 10 rankings (`topNMetrics.test.ts`), the Decade × Genre figures (`heatmap.test.ts`), the Overview figures (`overviewFigures.test.ts`), the chart data tables and their CSV (`chartTable.test.ts`), the chart palette measured for colour-blind readers (`chartTheme.test.ts`: neighbouring colours, "Other" grey, contrast), category names like `constructor` or `__proto__` counted like any other (`statsHelpers.test.ts`) the spec scenario check (`specTests.test.ts`), the CI workflow's pins and limits (`ciConfig.test.ts`), the compiler settings (`tsconfigSettings.test.ts`), the dev runner's decisions (`devRunner.test.ts`), and generated filter combinations (`filterPipeline.test.ts`: seeded random filters and movies checked across the address encoding, the chips, the range filters and the Stats drill-down merge; a failure prints its seed, `MOVIE_DASH_SEED=<n>` replays it). Playwright ignores `tests/unit/`. Runs in CI after the server tests.

## API

The Express server exposes JSON endpoints — every response, success or error, is a JSON body:

| Endpoint | Description |
|---|---|
| `GET /api/health` | `{ status: "ok" \| "loading" \| "error", movies: <count> }`. `error` means the CSV exists but couldn't be loaded at startup (e.g. a repeated column name); catalogue routes then return `500` until the file is fixed, and the next request retries the load |
| `GET /api/movies` | All movies as a JSON array. Returns `503 { error: "Data still loading" }` while the CSV is still being read on boot. Sent with `Cache-Control: no-cache` + `ETag` (`304` when unchanged). Re-reads the CSV first if another tool changed it on disk |
| `GET /api/movies/:id` | A single movie by `Movie ID` (re-reads the CSV first if another tool changed it). Returns `404 { error: "Movie not found" }` if no match, or `400 { error: "Invalid movie id" }` if the param is missing/too long |
| `DELETE /api/movies/:id` | Removes the movie from the catalogue and rewrites `src/movies.csv`. Returns the deleted movie, `404` if no match, or `500` if the file write fails (the file and the served catalogue are left unchanged). Redone on the new contents if another tool writes the file mid-delete; refused (`500`) while the CSV header repeats a column name. Backs the file up to `src/.backups/` first (newest 5 kept); a failed backup is a `500` with nothing changed |
| `POST /api/movies/:id/restore` | Undo for one of the last 20 deletes since the server started: appends the remembered row again and returns it (`201`). `404` if nothing is remembered for the id, `409` if it's already back in the catalogue, `500 { error: "Failed to restore movie" }` if the write fails |
| `POST /api/movies/refresh` `{ ids }` | Re-fetches 1–50 catalogue movies from TMDB (4 requests at a time) and updates their TMDB-derived columns (the optional ones such as `Writer` or `Trailer URL` included) in one rewrite, keeping row order, `Movie ID`, `Date Added`, columns the import doesn't produce, and any stored value TMDB returns empty. Returns `{ results: [{ id, status: "refreshed" \| "not_found" \| "failed" }] }`; `400` for a bad id list, `503` without `TMDB_API_KEY` |
| `POST /api/movies/bulk-delete` `{ ids }` | Removes every row for 1–200 ids in one rewrite (backed up first). Returns `{ deleted, missing }`; `500` leaves the file unchanged; `400` for a bad id list |
| `GET /api/catalogue/file` | `src/movies.csv` byte-for-byte as an attachment (`movies-YYYY-MM-DD.csv`). Works even while the file can't be parsed; `404` if there is no file yet |
| `GET /api/tmdb/search?query=&person=&role=&personId=&year=` | Proxies a TMDB movie/person search (server-side only — `TMDB_API_KEY` never reaches the client). `year` (4 digits) narrows by release year. `person` (alias `actor`) searches a person's films: `role=cast` (default) or `director` (`400` otherwise); the reply adds `people` (up to 5 matches with `knownFor`, `department`, `profileUrl`) and the `personId` shown — pass another `personId` to see that person's films. Returns `{ results: [...] }`, each flagged `alreadyImported` against the current file. Person results list each movie once, most popular first. `503` if `TMDB_API_KEY` isn't configured or the CSV is still loading, `400` if both `query` and `actor` are empty |
| `POST /api/tmdb/import` `{ movieId }` | Fetches the movie's details, credits, keywords, videos, release dates and watch providers from TMDB in one request and appends it to `src/movies.csv`. Returns the new movie (`201`); `409` if already in the catalogue (including a duplicate import still in flight); `404` if TMDB has no such movie; `502` if the TMDB request fails after retries; `500 { error: "Failed to save movie" }` if the CSV write fails; `503` while the CSV is still loading; `400` for an invalid `movieId` |

Responses are gzip-compressed; `/api/movies` is sent with `Cache-Control: no-cache` plus an `ETag`, so browsers revalidate (cheap `304` when nothing changed) and always see a just-added or just-deleted movie. Routes live under `/api` so Vite's dev proxy can forward API calls to Express without colliding with the client-side `/movies` route — a bare `/movies` proxy prefix would intercept the browser's SPA navigation and return raw JSON instead. In development, Vite proxies `/api` requests to the Express server automatically (see `vite.config.ts`).

---

## Security

- **`helmet()`** sets standard security headers on every response. The Content-Security-Policy keeps helmet's defaults (`default-src 'self'`, `script-src 'self'`, `object-src 'none'`, …) and adds only what the app loads: TMDB posters and the `data:` poster placeholder (`img-src 'self' data: https://image.tmdb.org`), and Ant Design's runtime `<style>` tags (`style-src 'self' 'unsafe-inline'`). `upgrade-insecure-requests` is left out so a plain-HTTP deployment (e.g. on a LAN) keeps working.
- **Local-only by default** — the API listens on `127.0.0.1` (override with `HOST`, e.g. `HOST=0.0.0.0` for a deployment), and the Vite dev server listens on `localhost`. The API has no authentication, so nobody else on your Wi-Fi can list or delete your movies. `npm run dev:lan` opens the dev web app to the network, and its `/api` proxy lets LAN devices use the API too (port 5000 itself stays loopback), so use it only on a trusted network.
- **Host-name allowlist** — requests whose `Host` header isn't a local name, the listen address or an `ALLOWED_HOSTS` entry get `421 Misdirected Request` before any route runs. That stops a DNS-rebinding page (a hostile site whose name is pointed at `127.0.0.1`) from using the API same-origin. On by default; it only switches off for `HOST=0.0.0.0` without `ALLOWED_HOSTS`.
- **Rate limiting** — `/api/*` is capped at 300 requests/minute per client (`express-rate-limit`, `API_RATE_LIMIT` to change it); over the limit returns `429`. Behind a reverse proxy, set `TRUST_PROXY` (see [Deployment](#deployment)) so clients are told apart by `X-Forwarded-For` instead of all sharing the proxy's bucket; it's off by default because trusting that header without a proxy lets clients spoof it.
- **CORS allowlist** — only `CLIENT_ORIGIN` (env var, defaults to `http://localhost:3000`) may call the API cross-origin, instead of an open `cors()` reflecting any origin. Only needed when a frontend on another origin calls the API — the single-process production setup is same-origin.
- **Input validation** — `Movie ID` route params are length-checked before use.
- **Error handling** — a catch-all Express error-handling middleware returns a generic `500 { error: "Internal server error" }` instead of leaking stack traces; errors are still logged server-side. Every async route forwards its errors there, so one bad request can't crash the process. Client errors from body parsing pass through as their real status (`400` malformed JSON, `413` body over 10 KB).
- **TMDB key stays server-side** — `TMDB_API_KEY` is only ever read in `server/server.ts`; the browser never sees it, and it never appears in server logs (TMDB failures are logged as a status/code/path summary, never the raw HTTP-client error, which would contain the key). CSV rows appended via the in-app Add Movie import are sanitized against formula injection (`=`, `+`, `-`, `@` prefixes get a leading `'`); the server strips that `'` when reading, so the UI shows the original title and rewrites never double-escape.
- CI runs `npm audit --audit-level=high` (no high/critical advisories; `shell-quote` is pinned via `overrides`) before lint, the spec scenario check (`npm run check:spec-tests`), the review-tracker report (`npm run check:review-tracker`, a warning only), server type-check, build, bundle budget (`npm run check:bundle`), server tests, frontend unit tests and e2e. A second job runs the server and unit tests on Windows.

---

## Performance

- **gzip compression** on all API responses (`compression` middleware)
- **HTTP caching** — `/api/movies` sent with `Cache-Control: no-cache` + `ETag` (revalidates with a `304` when unchanged). In production, Vite's content-hashed `/assets/*` files are served `public, max-age=31536000, immutable`, while `index.html` (and the other un-hashed files) are `no-cache`, so a redeploy takes effect on the next load
- **Debounced search** — table search input debounced via `useDebounce` to avoid re-filtering on every keystroke
- **Single fetch, shared context** — movie data fetched once in `MoviesContext` and reused across the dashboard and all stats tabs, not re-fetched per component
- **Memoization** — derived data (filtered/sorted movie lists, chart datasets, stat aggregations) computed with `useMemo` throughout, so expensive recalculation only happens when the underlying movies or filters actually change; every chart wrapper in `src/components/Charts/*` also memoizes its Chart.js `options` object, so an unrelated parent re-render doesn't force a full chart rebuild
- **Tree-shaken Chart.js** — `src/main.tsx` registers only the specific controllers/elements/scales/plugins actually used, instead of Chart.js's `registerables` (the entire library)
- **Code splitting** — Movies and Stats are `React.lazy` routes, and the Dashboard's movie drawer loads on first open. antd isn't forced into one vendor chunk, so each route only downloads the antd components it uses (Table, Slider, Drawer, Modal and so on stay out of the landing page). React and Chart.js get their own long-lived vendor chunks, and antd's theme engine plus the components every route uses go in `vendor-antd-core`/`vendor-antd-shell` (see `vite.config.ts`)
- **Bundle budget** — `npm run check:bundle` (run in CI after the build) fails if the landing page's initial JavaScript (the entry chunk plus everything it statically imports, gzipped) goes over **400 kB**, or if any chunk is over **500 kB** minified. It also fails if a Movies/Stats-only module or a heavy antd component (table, drawer, modal, slider…) lands on the landing page, a named vendor chunk goes missing, axios (server-only) appears in any chunk, chunks import each other in a cycle, or the Movies (200 kB), Stats (60 kB) or movie-drawer (50 kB gzip) first visit grows past its budget. It prints a per-chunk size table (also to the GitHub Actions job summary). It's currently about 333 kB gzip, down from 517 kB
- **CSS hover lift** — stat cards and grid cards lift on hover with a CSS transform transition (`.lift-on-hover` in `src/index.css`) instead of an animation library; under reduced motion only the shadow and border change

---

## Deployment

Production is a single Node process: the Express server serves the built app from `dist/` **and** the `/api` routes on one port, so the frontend's relative `/api` calls just work — no separate static host, no CORS setup.

Requires **Node.js 24.20+** (`engines` in `package.json`, `.nvmrc`).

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
| `MOVIES_CSV` | `src/movies.csv` | Path of the catalogue file. A relative path is resolved against the folder the server is started from. The file may not exist yet (the first import creates it), but naming a directory, a file in a missing folder, or a path under a file stops the server at startup. Backups (`.backups/` beside the file) and **Download catalogue file** follow it. `data/` is gitignored for this (`MOVIES_CSV=data/movies.csv`); a path outside the project works too |
| `API_RATE_LIMIT` | `300` | Requests per minute per client on `/api` (a whole number, 1 or more; anything else stops the server at startup). The e2e run raises it, since all its test workers reach the API as one client |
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

---

## Contributing

1. Fork the repo and create a branch off `main`.
2. Make your changes, keeping with the existing code style (`npm run lint`).
3. Run `npm run verify` (lint, type-checks, spec and tracker checks), then `npm run test:server`, `npm run test:unit` and `npm run test:e2e`, before opening a PR.
4. Open a PR describing the change and why.

---

## License

MIT — see [LICENSE](./LICENSE).

---

## Changelog

`package.json` version follows [Semantic Versioning](https://semver.org/). See [CHANGELOG.md](./CHANGELOG.md) for release notes. See [features.txt](./features.txt) for a plain-text feature list, [BUG_BACKLOG.md](./BUG_BACKLOG.md) for open bugs and the per-module review tracker, and [CLAUDE.md](./CLAUDE.md) for repo/architecture notes aimed at AI coding agents.
