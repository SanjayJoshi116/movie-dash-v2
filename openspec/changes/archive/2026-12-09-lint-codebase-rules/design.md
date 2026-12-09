## Context

`eslint.config.mjs` is a flat config: a `src/**` block, a Node block (`server/**`, configs, `tests/**`, `scripts/**`), a `tests/**/*.spec.ts` block with `@typescript-eslint/no-restricted-imports`, and a `tests/**/*.ts` block with `no-restricted-properties` and `no-restricted-syntax` (the e2e write-call bans). In flat config a later block that sets the same rule **replaces** its options for the files it matches. Adding a spec-only `no-restricted-syntax` block naively would drop the write-call selectors from spec files.

Spot checks 2026-12-08:
- Only `retryableLazy.ts` calls `React.lazy`, and only `statsHelpers.ts` splits on `','`.
- Only `DrilldownContext.tsx` passes `presetFilters` to `navigate`.
- Only `src/utils/httpError.ts` (client side, out of scope) calls `axios.isAxiosError`.
- Every server `logger.error` already passes `describeError(err)`.
- In `tests/`, `nth-child` appears only in `helpers.ts` (`columnCells` itself) and in comments. `.ant-select-selection-item` is still valid in antd 6 (multi-select tags), so it is not banned.
- No `@media` anywhere in `src/` (`index.css` is the only stylesheet).

## Goals / Non-Goals

**Goals:** enforce the listed mechanical rules with zero current violations, and test that each rule fires.

**Non-Goals:**
- Type-aware rules (rejected: noise and lint time).
- Rules needing semantics ESLint can't see (chart colours from `chartTheme`, memo deps, `isDark` handling).
- Stylelint (one rule doesn't justify a new tool).

## Decisions

1. **Selectors live in named JS constants at the top of `eslint.config.mjs`** (`E2E_WRITE_SELECTORS`, `SPEC_SELECTOR_BANS`, …) and blocks compose them. The `tests/**/*.spec.ts` block re-lists the write-call selectors plus the new selector bans, so nothing is lost to replacement. Each `no-restricted-syntax` entry is its own object with its own message (ESLint allows several).
2. **Exemptions are blocks that re-list every other entry** (`pick(entries, ...omit)`), placed after the rule block: `src/contexts/DrilldownContext.tsx` omits presetFilters, `src/utils/retryableLazy.ts` omits lazy (syntax and imports), `src/utils/statsHelpers.ts` omits split, `server/tmdb.ts` omits `isAxiosError`. Server tests are excluded with `ignores: ['server/__tests__/**']` on the server block, because they need none of its entries. *Alternative:* `ignores` on a block per entry. Rejected: blocks setting the same rule replace each other per file, so separate per-entry blocks would drop all but the last entry for most files.
3. **Rule shapes:**
   - antd `List`: `no-restricted-imports` with `importNames: ['List']` on `antd`, plus the `antd/es/list` path.
   - `lazy` imported from `react` → `importNames: ['lazy']`.
   - `React.lazy(...)` → `CallExpression[callee.object.name='React'][callee.property.name='lazy']`.
   - presetFilters → `CallExpression[callee.name='navigate'] Property[key.name='presetFilters']`.
   - split → `CallExpression[callee.property.name='split'][arguments.0.value=/^\s*,\s*$/]`.
   - `isAxiosError` → `MemberExpression[property.name='isAxiosError']`.
   - `fetch` → `no-restricted-globals`.
   - Bare error logged → `CallExpression[callee.object.name=/^(console|logger)$/] > Identifier.arguments[name=/^(err|error|e)$/]`. This is a name heuristic: an error stored under another name slips through. Accepted, since the codebase always names caught errors `err`.
   - spec selectors → `Literal[value=/nth-child|\.ant-tabs-tabpane|\.ant-tabs-content-holder/]` and the same for `TemplateElement[value.raw=…]`. Applied to `tests/**/*.spec.ts` only, so `helpers.ts` keeps its `columnCells` implementation.
4. **`@media` check: `scripts/check-no-media.mjs`.** It walks `src/` for `*.css`, strips `/* … */` comments, and reports `file:line` for each `@media`, exiting 1 if any. The `lint` script becomes `eslint . --max-warnings 0 && node scripts/check-no-media.mjs`. *Alternative:* `@eslint/css`. Unclear whether it has a restricted-at-rule rule, and it is a new dependency for one check.
5. **Rule tests: `tests/unit/lintRules.test.ts`.** It uses `new ESLint({ cwd: repoRoot })` and `lintText(code, { filePath })`, with virtual file paths that pick the right block (e.g. `src/pages/X.tsx`, `server/routes/x.ts`, `server/__tests__/x.test.ts`, `tests/x.spec.ts`). It asserts the expected rule id or message fires, and that the exempt path and the compliant variant are clean. It also covers `check-no-media.mjs`, run on a temp folder. It takes a few seconds (typescript-eslint parser load); acceptable inside `test:unit`.

## Risks / Trade-offs

- [False positive blocks a legitimate use] → narrow per-file `ignores` or a commented `eslint-disable-next-line` with a reason; the message explains the intended alternative.
- [The bare-error heuristic misses renamed variables] → accepted; it catches the common slip.
- [Unit test depends on the config's file globs] → that is the point: a glob change that drops a rule from a folder fails the test.
