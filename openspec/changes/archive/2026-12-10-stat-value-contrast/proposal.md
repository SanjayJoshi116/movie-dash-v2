## Why

The Dashboard's stat cards and the Stats Overview tab's metric cards paint each value in a bright
accent colour (`#818cf8`, `#34d399`, `#a78bfa`, `#fb923c` and seven more) on both themes. On the
light theme those values reach only 1.5:1–3.0:1 against the glass surface: the most prominent
numbers in the app fail WCAG even as large text (3:1). axe doesn't report it because it can't judge
text on the translucent glass (B244), which is why it survived the 0.16.0 contrast work
(`IDEAS.md` Batch F P1.1, confirmed 2026-12-10).

## What Changes

- Every accent used for a value's text gets a light-theme shade of at least 4.5:1 (e.g. `#34d399`
  → `#047857`). On the light theme the value text uses that shade; the dark theme is unchanged.
  The card's top border and icon keep the bright accent (decorative).
- The accent hexes move out of `Dashboard.tsx` and `OverviewTab.tsx` into one shared definition.
- A unit test fails when a value colour drops below 4.5:1 on its theme's surface, or when a
  component paints a value in an accent that has no light shade.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `accessible-ui`: adds a requirement that summary values (stat and metric cards) are legible in
  both themes, checked without a browser.

## Impact

- `src/components/StatCard.tsx`, `src/pages/Dashboard.tsx`, `src/components/StatsTabs/OverviewTab.tsx`.
- `src/utils/chartTheme.ts` (page-level accents live there, per `src/theme/tokens.ts`' header).
- New `tests/unit/statAccents.test.ts`; e2e unaffected (no selector reads a colour).
- No bundle, API or data change.
