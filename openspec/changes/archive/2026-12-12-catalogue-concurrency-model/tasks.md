## 1. Harness

- [x] 1.1 `server/__tests__/helpers.ts`: `pausingFsHooks(rng)` (each hook awaits 0–3 `setImmediate` turns, then the real call) and an external-writer helper (`appendRowExternally`, `rewriteExternally` with `utimesSync` bump)
- [x] 1.2 Op generators: import (overlapping id range), delete, bulk delete (1–5 ids), restore, refresh, list; each records its request and response for the invariants

## 2. Test

- [x] 2.1 New `server/__tests__/concurrency-model.test.ts`: per seed, steps of concurrent batches (`Promise.all`), external writes interleaved by the scheduler
- [x] 2.2 Invariant checks after each step (file ⇔ list, no duplicate ids, external rows kept, deletes stick unless restored, no `.tmp`, backups ≤ `BACKUPS_KEPT`, statuses from the documented set); failure message = seed, step, batch
- [x] 2.3 Mutation check: temporarily move the import's in-memory push outside `enqueue` (or skip `reloadIfChanged` in delete) and confirm a seed fails; revert — done 2026-12-12: skipping delete’s reloadIfChanged and the import’s in-queue duplicate check were both masked (the rewrite’s changed-file check, the outer `has` + inFlightImports); an append that skips the memory update failed all 10 seeds; reverted

## 3. Records

- [x] 3.1 Any bug found: next B-ID in `BUG_BACKLOG.md`, fixed here with a fixed regression case — none found
- [x] 3.2 CLAUDE.md testing section (the sequence test, its invariants, seeds), `IDEAS.md` Batch L P1.3 ✅ Done, CHANGELOG

## 4. Verify

- [x] 4.1 Narrowed runs (wait for the go-ahead): `npx tsx --test server/__tests__/concurrency-model.test.ts` (twice), one seed replay, `npm run type-check:server`, `npx eslint` on the changed test files
