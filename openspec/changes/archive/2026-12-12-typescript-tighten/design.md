## Context

Measured 2026-12-12 with `tsc --noEmit` and the flag on the command line: app ES2022 0 errors, server ES2023 0; `noImplicitOverride` app 9 (the three error boundaries), server 0, tests 0, server tests 0; `verbatimModuleSyntax` app 0, tests 0, server 158 (CommonJS emit, `module: node16` without `"type": "module"`); `noUncheckedIndexedAccess` app 77, tests 252, server 9, server tests 80. `server/tsconfig.json` `--listFilesOnly` with `include: ["./*.ts", "./routes/**/*.ts"]` lists exactly the 15 files the hand list does (the shared `src` files come in through imports).

## Goals / Non-Goals

**Goals:** aligned targets; `override`; `verbatimModuleSyntax` where it costs nothing; `noUncheckedIndexedAccess` where it's small; a glob include; a test that keeps the settings.

**Non-Goals:** `noUncheckedIndexedAccess` in the app or tests (revisit per file later); switching the server to ESM (would allow `verbatimModuleSyntax` there; a separate change); any runtime change (Vite's build target and tsx are unaffected by `target`).

## Decisions

- **Server ES2023** (Node 24 runs it natively, and `ci-supply-chain` pins Node 24); the `lib` follows `target`. If `ci-supply-chain` hasn't landed, Node 22 supports ES2023 too.
- **Unchecked reads fixed by narrowing, not `!`**: `pool.ts`'s workers share one `items.entries()` iterator (no index read, no cast); the refresh route gets its results paired with their ids (`[id, fetched]`) instead of indexing `fetched` by position; `tmdbRow.ts`/`tmdbLink.ts`/`catalogueStore.ts` default with `?? ''` or return early, matching each function's existing "missing → empty" rule. Behaviour unchanged; server tests decide.
- **Shared files**: `src/utils/tmdbLink.ts` is compiled by the server project with the flag and by the app without it; the fix (regex groups read with a fallback) is valid in both.
- **The check is a unit test** (`tests/unit/tsconfigSettings.test.ts`): reads the four files with TypeScript's own parser (`ts.readConfigFile` + `ts.parseJsonConfigFileContent`: `tsconfig.node.json` and `server/tsconfig.test.json` carry comments, so `JSON.parse` fails on them; the parsed options also resolve `extends`), asserts the settings per project, and that every `server/*.ts` and `server/routes/**/*.ts` file (from the file system, minus `__tests__`) matches an include pattern while no include names a single server file.

## Risks / Trade-offs

- `verbatimModuleSyntax` makes type-only imports need `import type`; lint already enforces most, and the measurement found none missing. Future code gets the error at type-check time.
- An unreferenced server file (nothing imports it) is now built too; that is the point of the glob.
