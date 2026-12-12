## Context

`index.css` focus outlines: `.movie-name-button`, `.metric-value-button`, `.tag-drill-button`, `.chip-remove-button`, `.recent-release-button`, `.chart-data-scroll` use `#818cf8`; `.side-nav-link` and `.app-crash-button` use `var(--accent-text)` (`#818cf8` / `#4f46e5`). `themeTokens.test.ts` already parses `index.css` rule bodies and checks shell colours against `THEME` with the WCAG helpers in `tests/unit/contrast.ts`. `!important` today: table row hover and zebra (2), dark Tabs divider/inactive/hover (3), `.ant-menu-dark` selected/hover (2, dead), glass fallback (1).

## Goals / Non-Goals

**Goals:** one theme variable for focus rings, checked at 3:1 on both page backgrounds; no `!important` except the glass fallback; dark tab hover = accent.

**Non-Goals:** antd's own focus styles (antd computes them from its tokens); restyling tabs or tables beyond moving the same colours into tokens.

## Decisions

- **`--focus-ring` aliases the accent text pair** (`--focus-ring: var(--accent-text)` once in `:root` (`data-theme` sits on `<html>`, so it resolves to each theme's `--accent-text`)): the pair is already contrast-tested for text, and a separate variable lets the ring change later without touching text. Checked against the darkest/lightest page background stop (`--export-bg`), the same background the shell text checks use.
- **The check scans every `:focus-visible` rule** in `index.css`: an `outline`/`box-shadow` colour must be `var(--focus-ring)` (fails naming the selector otherwise); and a second check lists every `!important` and fails unless it sits inside the `@supports not (backdrop-filter…)` block.
- **Dark Tabs in tokens**: the dark branch of `components.Tabs` gets `itemColor: 'rgba(255, 255, 255, 0.55)'` and `colorBorderSecondary: 'rgba(255, 255, 255, 0.1)'` (antd 6 accepts alias tokens per component; the nav divider reads it); `itemHoverColor` stays `accentText` in both themes. The three CSS rules go.
- **Table rows**: `components.Table.rowHoverBg: 'var(--row-hover)'` replaces the hover rule (antd writes the token value as is). The zebra rule becomes `.ant-table-wrapper .ant-table-tbody > tr.movie-row-odd:not(:hover) > td` — more specific than antd's own cell rule, and leaving hover to the token.
- Alternative considered: keep `!important` on the table rules and only fix tabs and focus. Rejected: the token exists, and the check is simpler with one allowed exception.

## Risks / Trade-offs

- antd may apply `rowHoverBg` with a selected-row or sorted-column variant whose specificity beats the zebra rule (a sorted column cell has its own background). Check hover, zebra, sorted column and a selected row (`rowSelection`) in both themes before removing the old rules.
- Whether `colorBorderSecondary` on the Tabs component reaches the nav divider in antd 6 must be confirmed in the browser; if not, the divider keeps a plain (non-`!important`) rule with enough specificity.
