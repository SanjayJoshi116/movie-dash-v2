## Why

Six keyboard focus outlines in `src/index.css` are a fixed `#818cf8` on both themes, about 2.8:1 on the light page (B209's measurement), under WCAG 1.4.11's 3:1 for focus indicators; two other outlines already use the theme's `--accent-text` pair. The same file forces eight antd colours with `!important`: two are dead (antd `Menu` left the Sidebar), three dark Tabs rules fight the Tabs tokens in `App.tsx` (the CSS makes a hovered dark tab white while the token says accent), and the table row rules hide what a token could say (IDEAS.md Batch O P1.2, P2.1).

## What Changes

- A `--focus-ring` theme variable (the accent text pair: `#818cf8` dark, `#4f46e5` light) used by every custom `:focus-visible` outline; `themeTokens.test.ts` fails when a focus rule uses a fixed colour or the ring drops under 3:1 on either theme's page background.
- The two dead `.ant-menu-dark` rules are deleted.
- The dark Tabs divider, inactive and hover colours move into the dark branch of the Tabs tokens; a hovered tab turns the accent colour in both themes (settled with the user 2026-12-12).
- Table row hover comes from the Table token; the zebra row keeps its class with a selector strong enough not to need `!important`.
- Only the glass fallback for browsers without backdrop blur keeps `!important`; a unit check fails on any other.

## Capabilities

### New Capabilities

### Modified Capabilities
- `accessible-ui`: custom focus indicators reach 3:1 on both themes.
- `design-system`: component colours come from theme tokens, not stylesheet overrides; a hovered tab is the accent colour in both themes.

## Impact

- `src/index.css`, `src/theme/tokens.ts` (focus ring and dark tab colours), `src/App.tsx` (Tabs and Table tokens), `src/components/MovieTable.tsx` only if the zebra class needs a new hook.
- `tests/unit/themeTokens.test.ts` (focus ring and `!important` checks), one e2e test for the dark tab hover colour.
- No API, data or dependency change.
