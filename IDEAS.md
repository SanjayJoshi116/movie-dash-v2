# Open ideas (index, updated 2026-12-12: none open)

**No open ideas.** The 27 ideas this index listed on 2026-12-12 (P1 20, P2 5, P3 2) were all done by
seven OpenSpec changes archived the same day: `template-starter-cleanup`, `repo-hygiene-files`,
`docs-truth-pass`, `release-routine-checks`, `agent-context-slim`, `screenshot-script` and
`backups-pin-operation-start` (see `CHANGELOG.md` `[Unreleased]`). Their write-ups stay in the
sections below for reference until they move to `docs/ideas-done.md`. Confirmed defects go to
`BUG_BACKLOG.md` as a B-ID, not here. Finished batches (A–O) are in `docs/ideas-done.md`; the coverage
tables ("Modules outside §6") follow the sections.

# IDEAS — `public/movies.template.csv`

Scope: the committed sample catalogue: 1 header + 5 rows, 30 columns (the header equals
`NEW_FILE_COLUMNS`, checked in `tmdbRow.test.ts:176`; the 18 core columns are filled, the 12
extended ones blank), LF, no BOM, trailing newline. It isn't in the §6 tracker. Re-checked
2026-12-12.

The five rows have two jobs. They are the default server-test fixture (`FIXTURES.basic`), and they
are the default e2e dataset, because `scripts/e2e-api.mjs:27` serves a temp copy unless `E2E_CSV`
is set. Vite also ships the file in `dist/`, for the TopBar download link.

---

## P1 — worth doing next (correctness, test integrity)

### P1.1 Stop the server tests from depending on the template's contents
`FIXTURES.basic` reads this file (`server/__tests__/helpers.ts:29`), and `start()` uses `'basic'`
by default (`helpers.ts:186`). There are about 24 bare `start()` calls across 6 test files, and
some assume "5 rows, ids 1–5" (e.g. `routes.test.ts:21/:30/:60`). So any edit to the starter
breaks unrelated server tests. It also breaks the CLAUDE.md rule that fixtures are built in code.
- Build `basic` in code, like the other fixtures (`csvRow(...)`), and keep the template checked
  only for *conformance* (P1.2).
- Once the file is free to change, give the sample rows ids TMDB can't have (e.g. a reserved
  high range). Ids 1–5 are real films (2 = *Ariel*, 5 = *Four Rooms*), so a kept sample row
  marks the real film as **Added** in Add Movie.
- The e2e default dataset (`e2e-api.mjs:27`) is a second coupling. Its tests are
  dataset-agnostic, so it needs no change, but keep it in mind when editing rows.

### P1.3 Line up `Keywords/Tags` with the writers — ◐ partly done
*◐ Done: the column position matches `NEW_FILE_COLUMNS`.* Left: the 5 keyword cells hold
space-separated words (`action hero sequel blockbuster`), but the import writes `, `-joined names
(`joinNames(keywords)`, `server/tmdbRow.ts:169`). Fix: rewrite those 5 cells as `, `-joined names.
It's a one-line data fix.

### P1.5 Fake poster URLs make real network calls — ◐ partly done
*◐ Done: `tests/movies-mutations.spec.ts:214` and `tests/prod.smoke.spec.ts:58` route
`image.tmdb.org`.* Left: the template's 5 made-up `image.tmdb.org/.../example-poster-N.jpg` URLs
still go out to the network and 404 in dev and in every other e2e test, because the
`tests/helpers.ts` context guard covers `**/api/**` only. Fix one of two ways:
- blank the template's `Poster URL`s (which also tests the documented blank case);
- or add `context.route('https://image.tmdb.org/**', …)` to a local stub image in
  `tests/helpers.ts`, next to the `/api` guard.

*Removed 2026-12-12 (done, moot or not worth it for a one-user local app): P1.4 (folded into P1.1), P2.1, P2.2, P2.3, P2.4, P2.5, P3.1, P3.2, P3.3, P3.4, P3.5 moot, open questions — see git history.* *Triaged again 2026-12-12: P1.2 removed (the header is already pinned by `tmdbRow.test.ts`; the five rows rarely change, so a full conformance test costs more than it saves). P1.1, P1.3 and P1.5 all edit the template: do them as one change.*

