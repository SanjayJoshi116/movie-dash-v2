## Why

The TypeScript projects disagree and leave cheap checks off: the app targets ES2020 (why `languages.ts` uses `hasOwnProperty.call` instead of `Object.hasOwn`), the tests ES2022, the server ES2020 on Node 24; no project requires `override` on class members; and `server/tsconfig.json` hand-lists 15 files with a CLAUDE.md warning that a new server file not listed isn't built, although TypeScript builds every file an included file imports (IDEAS.md Batch O P2.2, P3.3).

## What Changes

- Targets: app (`tsconfig.json`) ES2022, server ES2023; tests stay ES2022. `languages.ts` uses `Object.hasOwn`.
- `noImplicitOverride` in every project (9 members to mark, all in the three error boundaries).
- `verbatimModuleSyntax` in the app and test projects (measured: no errors). Not the server: it emits CommonJS, where the flag rejects its `import` syntax (158 errors).
- `noUncheckedIndexedAccess` in the server project only (measured: 9 errors, two in the shared `src/utils/tmdbLink.ts`). Not the app (77), tests (252) or server tests (80): the cost is out of proportion there.
- `server/tsconfig.json` includes `./*.ts` and `./routes/**/*.ts` (which reach neither `__tests__` nor `dist`) instead of the hand list; `tsc --listFilesOnly` gives the same 15 files. The CLAUDE.md warning goes.
- A unit test reads the four tsconfigs and fails when one of these settings is dropped or a server file falls outside the include patterns.

## Capabilities

### New Capabilities

### Modified Capabilities
- `dev-quality-gates`: stricter, aligned compiler settings; the server build includes its files without a hand-kept list.

## Impact

- `tsconfig.json`, `tsconfig.node.json`, `server/tsconfig.json`, `server/tsconfig.test.json`.
- `src/components/AppCrashBoundary.tsx`, `ChunkErrorBoundary.tsx`, `ErrorBoundary.tsx` (`override`), `src/utils/languages.ts`, `server/catalogueStore.ts`, `server/pool.ts`, `server/routes/tmdb.ts`, `server/tmdbRow.ts`, `src/utils/tmdbLink.ts` (unchecked index reads).
- New `tests/unit/tsconfigSettings.test.ts`. No runtime behaviour change; Vite and tsx keep their own targets.
