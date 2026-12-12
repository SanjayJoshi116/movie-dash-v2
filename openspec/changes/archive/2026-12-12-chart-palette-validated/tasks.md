## 1. Measurement

- [x] 1.1 `tests/unit/palette.ts`: hex → linear RGB → OKLab, `deltaE` (×100), `chroma`, `simulateCvd(hex, 'protan' | 'deutan' | 'tritan')` (Machado 2009, severity 1.0); WCAG contrast from `contrast.ts`
- [x] 1.2 Calibration test in `tests/unit/chartTheme.test.ts`: the old pair `#B08BC4`/`#6FA8C9` measures deutan ΔE ≈ 1.1 and `#C9A15C`/`#D98E73` normal ΔE ≈ 6.8 (±0.3), matching the dataviz validator

## 2. Palette

- [x] 2.1 `src/utils/chartTheme.ts`: new `CHART_PALETTE` (violet, red, blue, orange, aqua, yellow, magenta, green; values in design.md), `CHART_POSITIVE` aqua, `CHART_NEGATIVE` orange, `OTHER_COLOR` per theme; comments say why (validated, not muted)
- [x] 2.2 `tests/unit/chartTheme.test.ts`: cyclic neighbours normal ≥ 15 and CVD ≥ 8 (all three), chroma ≥ 0.1, contrast ≥ 3:1 on `#0d0d1a` and ≥ 2.5:1 on `#f5f7ff`, signed pair CVD ≥ 8, `OTHER_COLOR` vs every slot and ≥ 1.5:1 on its surface; failure messages name both colours and the value (read the surfaces from `THEME`/`index.css` the way `themeTokens.test.ts` does, not new literals)

## 3. Use it

- [x] 3.1 `src/utils/statsHelpers.ts`: `makeDoughnut(data, label, isDark)` — `Other`/`Unknown` → `OTHER_COLOR`, the rest slots in order; unit test in `statsHelpers.test.ts` (7 names + Other, both themes)
- [x] 3.2 `src/pages/Dashboard.tsx` and `src/components/StatsTabs/PeopleTab.tsx`: pass `isDark` (in the memo deps)
- [x] 3.3 `src/components/StatsTabs/OverviewTab.tsx`: "Movies by Language" and "Movies by Country" bars use `CHART_PRIMARY`
- [x] 3.4 Look at both themes in the running app (Dashboard, every Stats tab) for slices/bars that blend into the background or each other; adjust only through the tests — done 2026-12-12 (real catalogue, 1440 px, both themes): no slice or bar blends into the background or a neighbour; "Other" reads as neutral

## 4. Records

- [x] 4.1 CLAUDE.md: the palette line ("8-color muted set" → validated set + `OTHER_COLOR`, the unit check), the signed pair; `IDEAS.md` Batch K P1.1/P1.2 ✅ Done (`chart-palette-validated`); CHANGELOG

## 5. Verify

- [x] 5.1 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/chartTheme.test.ts tests/unit/statsHelpers.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npx playwright test --grep "Dashboard|Stats Overview|Chart readability"` (recoloured charts still click/drill down), `npx playwright test tests/a11y.spec.ts` — done 2026-12-12: unit, eslint, type-check, all of app.spec.ts (Chromium; 3 timeouts under load passed when re-run alone), a11y 32/32