---

# IDEAS — `.env.example`

Scope: the committed config template (37 lines: `TMDB_API_KEY`, plus commented-out `HOST`,
`PORT`, `TRUST_PROXY`, `CLIENT_ORIGIN`, `ALLOWED_HOSTS`, `MOVIES_CSV` and a note on `NODE_ENV`).
Node is the only reader (`process.loadEnvFile(cwd/.env)`). The README now describes the file
(`README.md:204-207`) and lists every variable (`:519-530`). It isn't in the §6 tracker.
Re-checked 2026-12-12.

---

## P1 — worth doing next (wrong behaviour, drift)

### P1.1 The placeholder key counts as configured
The server returns `503 "TMDB_API_KEY not configured"` only when the key is falsy
(`server/routes/tmdb.ts:132/238/313`). After `cp .env.example .env` with no edit, the key is
`your_tmdb_api_key_here`. The server then calls TMDB, gets a `401`, and Add Movie shows a generic
TMDB failure instead of "not configured".
- Easiest fix: ship the line blank (`TMDB_API_KEY=`), with the instructions in a comment above
  it. A forgotten edit then means "not configured", with no code change.
- Name the right credential in that comment: "the v3 **API Key** (32 hex characters) from TMDB
  Settings → API, not the v4 Read Access Token (`eyJ…`)". Pasting the token is the other common
  `401`.
- Same edit: add a commented `# API_RATE_LIMIT=300` block with a one-line explanation (read by
  `server/bootstrap.ts`, listed in the README, missing here; was P3.1).

