## Context

`StatCard` (Dashboard only) takes a `color` hex and uses it for the top border, the icon and the
`Statistic` value text. `OverviewTab`'s `MetricGroupCard` takes an `accentColor` for the border and
a `color` per metric for the value text (20 px bold). Between them they use eleven bright accents,
all hard-coded where they are used. `src/theme/tokens.ts` holds the *shell* colours and says
page-level accents belong in `src/utils/chartTheme.ts`. `tests/unit/themeTokens.test.ts` already has
a WCAG contrast helper (parse, composite translucent layers over the page base, luminance) used for
the shell text.

Measured against the light glass (`rgba(255,255,255,0.92)` over `#f5f7ff`): the bright accents reach
1.50:1 (`#a3e635`) to 2.96:1 (`#818cf8`). Against the dark glass they reach 5.8:1–11.5:1.

## Goals / Non-Goals

**Goals:**
- One table of value accents with a light-theme text shade each, used by both card types.
- A value colour that can't regress unnoticed: type check for a missing shade, unit test for the ratio.

**Non-Goals:**
- Chart colours (`CHART_PALETTE`) and their contrast: Batch K P1.2.
- TopNExplorer's `RANK_COLORS` (badge fills, not value text), the focus-ring colour (Batch O P1.2).
- Changing which accent each card uses, or the dark theme's look.

## Decisions

**1. A map keyed by the bright accent, in `chartTheme.ts`.**
`STAT_ACCENTS = { '#818cf8': '#4f46e5', '#34d399': '#047857', '#f472b6': '#be185d', '#a78bfa':
'#6d28d9', '#fb923c': '#c2410c', '#38bdf8': '#0369a1', '#fbbf24': '#b45309', '#e879f9': '#a21caf',
'#22d3ee': '#0e7490', '#a3e635': '#4d7c0f', '#f87171': '#b91c1c' } as const`, `type StatAccent =
keyof typeof STAT_ACCENTS`, and `statValueColor(accent, isDark)` → the accent on dark, its shade on
light. Light shades are Tailwind's 600/700 steps of the same hue (4.5:1–7.1:1 on the light glass), so
each card keeps its colour identity. Call sites keep passing the familiar hex, now typed `StatAccent`,
so an unlisted hex is a compile error.
- *Alternative: named accents (`'indigo'`, `'emerald'`).* Clearer names, but every call site and
  test changes for no behaviour gain; the hex key keeps the diff small.
- *Alternative: CSS variables per accent (`--stat-emerald`).* Avoids reading the theme in `StatCard`,
  but adds eleven variable pairs to `index.css` and a CSS ↔ TS copy to keep in sync, the drift the
  tokens test exists to catch.

**2. Only the value text changes.** Border and icon keep the bright accent on both themes (they
are decorative; the icon is `aria-hidden`). The hero card's tint stays `withAlpha(accent, 0.08)`.

**3. `StatCard` reads the theme itself** with `useTheme()` (its callers don't pass `isDark`, and
`getCardStyle()` no longer needs it). `MetricGroupCard` already receives `isDark`. `StatCard`'s
default `color` becomes `'#818cf8'` (today `CHART_PRIMARY`, a chart colour not in the table).

**4. Test: `tests/unit/statAccents.test.ts`.** For every entry and both themes, the value colour on
the card surface (light: `#f5f7ff` + glass; dark: `#0d0d1a` + glass; plus the hero tint over the
glass for the worst case) is at least 4.5:1, with the accent and ratio in the failure message. The
contrast helpers move from `themeTokens.test.ts` into `tests/unit/contrast.ts` so both tests share
them (no behaviour change to the existing test). 4.5:1, not the 3:1 large-text minimum: the metric
values are 20 px bold, right at the large-text line, and the same bar as the shell text keeps one rule.

## Risks / Trade-offs

- [The darker light-theme shades look heavier than the pastels] → They're the same hue family, and
  the shell already made the same move for the accent text (`#4f46e5`, B203).
- [The dark glass is drawn over a gradient, not a flat `#0d0d1a`] → The gradient's lightest stop is
  still dark; the dark ratios have more than 1.2× headroom over 4.5:1.
- [A new card colour added without the map] → `StatAccent` typing fails `npm run build`.
