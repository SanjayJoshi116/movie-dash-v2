## 1. Revenue on an order-of-magnitude track (after `movies-filter-facets`)

- [x] 1.1 `src/utils/filterSpans.ts`: `LOG_FLOOR`, `logScale(min, max)` (null when under one decade above the floor; exact ends; two-significant-figure rounding; clamping)
- [x] 1.2 `tests/unit/filterSpans.test.ts`: null below a decade; `fromSlider(0/100)` exact; round trip within rounding; values ≤ floor at 0; on $10–$2.9B the $10M–$100M band spans ~29 positions; one step from $1M (span $1M–$2.8B) gives $1.1M and from $2.8B down gives $2.6B
- [x] 1.3 `src/components/RangeSlider.tsx`: optional `scale` (positions for `Slider`, `keepUntouched` in positions, dollars out); `ariaValueTextFormatterForHandle` from the tooltip formatter
- [x] 1.4 `src/components/FiltersDrawer.tsx`: revenue slider uses `logScale(revenueMin, revenueMax)` when not null, else today's linear `niceStep`

## 2. Remember view and page size

- [x] 2.1 `src/utils/preferences.ts`: `readPref`/`writePref` (try/catch, validated against allowed values)
- [x] 2.2 `Movies.tsx` (view: saved value first, phone default only when none, save on toggle), `MovieTable.tsx` and `MovieCardGrid.tsx` (page size read on mount, saved on change)

## 3. Riders

- [x] 3.1 `src/pages/Dashboard.tsx`: CTA text "Search and filter every movie"
- [x] 3.2 `Movies.tsx`: Filters badge dot colour from `THEME[…].accentText`; `tests/unit/themeTokens.test.ts` checks it at 3:1 against both gradient stops of each theme's `--filters-bg`

## 4. Tests and docs

- [x] 4.1 `tests/app.spec.ts`: update "revenue slider steps by a readable amount from the keyboard" ($1M → $1.1M) and check "revenue range slider narrows…" still passes; Grid chosen survives a reload; table page size 50 survives a reload; mobile default still Grid with nothing saved
- [x] 4.2 CLAUDE.md (range sliders paragraph: `scale`/log revenue; view/page-size keys; Filters dot), `IDEAS.md` Batch G P1.4/P2.7/P2.8/P3.7 marked done, `BUG_BACKLOG.md` §6 notes, CHANGELOG entry
- [x] 4.3 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/filterSpans.test.ts tests/unit/themeTokens.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npx playwright test --grep "Movies Advanced Filters|Movies Grid View|Mobile|Dashboard"`, `npx playwright test tests/a11y.spec.ts --grep "filters-drawer|dashboard"`
