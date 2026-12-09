## 1. ESLint rules

- [x] 1.1 Refactor `eslint.config.mjs`: hoist the existing e2e write-call selectors into a named constant, unchanged behaviour (`npm run lint` still passes)
- [x] 1.2 `src/` rules: antd `List` (`antd` importNames + `antd/es/list`), `lazy` from `react` + `React.lazy(...)` (ignores `src/utils/retryableLazy.ts`), `presetFilters` in `navigate` state (ignores `src/contexts/DrilldownContext.tsx`), `.split(',')` (ignores `src/utils/statsHelpers.ts`); messages carry the CLAUDE.md reasons
- [x] 1.3 `server/**/*.ts` rules, ignoring `server/__tests__/**` and `server/dist/**`: `isAxiosError` (ignores `server/tmdb.ts`), `no-restricted-globals` `fetch`, bare `err`/`error`/`e` passed to `console.*`/`logger.*`
- [x] 1.4 `tests/**/*.spec.ts`: `nth-child` / `.ant-tabs-tabpane` / `.ant-tabs-content-holder` in string or template literals, composed with the write-call selectors so neither set is lost
- [x] 1.5 `npm run lint` passes on the current code

## 2. CSS check

- [x] 2.1 `scripts/check-no-media.mjs` (walk `src/**/*.css`, strip comments, report `file:line`, exit 1 on any `@media`; optional dir argument for tests)
- [x] 2.2 `package.json` `lint`: `eslint . --max-warnings 0 && node scripts/check-no-media.mjs`

## 3. Rule tests

- [x] 3.1 `tests/unit/lintRules.test.ts`: for every rule a violating sample fires (rule id + message fragment), a compliant variant and the exempt file path stay clean; include "server test may use fetch" and "spec still can't call request.post" (write-call selectors kept)
- [x] 3.2 Same file: `check-no-media.mjs` on a temp dir with and without an `@media` block (exit code, `file:line` output)
- [x] 3.3 `npm run test:unit` passes; `npm run type-check` covers the new test (2026-12-09: 84/84; `tsconfig.node.json` includes `tests`)

## 4. Docs

- [x] 4.1 CLAUDE.md: Commands → `lint` (adds the `@media` check); mark each enforced rule as lint-enforced where it's described (antd `List`, `retryableLazy`, `useDrillDown`, `splitNames`, `tmdbErrorStatus`, axios-not-fetch, `describeError`, `columnCells`, antd class renames, no `@media`)
- [x] 4.2 `IDEAS.md` Batch C: mark P1.3 as this change
