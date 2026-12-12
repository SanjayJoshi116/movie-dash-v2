## Context

See proposal.md for the measurements. Today:

```
chartTheme.ts  CHART_PALETTE (8 muted, theme-independent) ── CHART_PRIMARY = [0]
               CHART_POSITIVE = [7] sage · CHART_NEGATIVE = [2] terracotta
               SEQUENTIAL_RAMP (indigo, per theme)  ← heatmap; unaffected
statsHelpers   makeDoughnut(data, label) → backgroundColor: CHART_PALETTE   (Other = next slot)
OverviewTab    language / country bars → backgroundColor: CHART_PALETTE      (one series, 8 colours)
callers        ~18 CHART_PALETTE[i] single-series picks, withAlpha(CHART_PALETTE[5], 0.55) scatter
```

Chart canvases are transparent over `--export-bg` (`#0d0d1a` / `#f5f7ff`), so those are the
surfaces to measure against. Every chart now has a data table (Stats `ChartBlock`, Dashboard
`MiniChartCard`), which is the dataviz method's "relief" for a colour under 3:1.

## Goals / Non-Goals

**Goals:** a palette that measurably passes in both themes; the check as a unit test; "Other"
neutral; the two Overview bars single-coloured.

**Non-Goals:** per-theme palette steps (not needed: one set passes both surfaces, so callers keep
`CHART_PALETTE[i]` without `isDark`); colour-by-entity across scopes (dropped in the 2026-12-11
review: the only scoped categorical chart is the legend-labelled company doughnut); changing the
sequential ramp, stat accents or shell tokens; textures/patterns.

## Decisions

1. **Adopt the dataviz reference palette's dark-surface steps, rotated to start at violet.**
   Validated 2026-12-11 against both app surfaces: lightness band, chroma ≥ 0.1, adjacent CVD
   ΔE ≥ 10.1, normal ΔE ≥ 21.1, dark contrast ≥ 3:1, and the cyclic pair (green → violet) passes
   too, which matters for doughnuts. Rotation keeps the cyclic neighbour set identical, so it can't
   lose a pass; violet first makes `CHART_PRIMARY` (`#9887ef`) sit next to the app's indigo accent
   instead of a foreign blue. *Alternatives:* re-tuning the muted set (every muted candidate fails
   the chroma floor by definition — "muted" is what reads as grey); per-theme light/dark steps
   (passes with more margin on light, but every `CHART_PALETTE[i]` caller would need `isDark` —
   ~18 sites — for a gain the data tables already cover).
2. **Signed pair aqua `#00a888` (positive) / orange `#e76624` (negative).** CVD ΔE 12.8, normal
   27.4. Red/green is the conventional pair but measures ΔE 4.7 for deuteranopes. Both are palette
   members (slots 5 and 4), as the spec requires.
3. **Neutral "Other" per theme: light `#b8bcc8`, dark `#4b4f5c`.** A mid grey (`#878c99`) failed
   against aqua and magenta under CVD (ΔE 3.0/3.4) because it shares their lightness; a light grey
   on the light theme and a dark grey on the dark theme are recessive (1.77:1 / 2.36:1 against the
   background) and differ from every slot by ≥ 8 CVD / ≥ 15 normal. Exported as
   `OTHER_COLOR: Record<'dark' | 'light', string>`; `makeDoughnut(data, label, isDark)` maps the
   labels `Other`/`Unknown` to it (the same strings `isDrillableLabel` excludes) and the rest to
   slots in order. The two callers already have `isDark`. Final hexes may move a step during apply
   if the ported checks disagree with the skill's script; the test, not the hex, is the contract.
4. **Port the checks, don't depend on the skill.** `tests/unit/palette.ts` (beside `contrast.ts`,
   not a test file itself): sRGB → OKLab, ΔE ×100, chroma, Machado–Oliveira–Fernandes 2009 CVD
   matrices at severity 1.0 for protan/deutan/tritan (linear RGB), reusing `contrast.ts` for WCAG
   contrast. ~60 lines of published formulas, no package. `chartTheme.test.ts` then asserts:
   cyclic neighbours (normal ≥ 15, each CVD ≥ 8), chroma ≥ 0.1, contrast ≥ 3:1 on dark and ≥ 2.5:1
   on light (the measured floor, so a fainter edit still fails), signed pair CVD ≥ 8, `OTHER_COLOR`
   vs every slot (normal ≥ 15, CVD ≥ 8) and ≥ 1.5:1 on its own surface. Before relying on the port,
   one test pins it to the skill's numbers for the old palette's worst pair (plum ↔ sky, deutan
   ≈ 1.1), so a wrong matrix can't make everything pass.
5. **Overview bars → `CHART_PRIMARY`.** Both are one series of counts with axis labels naming each
   bar; one colour is what the existing single-series scenario already asks.

## Risks / Trade-offs

- [The new look is brighter than the "muted" style the 0.9 refresh chose] → measured necessity, and
  the rotation keeps violet/indigo leading; the user reviews the proposal before apply.
- [Four slots under 3:1 on the light background] → allowed by the spec only because every chart has
  a data table; the test pins the 2.5:1 floor.
- [Ported maths could be wrong and pass everything] → decision 4's calibration test against a known
  failing pair.
- [Charts drawn before a theme switch keep the old "Other" grey until their data memo recomputes] →
  `makeDoughnut` is called in `useMemo` with `isDark` in the deps at both call sites.
