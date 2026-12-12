---
name: movie-dash-screenshots
description: Regenerate the README screenshots in docs/screenshots/ with `npm run screenshots` (fictional catalogue, deterministic captures), check them and commit. Use when the user asks to update, retake or regenerate the screenshots, or after a visible UI change they want shown in the README.
---

# Regenerating the README screenshots

`npm run screenshots` runs `scripts/screenshots/screenshots.shots.ts` under
`playwright.screenshots.config.ts`: the same hermetic servers as the e2e run (Vite on 3100, the API on
5100 with a temp template copy), with `GET /api/movies` mocked to the fictional, seeded catalogue in
`scripts/screenshots/fixture.ts` and every TMDB image answered with a coloured SVG. Dark theme,
reduced motion, 1440×900 (phone 390×844 at 2x). It never reads the user's catalogue.

## Steps

1. **Ask first.** It starts browsers and servers like an e2e run; run it only when the user says so.
   Ports 3100/5100 must be free (a busy port fails at once; don't kill another project's server).
2. **Run** `npm run screenshots`. It overwrites `docs/screenshots/*.png`:
   `dashboard`, `movies-filters`, `stats-overview`, `stats-box-office`, `movie-drawer`, `add-movie`, `mobile`.
3. **Look at every image** (Read each PNG): no skeletons or half-drawn charts, posters loaded, the
   Dashboard numbers plausible for the fixture (36 films, ~1994–2025), no error banners.
4. **Optional:** if `pngquant` is installed, `pngquant --skip-if-larger --ext .png --force docs/screenshots/*.png`.
5. **README**: the image table under "Screenshots" lists each file with descriptive alt text; add or
   drop rows when the set of views changes.
6. **Commit** the images with the change that made them worth retaking.

## Changing the views

- A new view is a new `test(...)` in `screenshots.shots.ts` ending in `shoot(page, '<name>.png')`.
- Better-looking data goes in `fixture.ts` (fictional names only, ids from the 9000000 range).
