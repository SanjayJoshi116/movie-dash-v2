## 1. Settings

- [x] 1.1 `tsconfig.json`: `target`/`lib` ES2022, `noImplicitOverride`, `verbatimModuleSyntax`; `tsconfig.node.json`: `noImplicitOverride`, `verbatimModuleSyntax`
- [x] 1.2 `server/tsconfig.json`: `target` ES2023, `noImplicitOverride`, `noUncheckedIndexedAccess`, `include: ["./*.ts", "./routes/**/*.ts"]` (no `__tests__` exclude: the globs don't reach it, and `tsconfig.test.json` inherits `exclude`, which would drop its own files); `server/tsconfig.test.json` inherits `noImplicitOverride` and turns `noUncheckedIndexedAccess` off
- [x] 1.3 `override` on the 9 error-boundary members; `languages.ts` → `Object.hasOwn` (comment removed)
- [x] 1.4 The 9 server unchecked reads fixed by narrowing (`catalogueStore.ts`, `pool.ts`, `routes/tmdb.ts`, `tmdbRow.ts`, `src/utils/tmdbLink.ts`), behaviour unchanged
- [x] 1.5 `npx tsc -p server/tsconfig.json --listFilesOnly` lists the same files as before; `npm run build:server` emits them

## 2. Check

- [x] 2.1 `tests/unit/tsconfigSettings.test.ts`: the settings per project; every server source file matches an include glob; no include names a single server file
- [x] 2.2 Mutation checks: drop `noImplicitOverride` from one project, add a server file outside the globs (a temp `server/x.tmp.ts` pattern the test lists), remove an `override` — each fails as expected; revert

## 3. Records

- [ ] 3.1 CLAUDE.md (Stack: targets and flags; drop "New server files must be added to `server/tsconfig.json`'s `include` list"), README if it repeats it, CHANGELOG, IDEAS.md Batch O P2.2/P3.3 ✅ Done (with the measured counts)
- [x] 3.2 Tag every scenario of this change's delta spec in `tsconfigSettings.test.ts`
- [ ] 3.3 `BUG_BACKLOG.md` §6: a row for `tests/unit/tsconfigSettings.test.ts`

## 4. Verify

- [x] 4.1 Narrowed runs (wait for the go-ahead): `npm run type-check`, `npm run type-check:server`, `npm run build`, `npm run build:server`, `npx tsx --test tests/unit/tsconfigSettings.test.ts tests/unit/tmdbLink.test.ts`, `npx tsx --test server/__tests__/tmdbRow.test.ts server/__tests__/catalogueStore.test.ts server/__tests__/maintenance.test.ts` (the touched server modules), eslint on the changed files, `npm run check:spec-tests`
