## Context

`Sidebar.tsx` wraps antd `Menu` (items whose labels are `<Link aria-current>`) in `<nav aria-label="Main">`, inside an antd `Sider` with `trigger={null}` and a separate collapse `Button`. `App.tsx` passes Menu tokens (dark selected bg/colour, light `itemSelectedColor`). `vite.config.ts`'s `ANTD_EVERY_ROUTE` lists `menu` so it lands in `vendor-antd-shell`. e2e uses `.ant-layout-sider` / `.ant-layout-sider-collapsed` (the Sider stays) and role queries for the links. `BottomNav.tsx` is the reference: plain `<Link aria-current>`s coloured with `var(--accent-text)`.

## Goals / Non-Goals

**Goals:** correct navigation semantics; Menu off the landing route; the same look (icon + label, selected highlight, collapsed icon-only).

**Non-Goals:** changing the Sider, the collapse toggle, BottomNav or the breakpoints; persisting the collapse choice (removed on review 2026-12-09).

## Decisions

1. **Markup:** `<nav aria-label="Main"><ul className="side-nav">` with one `<li>` per section holding a `<Link className="side-nav-link" aria-current>` = `<span aria-hidden>{icon}</span>` + label. Collapsed: the label is not rendered, the link gets `aria-label={label}`, and it is wrapped in antd `Tooltip` (`placement="right"`; Tooltip is already in `ANTD_EVERY_ROUTE`). Tooltip opens on focus as well as hover by default for a focusable child.
   - Alternative rejected: keeping `Menu` and overriding roles — antd regenerates them, and the bundle cost stays.
2. **Styling in `index.css`:** `.side-nav-link` (padding/height matching Menu's 40 px items, radius, `var(--text-secondary)`), `:hover` and `[aria-current='page']` using `var(--accent-text)` plus a tinted background (`--row-hover`-like token; add `--nav-selected-bg` per theme). Focus ring from antd's focus colour or `outline: 2px solid var(--accent-text)`. No `@media`.
3. **Bundle:** remove `menu` from `ANTD_EVERY_ROUTE`; add `menu` to the first `LANDING_DENYLIST` antd rule in `scripts/bundleChecks.ts` (component `index.js` only, like the others) and extend `tests/unit/bundleChecks.test.ts`. Record the before/after `vendor-antd-shell` gzip size from `check:bundle` in the CHANGELOG entry.
4. **App.tsx:** delete both `Menu` token blocks (dark and light).

## Risks / Trade-offs

- [Another antd component on landing imports `menu` internally, so the denylist fails] → That is the point of the rule; `check:bundle --list vendor-antd-shell` shows who pulls it. Removing it from `ANTD_EVERY_ROUTE` alone can't make the build worse.
- [Visual drift from the Menu look] → Compare both themes, expanded and collapsed, against the current screenshots by eye before/after.
- [Tooltip on a collapsed link announces the name twice] → The tooltip content isn't referenced by `aria-describedby` when it equals the `aria-label`; check with the a11y scan (axe) and keep `aria-label` as the only name.
