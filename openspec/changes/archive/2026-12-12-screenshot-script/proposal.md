## Why

The four README screenshots were last made in 0.12.0 from the 5-row template with a throwaway script ("see git history"), so they predate the 0.13–0.26 UI (regrouped Stats tabs, Runtime tab, no radar/polar, Total runtime card) and show mid-animation frames. Regenerating them means rebuilding that script each time (IDEAS `docs/screenshots/*.png` P1.3; the procedure half of CLAUDE.md P2.3).

## What Changes

- A committed, one-command screenshot run: `npm run screenshots` — a Playwright config of its own (not part of `test:e2e`) that reuses the hermetic e2e servers (ports 3100/5100) and captures into `docs/screenshots/`.
- A 30–40-row **fictional** screenshot catalogue across years, languages and genres (separate from the template and `mockMovies()`), served through a mocked `GET /api/movies`; posters come from the local stub, so no network.
- Deterministic captures: fixed viewports (1440×900 desktop, 390×844 mobile), `reducedMotion: 'reduce'`, dark theme pinned, waits for `document.fonts.ready` and every `<img>` complete (or fallen back).
- 5–6 views: Dashboard (full height), Movies table with filter chips, a Stats tab, the movie drawer, Add Movie with (mocked) results, mobile; README embeds them with descriptive alt text.
- A project skill `.claude/skills/movie-dash-screenshots/SKILL.md` (run, check the numbers by eye, optional `pngquant`, commit); CLAUDE.md's `docs/screenshots/` line points at the command.
- Recapture the images.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none: developer tooling and documentation images (`skip_specs: true`) -->

## Impact

- New `playwright.screenshots.config.ts`, `scripts/screenshots/screenshots.shots.ts` and `scripts/screenshots/fixture.ts`; `package.json` script; `docs/screenshots/*.png` (replaced, maybe one or two added); README image table; CLAUDE.md; new skill file.
- `tsconfig.node.json` includes the new files (type-checked); `BUG_BACKLOG.md` §6 rows for the new source files (`check:review-tracker`).
- The skill directory relies on the `.gitignore` re-include for `.claude/skills/movie-dash-*/` added by `release-routine-checks`; if this lands first, it adds that re-include itself.