*Removed 2026-12-12 (done, moot or not worth it for a one-user local app): P1.2 done (README lists the variables), P1.4 (folded into P1.1), P2.1, P2.2, P2.3, P2.4 moot, P2.5 moot, P2.6 (it's `.gitignore` P1.3), the speculative knobs of P3.1 (`TMDB_LANGUAGE`/`REGION`, `LOG_*`, `VITE_PORT`), P3.2, P3.3, P3.4, open questions — see git history.* *Triaged again 2026-12-12: P1.3 removed (a duplicate of README P1.2, which checks env vars too); P3.1 folded into P1.1.*

---

# IDEAS — `.gitignore`

Scope: the repo's ignore file (45 lines). The data block now covers `src/movies.csv`,
`src/movies.csv*.tmp`, `src/.backups/` and `/data/`, each with a "why" comment. It isn't in the
§6 tracker. Re-checked 2026-12-12 with `git check-ignore`.

---

## P1 — worth doing next (lost tooling, data and secret safety)

### P1.2 The user's data is guarded by one exact filename — ◐ partly done
*◐ Done: `/data/` and `src/.backups/` are ignored.* Left: `src/movies.csv.bak`,
`src/movies (1).csv`, an Excel `src/movies.xlsx` and Excel's `src/~$movies.csv` lock file are all
committable (verified with `git check-ignore`). Fix: ignore `src/*.csv`, `src/*.xlsx` and
`src/~$*`. The template lives in `public/`, so nothing legitimate is lost.

### P1.3 `.env` variants are committable
`.gitignore:32-36` lists exact names, so `.env.bak` (verified), `.env.old`, `.env.prod` and
`.env copy` are not ignored. Fix: `.env*` plus `!.env.example`.

### P1.4 Add the missing `.gitattributes` (sibling file, root cause of a recurring workaround)
There's no `.gitattributes` and `core.autocrlf=true`, so line endings depend on each machine, and
CI runs on both Linux and Windows. The code works around this: server fixtures are built in code
"because autocrlf would rewrite them", and `FIXTURES.basic` strips `\r\n`
(`server/__tests__/helpers.ts:1-3`, `:29`).
- Add `* text=auto eol=lf`, plus `*.csv text eol=lf` (or `-text` to keep bytes exact).
- Mark `*.png` as `binary`.
- Run `git add --renormalize .` once.

The files are LF in the index today, so the renormalize should be a near no-op.

---

## P3 — nice to have

### P3.1 Dead `.vscode` lines
`.gitignore:23-24` (`.vscode/*` + `!.vscode/extensions.json`) is dead: no `.vscode/` exists.
Drop both lines.

Open: `.gitattributes` with `*.csv eol=lf` or `-text` (P1.4)?

*Removed 2026-12-12 (done, moot or not worth it for a one-user local app): P2.1, P2.2, P2.3, P2.4 done (both are tracked), P2.5, P3.2, P3.3, P3.4 — see git history.* *Triaged again 2026-12-12: P1.1 removed (one user on one machine; `openspec update` regenerates `.claude/commands` and `skills`, and un-ignoring them would commit generated files). P1.2, P1.3, P1.4 and P3.1 are one small edit plus a renormalize.*

---

# IDEAS — `README.md`

Scope: the user-facing front door (564 lines). It isn't in the §6 tracker. Re-checked 2026-12-12
against the working copy. Fixed since the first pass:
- the badges;
- the `.env.example` section;
- Contributing, which now points at `npm run verify` (`:551`);
- the API table, which lists all 10 routes (`:460-469`).

---

## P1 — worth doing next (it states wrong things today)

### P1.1 Stale facts — ◐ partly done
*◐ Done: the badges, the `.env.example` line and the API table.* Still wrong:

| Where | README says | Reality |
|---|---|---|
| `:262` | React talks only to `/api/movies`, `/api/movies/:id`, `/api/health` | also DELETE, restore, refresh, bulk-delete, `/api/catalogue/file`, `/api/tmdb/*` |
| `:484` | formula prefixes `=`, `+`, `-`, `@` | also tab and CR (`src/utils/csvEscape.ts:6`) |
| `:136-140` | "expected columns": 17 core columns | add "plus optional columns from `Keywords/Tags` on, 30 in all" (`:178/:193` already cover them) |
| `:497` | "Movies and Stats are `React.lazy` routes" | `retryableLazy()` (chunk-load recovery) |
| `:498` | landing JS "about 333 kB" | about 316 kB (CLAUDE.md, features.txt:131) |
| Project Structure tree | lists files one by one | 53 tracked source files are missing (all Charts/*, StatsTabs/*, `App.tsx`, `PageTitle`, `ErrorBoundary`, `useLatest`, `retryableLazy`, `devRunner`, …) |

Fix the five lines in one docs pass. Trim the tree to directories plus a few key files rather than
listing every file, since the full listing is the part that rots fastest.

### P1.2 A docs-drift test
A `tests/unit/readme.test.ts` that checks only cheap, mechanical facts:
- every `` `npm run X` `` in the README exists in `package.json` scripts;
- the badge versions match the major versions in `package.json`;
- the "Requires Node.js X" line matches `engines.node` (now `>=24.20.0`);
- every env var in the docs is read through `process.env` in `server/**` and is listed in
  `.env.example`, and the reverse (`.env.example` P1.3: `API_RATE_LIMIT` is the live gap).

`allowScripts.test.ts` is the precedent for a guard over a non-code file. Leave the tree and the
test counts out (P1.1 trims the tree, P1.3 drops the counts).

### P1.3 Stop hand-writing test counts
The counts sit in README `:11, :110, :287, :289, :296, :386, :444, :452`, in CLAUDE.md `:8` and
in features.txt `:118/:121/:122`. Every release edits all of them; the current uncommitted diff is
exactly that. Fix: say them once (README Highlights) and write "the e2e suite" / "the server
tests" everywhere else.

*Removed 2026-12-12 (done, moot or not worth it for a one-user local app): P1.4, P1.5 done (`npm run verify`), P2.1, P2.2, P2.3, P2.4, P2.5 (no open changes to link; at most trim the 3-item Roadmap at `:537-543`), P2.6 moot, P3.1, P3.2, P3.3, P3.4, P3.5, open questions — see git history.*

---

# IDEAS — `features.txt`

Scope: the plain-text feature list (135 lines). 36 lines are over 400 characters; the longest is
1,044 (line 73). Only the README links it. Every release still pays a 4-place docs tax:
- README Features;
- features.txt;
- CLAUDE.md;
- CHANGELOG.

The copies disagree (landing JS: README 333 kB, features.txt 316 kB). Re-checked 2026-12-12.

---

## P2 — valuable

### P2.4 A "Not supported / known limits" section — ◐ partly done
*◐ Undo exists now, and a tab-return re-check exists (features.txt:46).* Left: put a short
"Known limits" section in the **README** (not here):
- no field editing (only add, refresh from TMDB and delete);
- single user, no auth; LAN mode (`dev:lan`) for trusted networks only;
- the whole CSV is held in memory;
- TMDB is the only import source;
- other tabs see changes only on a refresh, or when you return to the tab more than a minute
  later.

---

## P3 — nice to have

### P3.4 Retire it (recommended)
The README's Features section covers the user view, and CLAUDE.md the engineering one. The file
has no reader of its own (this was P1.2, "decide what the file is for"), and it costs a manual
edit every release. Steps:
1. Move the few unique items into the README:
   - the engineering guarantees at `:84`, `:95`, `:103`;
   - the features missing from both (formerly P1.1): the TopBar "Download CSV template" button
     (`TopBar.tsx:90-92`), the refresh spinner (`TopBar.tsx:47`), the 404 page (`App.tsx:43-50`),
     and DD-MM-YYYY dates on the Dashboard and in TopNExplorer too.
2. Delete the file.
3. Remove the README link and the CHANGELOG / release-routine mentions.

*Removed 2026-12-12 (done, moot or not worth it for a one-user local app): P1.1 and P1.2 (folded into P3.4), P1.3 (merged into README P1.3), P1.4 and P2.3 (moot once retired), P2.1, P2.2, P3.1 (merged into Batch D), P3.2, P3.3, open questions — see git history.*

---

# IDEAS — `openspec/specs/*`

Scope: 15 capabilities (about 237 requirements, about 618 scenarios), plus `openspec/config.yaml`.
There are no open changes. Since the first pass, the Movies core, the Stats page, the theme and the
Top Rated rule are all specced (`movie-browsing`, `analytics-drilldown`, `catalogue-recovery`,
`catalogue-maintenance`, `movie-import-search`). `check:spec-tests` ties every scenario to a test
or to `openspec/untested-scenarios.txt`. Re-checked 2026-12-12.

---

## P1 — worth doing next

### P1.4 Fill in `openspec/config.yaml`
`context:` and `rules:` are still the commented template, so `/opsx:propose` gets no project
context from the CLI. Add:
- `context:` a short stack + domain summary: the catalogue is the user's only copy, British
  spelling, local-first, no `@media`.
- `rules.specs:`
  - every new scenario gets a `// spec:` tag (or an `untested-scenarios.txt` line, `check:spec-tests`);
  - requirement text ≤ 500 characters;
  - spell it "catalogue";
  - describe behaviour, not file names.
- `rules.tasks:` the task list ends with tagging scenarios and adding the §6 rows for new files
  (the archive convention), and archiving appends the change's CHANGELOG line (title, 1–3 bullets
  from "What Changes", any BREAKING note) under `[Unreleased]` (was CHANGELOG P2.2).

---

## P2 — valuable

### P2.4 Rewrite two Purposes as product statements
- `movie-browsing/spec.md:5` still says "how user state on the Movies page is kept…", though the
  spec now covers search, filters, sort, views, the drawer, export, add and delete. Rewrite it as
  "what a user can do on the Movies page".
- `server-resilience/spec.md:5` is two unrelated things (credentials out of logs, the process
  staying up). Say both plainly, or split the sentence.

It's a two-line edit.

*Removed 2026-12-12 (done, moot or not worth it for a one-user local app): P1.1 done (Movies core, Stats page, theme and Top Rated are specced), P1.3 moot, P2.1 (merged into Batch L, `check:spec-tests`), P2.2, P2.3, P2.5, P3.1, P3.2, P3.3, P3.4, open questions — see git history.* *Triaged again 2026-12-12: P1.2 removed (a cosmetic rename touching ~130 lines plus the ratchet list, for no behaviour or reader gain).*

---

# IDEAS — `CLAUDE.md`

Scope: the agent guide, loaded into *every* Claude Code session: 103 lines, **~150 KB (~37k
tokens)**, 38 lines over 1,000 characters. It isn't in §6. Re-checked against the file 2026-12-12.
Each bullet mixes three kinds of text: the **rule** the agent needs, a **why** (one line is enough)
and **history** (B-IDs, dates, before/after numbers) that belongs in CHANGELOG / BUG_BACKLOG.

### P1.1 Facts that are wrong today — ◐ partly done
*◐ (2026-12-12): the backlog range, IDEAS.md and the `List.Item` sentence are fixed. Two rows left.*
| Where | CLAUDE.md says | Reality |
|---|---|---|
| Other repo files | lists `LICENSE`, `docs/…`, `BUG_BACKLOG.md`, `IDEAS.md`, `openspec/` | no `CHANGELOG.md` or `features.txt` (0 mentions), though every release updates both |
| Architecture, server bullet (`:61`) | "`server/server.ts` — Express API (`/api/health`, `/api/movies`, …)" and "Below, `server/server.ts` refers to the server as a whole" | routes live in `server/routes/catalogue.ts` / `server/routes/tmdb.ts`, wiring in `server/app.ts`. An agent grepping `server.ts` for routes finds none. Name the real files. |

### P1.2 Split it so sessions load only what they need
Do this **after P1.4**, then re-measure. Claude Code loads `CLAUDE.md` files in subdirectories when
it works on files there:
| File | Gets |
|---|---|
| `CLAUDE.md` (root, target ≤ ~150 short lines) | stack, commands, hard rules (P1.3), a map of where the rest lives |
| `server/CLAUDE.md` | op queue, reload-if-changed, hardening, TMDB client, production serving, CSP |
| `src/CLAUDE.md` | contexts, chunking, antd 6 notes, a11y conventions, the theme pre-paint rule |
| `src/components/Charts/CLAUDE.md` | `useLatest`, click handlers, registered controllers, palette rules |
| `tests/CLAUDE.md` | the e2e guard, helpers list, lint bans, no `waitForTimeout`, the Windows port routine |
A server-only task then doesn't pay for chart, antd and e2e notes. At ~37k tokens per session this
is the biggest cost and quality lever: less noise, so the rules that matter get followed.

### P1.3 A "hard rules" block at the top
The rules that protect user data or security are spread across multi-thousand-character bullets.
Put them first, one line each, with the reason after a dash:
- Never write the catalogue file outside the server's queue — it's the user's only copy.
- e2e must mock every write (`tests/helpers.ts` guard); with `E2E_CSV` the served copy holds real data.
- Don't widen `HOST` / CORS defaults — the API has no auth.
- Never log raw axios errors (the key is in them) — use `describeError()`.
- New chart types/plugins are registered in `main.tsx`.
- After editing `server/catalogueStore.ts` or `server/__tests__/helpers.ts`: `grep -n uFEFF` (BOM escape gotcha).
Everything else is reference and can move to the subdirectory files (P1.2).

### P1.4 Move history out, keep one line of "why" — top priority
Much of the text is past tense: "Landing JS was about 517 kB … now about 316", B-ID lists, "archived
2026-11-21", the full list of `fix-*-review` changes and every batch's archive dates in the openspec
bullet. An agent doesn't need history to follow a rule, and the numbers go stale.
- Keep: the rule plus a one-line reason.
- Move: B-IDs, dates, before/after numbers → `CHANGELOG.md` / `BUG_BACKLOG.md`.
- In the same pass, turn the longest bullets into short paragraphs under headings (was P2.4).
Estimate: 30–40 % shorter with no lost guidance; do it before P1.2.

### P2.3 Procedures as project skills
Two multi-step routines are written as prose today:
- the release routine (CHANGELOG + README + version bump; smaller once features.txt P3.4 and README P1.3 land);
- regenerating `docs/screenshots/` (the script itself is screenshots P1.3).
Each becomes a `.claude/skills/<name>/SKILL.md` that loads on demand; CLAUDE.md keeps one line per skill.

*Removed 2026-12-12 (done, moot or not worth it for a one-user local app): P2.1 (merged into README P1.2), P2.4 (folded into P1.4), P2.5, P3.1, P3.2, P3.3, P3.4 — see git history.* *Triaged again 2026-12-12: P2.2 removed (ESLint's `no-irregular-whitespace` already fails a literal U+FEFF, and the e2e write guard plus P1.3's hard-rules line cover the catalogue file). P1.3 goes in the same pass as P1.4.*

---

# IDEAS — `public/favicon.svg`

Scope: the 156-byte SVG icon, the only icon `index.html` links. Re-checked 2026-12-12.

*Removed 2026-12-12 (done, moot or not worth it for a one-user local app): P1.1, P2.1, P2.2, P3.1, P3.2, P3.3 — see git history.* *Triaged again 2026-12-12: P1.2 removed (a phone browser-bar tint for a desktop-first local app, at the cost of one more keep-in-sync colour copy). Nothing open in this section.*

---

# IDEAS — Catalogue safety net and maintenance (shipped 0.13.0)

Scope: behaviour of the shipped Undo trash, backups and bulk operations (`server/routes/catalogue.ts`,
`server/catalogueStore.ts`, `server/routes/tmdb.ts`, `src/pages/Movies.tsx`, `MovieDrawer`). This
section was written 2026-12-04 about 10 then-open changes; six shipped in 0.13.0, four were dropped.
Re-checked against the code 2026-12-12.

### ✅ P2.2 Backups rotate away the state worth keeping
`BACKUPS_KEPT` = 5 (`catalogueStore.ts:97`, pruned at `:418`), one backup per rewrite. Bulk refresh is
sent in chunks of 50 (`Movies.tsx:44`, `REFRESH_MAX` in `routes/tmdb.ts`), so refreshing more than 250
selected rows makes 6+ rewrites and the pre-operation backup is gone; five single deletes do the same.
The bulk-delete Popconfirm promises "The file before the delete is kept in src/.backups/" — true only
per chunk. Fix: pin the first backup of each server start (or of each multi-chunk operation), or keep
5 recent + 1 per day for 7 days. The "newest 5" requirement in `openspec/specs/catalogue-recovery/spec.md`
(`:10`, `:16-18`) changes with it.

Open question: pin per start/operation, or daily? (Pinning the first backup of each multi-chunk operation
matches the Popconfirm's promise most directly.) Refreshing the whole catalogue (~40 chunks) is a plausible
one-user action, so this is the most valuable item in the section.

*Removed 2026-12-12 (done, moot or not worth it for a one-user local app): P1.2, P1.3, P1.4 done (all tracked), P1.5, P2.1 (Batch P review is tracked in BUG_BACKLOG §6), P2.3 done (append is the specified choice, catalogue-recovery spec), P2.4, P2.5, P3.1, P3.2, P3.3, P3.4 — see git history.* *Triaged again 2026-12-12: P1.1 moved to `BUG_BACKLOG.md` as B318 (a confirmed defect).*

---

# IDEAS — `BUG_BACKLOG.md`

Scope: the bug list and review tracker: ~1,060 lines, B1–B319, 7 open after the 2026-12-12 triage
(B262, B304–B306, B308, B318, B319), §6 past 200 rows. Since the first pass it opens with an **Open bugs**
list and keeps §0 under **Reference** at the bottom. Re-checked 2026-12-12.

### P1.2 Stale header and §0
- Line 3 is one multi-thousand-character paragraph beginning "Last full sweep: 2026-10-28 (v0.9.1) …
  Last updated 2026-11-07". The first thing a reader sees is five weeks old.
- §0 is dated 2026-11-23 (unit 56/56, e2e 134/134) and still lists Python unittest and `ruff` rows
  (retired in 0.14.0); today it's 409 unit and 258 server tests.
Replace both with a short status block: open count by severity, last sweep date, and "checks: `npm run
verify` + the test scripts; last full green run: <date / version / commit>". Move the history
paragraph to the CHANGELOG.

*Removed 2026-12-12 (done, moot or not worth it for a one-user local app): P1.4 (its list folded into P1.3), P2.1, P2.2, P2.3, P2.4, P3.1, P3.2, P3.3, P3.4 — see git history.* *Triaged again 2026-12-12: P1.1 removed (B316/B317 now carry their ✅ markers; the §0 rows moved into P1.2; the audit wording is docs P1.2; the CLAUDE.md rows are CLAUDE.md P1.1). P1.3 removed (the Open bugs list at the top already gives readers and agents the open items first; a second file adds a move for little gain).*

---

# IDEAS — `CHANGELOG.md`

Scope: release notes, 1,228 lines, 48 versions (0.1.0 → 0.26.0). Since 0.13.0 nearly every release
has its own "Release x.y.z" commit. Re-checked 2026-12-12.

### P1.1 Tag release commits
There are no git tags (`git tag` → nothing), so "check out 0.20.0" or "what changed since 0.24.0"
can't be answered from git.
- Tag each release commit from now on (`git tag v0.26.0 b8a04c1`, then `git push --tags`).
- Backfill tags only for the 25 commits titled "Release x.y.z"; bundled text-only versions get none.
- Optional, once tags exist: Keep a Changelog compare links at the bottom.

### P1.4 A release check
`package.json` `version` and the top CHANGELOG entry aren't checked against each other. A unit test
in the style of `allowScripts.test.ts`:
- the top released version equals `package.json` `version`;
- versions strictly decrease down the file.
It catches an agent bumping one without the other.

*Removed 2026-12-12 (done, moot or not worth it for a one-user local app): P1.2 done ([Unreleased] in use), P1.3, P2.1, P2.3, P2.4, P3.1, P3.2, P3.3 — see git history.* *Triaged again 2026-12-12: P2.2 folded into openspec P1.4 (it is a `config.yaml` rule).*

---

# IDEAS — `package-lock.json`

Scope: the npm lockfile, 402 packages (178 prod, 224 dev). `npm audit`: 0 vulnerabilities
(2026-12-12). Install scripts: esbuild (allowed), fsevents (optional, macOS). Re-checked 2026-12-12.

*Removed 2026-12-12 (done, moot or not worth it for a one-user local app): P1.1 done (audit green), P1.3, P2.1, P2.2, P2.4, P3.1, P3.2, P3.3 — see git history.* *Triaged again 2026-12-12: P1.2 removed (Dependabot already proposes weekly updates; turning on its security alerts is a repo setting, not code); P2.3 removed (fsevents is optional and macOS-only, and npm never runs a script `allowScripts` doesn't list, so there is nothing to decide). Nothing open in this section.*

---

# IDEAS — `docs/audit-findings-2026-10-08.md`, `docs/review-findings-2026-10-15.md`

Scope: two historical reports. The **audit** (v0.8.0, `b5da0d6`) defines 49 findings (S/F/C/T) and a
grouping into 6 changes, all archived; 14 findings were in no group (C4 C7 C8 C11 · F7 F10 F12 F15 F16
F17 F18 · S11 S12 S13). The **review** defines R1–R7 with a status line. Re-checked 2026-12-12. P1.1–P1.3
were one small edit, now merged into P1.2.

### P1.2 Mark both files as historical snapshots
Both read like live documents ("re-check before editing", old `server.ts` line references). One small
edit:
- a banner on each: "Historical snapshot of v0.8.0 (2026-10-08) / of 2026-10-15. Do not use line references.";
- the audit's status line: "Its six groups were archived as OpenSpec changes; the 14 ungrouped findings (C4 C7
  C8 C11 · F7 F10 F12 F15 F16 F17 F18 · S11 S12 S13) were not tracked one by one; spot checks found them fixed
  by later changes." (was P1.1);
- the review's `unify-chart-colors` (diagram line 40) never existed: "shipped in 0.9.1 (`54e8cdf`), no separate
  change" (hash verified 2026-12-12; was P1.3);
- fix CLAUDE.md ("each finding is owned by an OpenSpec change") and README ("tracked as OpenSpec changes") to say
  the same.

*Removed 2026-12-12 (done, moot or not worth it for a one-user local app): P2.1, P2.2, P2.3, P2.4, P3.2 — see git history.* *Triaged again 2026-12-12: P1.1 and P1.3 folded into P1.2 (verifying all 14 old findings one by one isn't worth it: every batch since has had a `/code-review`); P3.1 removed (the §6 per-module reviews already cover every module).*

---

# IDEAS — `docs/screenshots/*.png`

Scope: the 4 README images (`dashboard.png`, `stats-overview.png`, `movie-drawer.png` 1440×900,
`mobile.png` 390×844), 775 KB, last regenerated in 0.12.0 from the 5-row template. They predate the
0.13–0.26 UI (regrouped Stats tabs, Runtime tab, no radar/polar, Total runtime card) and show mid-
animation captures. Re-checked 2026-12-12.

### P1.3 Commit the screenshot script
CLAUDE.md says "regenerate with a throwaway Playwright script … (see git history)". Commit
`scripts/screenshots.ts` (or a Playwright project) so regeneration is one command:
- a 30–40-row **fictional** screenshot fixture across years, languages and genres (separate from the
  template and `mockMovies()`), served through a mocked `/api/movies`;
- fixed viewports and `reducedMotion: 'reduce'` (the app already honours it);
- wait for every `<img>` to be `complete` (or fallen back) and `document.fonts.ready`; check the
  numbers against the Dashboard by eye before committing;
- 4–6 views that show the features: Movies table with filter chips, a Stats tab, a drill-down result,
  Add Movie with results, the Dashboard full height, mobile — each with descriptive alt text in README;
- optional: quantise with `pngquant` when available.
Then update CLAUDE.md's `docs/screenshots/` line and recapture.

*Removed 2026-12-12 (done, moot or not worth it for a one-user local app): P1.1 (folded into P1.3), P2.1 (folded into P1.3), P2.2 (merged earlier), P2.3 (folded into P1.3), P2.4 (folded into P1.3), P3.1, P3.2, P3.3 — see git history.* *Triaged again 2026-12-12: P1.2 moved to `BUG_BACKLOG.md` as B319 (confirmed: no wrapper sets `beginAtZero` or `ticks.precision`).*

---

# IDEAS — `IDEAS.md` (this file)

Scope: this file, ~3,600 lines after the 2026-12-12 triage, tracked in git. The open-ideas index opens it;
lines from "# ✅ Done" on (~55 % of the file) are finished batches. Confirmed defects go to
BUG_BACKLOG as B-IDs, not here. Re-checked 2026-12-12.

### P2.1 Archive the done batches
At ~3,600 lines the file still doesn't fit an agent's context alongside code, so "check IDEAS first" means
grepping blindly. Move the ✅ Done batches to `docs/ideas-done.md` (unchanged, so "Batch A P2.3"
references still resolve there) and keep `IDEAS.md` to the index, the open sections and the coverage
tables.

*Removed 2026-12-12 (done, moot or not worth it for a one-user local app): P1.1 done (the index), P1.2 done (heading markers), P1.3 done (tracked), P1.4 done (index first), P2.2, P2.3, P2.4, P2.5, P3.1, P3.2, P3.3, P3.4 — see git history.*

---

# Modules outside §6 (checked 2026-12-04, status updated 2026-12-04)

All 101 §6 modules (Batches A–O) have an IDEAS section (finished ones under ✅ Done below), so every code module is covered.
`git ls-files` shows these tracked files that no batch owns. None is in the §6 tracker, so none
has had a `/code-review` or `/security-review` pass. They are mostly data and docs, but a few feed
the app, CI or new users directly.

**Status:** ☑ explored (it has its own IDEAS section above) · ☐ not explored yet · — nothing to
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
| Dependabot / SHA-pinned actions | Batch O P1.3 ✅ 0.26.0 | `requirements` P2.1 |
| One local "do what CI does" command (`verify`; `py:*` moot) | Batch O P2.4 *(narrowed 2026-12-11 to the static checks)* ✅ 0.26.0 | README P1.5, `requirements` P2.2 |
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

---

# ✅ Done

Finished batches (A–O) are in [`docs/ideas-done.md`](docs/ideas-done.md), unchanged.
