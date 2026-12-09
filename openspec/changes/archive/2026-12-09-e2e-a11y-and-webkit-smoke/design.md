## Context

- The suite gets `test`/`expect` from `tests/helpers.ts`, whose context-level guard blocks unmocked writes and `/api/tmdb/*`. New specs must use it too; the Add Movie dialog's search stays unmocked and unused, so no TMDB call happens.
- `playwright.config.ts` pins `colorScheme: 'dark'`. The light theme is reached via the toggle (`button[title*="light mode"]`) or by seeding `movieDash_theme` in `localStorage` before load.
- antd keeps inactive Tab panes mounted with `aria-hidden`; axe ignores hidden content, and each Stats tab is scanned after it is shown.
- Chart canvases are opaque to axe. Their text is already asserted via `fillText`.
- After `hermetic-e2e-runs`, e2e serves a template copy on its own ports. The scans use `mockMovies()` rows anyway, for stable content.

## Goals / Non-Goals

**Goals:**
- Hard-fail axe on serious/critical issues from the start, with a small reviewed allowlist.
- One WebKit mobile smoke flow.

**Non-Goals:**
- Moderate/minor axe findings. They are printed, not enforced.
- Firefox.
- Running the full suite on WebKit.
- Static JSX a11y lint.

## Decisions

1. **Hard-fail from day one**, which settles the Batch C open question. The first task runs the scans report-only to see the baseline. Small, local fixes (a missing label, a contrast token) land in this change. Anything structural (e.g. inside an antd internal) goes into `BUG_BACKLOG.md` as a new B-ID plus an allowlist entry. Then the threshold switches on. *Alternative:* report-only for a while. Rejected: unenforced reports drift, and the contrast bugs show the cost.
2. **Helper `expectNoA11yViolations(page, { include?, label })`** in `tests/helpers.ts`:
   - runs `new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa'])`;
   - drops allowlisted matches (`{ rule, selector: RegExp, views, reason, ref }`, `views` = the scan labels the entry applies to);
   - fails with a compact list of `impact rule target` for serious/critical findings, and attaches the full JSON to the test (`testInfo.attach`);
   - fails when an entry naming this scan matched nothing in it (a stale entry).

   *Revised 2026-12-09 (B237):* the first version had a worker-scoped tracker plus an `afterAll` warning about entries that never matched, which forced the spec into one worker and still misfired, since Playwright starts a new worker after a failure. Scoping each entry to its views lets every scan check its own entries, so the spec runs parallel and a stale entry fails the scan it names.
3. **Scans run after animations settle.** The helper waits for the view's web-first readiness (table rows / headings / dialog visible), then for `document.getAnimations()` to have nothing running (`expect.poll`). Otherwise antd's transitions can leave half-faded text, which axe would misjudge on contrast. `reducedMotion: 'reduce'` would not help: neither the app nor antd honours `prefers-reduced-motion`. CSS transitions show up in `getAnimations()`.
4. **Theme loop:** each view test is generated for `['dark','light']`. Light is set by an `addInitScript` writing `movieDash_theme=light` before navigation, the same mechanism the app reads.
5. **WebKit project:** `{ name: 'webkit-mobile', use: devices['iPhone 13'], testMatch: /smoke\.mobile\.spec\.ts/ }`. The Chromium project gets `testIgnore: [... 'unit/**', /smoke\.mobile\.spec\.ts/]`. The smoke spec uses `mockMovies()` with a few `makeMovie` rows, touch-friendly actions (`tap` where `hasTouch`), and the BottomNav (`sm === false` at iPhone width).
6. **CI:** `npx playwright install --with-deps chromium webkit`. On Windows dev boxes, `npx playwright install webkit` once; CLAUDE.md notes it.

## Risks / Trade-offs

- [The first scan finds many antd-internal violations] → each one is allowlisted only with a B-ID; if the list passes ~10 entries, stop and review with the user before enforcing.
- [WebKit on Windows behaves slightly differently from iOS Safari] → accepted. It is a smoke test for engine-level breakage, not device fidelity.
- [Extra CI time (WebKit install, ~1 min, plus scans)] → acceptable; scans are about 20 short tests.
- [Contrast results depend on font rendering] → axe computes contrast from CSS colours, not pixels, so it is stable across OSes.
