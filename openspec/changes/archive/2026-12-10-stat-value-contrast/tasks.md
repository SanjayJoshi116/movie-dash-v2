## 1. Accent table

- [x] 1.1 `src/utils/chartTheme.ts`: add `STAT_ACCENTS` (bright accent → light-theme shade, the eleven pairs in design.md), `type StatAccent` and `statValueColor(accent, isDark)`
- [x] 1.2 Move the WCAG helpers (`parseColour`, `composite`, `luminance`, `contrast`) from `tests/unit/themeTokens.test.ts` into `tests/unit/contrast.ts` and import them back; the existing test's results don't change
- [x] 1.3 `tests/unit/statAccents.test.ts`: every accent on the dark card surface and every shade on the light card surface (plain and with the hero tint) is at least 4.5:1, failure names the accent and ratio; check once that a too-light shade fails it, then revert

## 2. Cards

- [x] 2.1 `src/components/StatCard.tsx`: `color` typed `StatAccent` (default `'#818cf8'`), value text from `statValueColor(color, isDark)` via `useTheme()`; border, icon and hero tint keep the bright accent
- [x] 2.2 `src/pages/Dashboard.tsx`: the four stat cards pass their accents unchanged (now type-checked)
- [x] 2.3 `src/components/StatsTabs/OverviewTab.tsx`: `GroupMetric.color` and `accentColor` typed `StatAccent`; value text from `statValueColor(color, isDark)`

## 3. Docs and checks

- [x] 3.1 CLAUDE.md: stat/metric value colours come from `STAT_ACCENTS` (`statValueColor`), never a raw hex; mention the new unit test in the Testing line
- [x] 3.2 `IDEAS.md` Batch F P1.1 and `BUG_BACKLOG.md`: note the change; CHANGELOG entry
- [x] 3.3 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/statAccents.test.ts tests/unit/themeTokens.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npx playwright test --grep "Dashboard|Overview tab|Accessibility"`
