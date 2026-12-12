## 1. Runner

- [x] 1.1 Add `playwright.screenshots.config.ts` (base `webServer`, `testDir: scripts/screenshots`, `testMatch: '*.shots.ts'`, one worker, dark, reduced motion) and `npm run screenshots`; include it in `tsconfig.node.json`
- [x] 1.2 Confirm `npx playwright test --list` (main config) doesn't list the screenshot file

## 2. Fixture

- [x] 2.1 Write `scripts/screenshots/fixture.ts`: 30–40 fictional rows over ~30 years, 6+ languages, 10+ genres, reserved ids, seeded
- [x] 2.2 Add a few small stub poster images and route `image.tmdb.org` to them

## 3. Captures

- [x] 3.1 Write `scripts/screenshots/screenshots.shots.ts`: settle helper (fonts, images, charts) and shots for Dashboard, Movies with chips, a Stats tab, the drawer, Add Movie with mocked results, mobile
- [x] 3.2 Run it, check the images and Dashboard numbers by eye, optionally `pngquant`, replace `docs/screenshots/*.png`

## 4. Docs and tracking

- [x] 4.1 Update the README image table with alt text; CLAUDE.md's `docs/screenshots/` line names the command
- [x] 4.2 Write `.claude/skills/movie-dash-screenshots/SKILL.md` (and the `.gitignore` re-include if `release-routine-checks` hasn't landed)
- [x] 4.3 Add §6 rows for the new source files in `BUG_BACKLOG.md`; CHANGELOG `[Unreleased]` line
- [x] 4.4 List narrowed checks (`npx eslint` on the new files, `npm run type-check`) and wait for the go-ahead
