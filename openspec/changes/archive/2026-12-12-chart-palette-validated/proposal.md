## Why

The shared chart palette has never been checked, and it fails. Run through the dataviz
validator (OKLab ΔE ×100, Machado 2009 colour-vision simulation) against the app's chart surfaces
(`--export-bg` `#0d0d1a` dark, `#f5f7ff` light) on 2026-12-11, `CHART_PALETTE` fails four of five
gates in both themes: adjacent plum ↔ sky are ΔE 1.1 for deuteranopes (target ≥ 8), adjacent
amber ↔ terracotta ΔE 6.8 even with full colour vision (floor 15), indigo ↔ violet 4.2, and seven
of the eight colours are too grey (chroma < 0.1). In the 8-slice doughnuts (Dashboard genres,
People companies) several slices can't be told apart. The profit/loss pair (sage/terracotta) has
the same problem, and red/green would be worse (ΔE 4.7 deutan). Two smaller colour faults sit
beside it: "Other" takes whichever palette slot it lands on, so it looks like one more category,
and Overview's language and country bars cycle the whole palette across one series, against the
design system's own single-series rule (IDEAS.md Batch K P1.1, P1.2).

## What Changes

- **New `CHART_PALETTE`** (one set for both themes): violet `#9887ef`, red `#eb6263`, blue
  `#338ced`, orange `#e76624`, aqua `#00a888`, yellow `#d28e05`, magenta `#e24d8b`, green
  `#0aac23`. It passes every gate on both surfaces, including the wrap-around pair a doughnut puts
  side by side (worst adjacent CVD ΔE 10.1, normal-vision 21.1, all ≥ 3:1 on dark; on light four
  slots sit at 2.6–2.8:1, which the data table every chart already has covers). Violet first keeps
  `CHART_PRIMARY` close to the app's indigo accent. Every chart's colours change.
- **Signed pair:** `CHART_POSITIVE` aqua, `CHART_NEGATIVE` orange (CVD ΔE 12.8), not red/green.
- **"Other" is neutral:** doughnut slices labelled "Other" (and "Unknown") get a per-theme grey that
  no slot resembles (light `#b8bcc8`, dark `#4b4f5c`), so named categories keep slots in rank order
  and "everything else" never reads as a category.
- **Overview's "Movies by Language" and "Movies by Country"** bars use one colour.
- **A unit test locks the palette:** the colour-difference and contrast checks are ported into
  `tests/unit/` (no dependency) and fail when a later edit makes any adjacent pair (cyclic), the
  signed pair or the neutral too close, too grey, or too faint.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `design-system`: the palette requirement drops "muted" for measured distinguishability (named
  thresholds, both themes, colour-blind simulation, automated check), and a new requirement makes
  "Other"/"Unknown" a neutral colour.

## Impact

- Code: `src/utils/chartTheme.ts` (palette, signed pair, `OTHER_COLOR`), `src/utils/statsHelpers.ts`
  (`makeDoughnut` takes `isDark`), `src/pages/Dashboard.tsx` and
  `src/components/StatsTabs/PeopleTab.tsx` (pass `isDark`), `OverviewTab.tsx` (two bars).
- Tests: new `tests/unit/palette.ts` (OKLab, CVD simulation) + checks in `chartTheme.test.ts`.
- Visual: every chart is recoloured; README screenshots (`docs/screenshots/`) go stale — regenerate
  only if the user asks. No e2e test reads chart colours (pointer/registry based).
- Docs: CLAUDE.md (palette description), `IDEAS.md` Batch K P1.1/P1.2, CHANGELOG.
- Bundle: unchanged within a few bytes. Order: after `stats-aggregation-safe-keys`, before
  `stats-helpers-tidy` (which moves `makeDoughnut` with its new neutral).
