## Why

Every write to the catalogue goes through one queue (`enqueue` + `reloadIfChanged` in
`server/catalogueStore.ts`), and that ordering is what keeps a hand edit or an Excel save from
being lost when the app deletes a row. The persistence tests check chosen interleavings (import
during delete, append during rewrite, double import), each written by hand. Since they were written
the queue gained restore, bulk delete, TMDB refresh (with its `CatalogueChangedError` retries) and
a backup copy before every rewrite, and those have few or no interleaving tests. A seeded random
sequence of operations, checked against invariants after each step, would catch an ordering
regression no hand-written case anticipated (IDEAS.md Batch L P1.3).

## What Changes

- New `server/__tests__/concurrency-model.test.ts`: for each fixed seed, a sequence of steps; each
  step fires a random batch of concurrent operations against one test server — import, delete,
  bulk delete, restore, refresh, `GET /api/movies`, plus external writers (append a row to the file,
  rewrite the file with a row edited, rename a column order-preserving) — while the file-system hooks
  pause at seeded points by yielding a seeded number of microtask/IO turns (no timers).
- After every step it checks the invariants:
  - the file on disk and `GET /api/movies` agree (same ids, same values);
  - no id appears twice in either;
  - every row added by an external writer is present unless an in-app delete or bulk delete in a
    later-or-same step named its id and succeeded;
  - an id whose delete answered 200 is absent unless a later restore answered 200;
  - no `*.tmp` file is left beside the catalogue, and `.backups/` never holds more than `BACKUPS_KEPT`;
  - every response is one of the documented statuses for its route.
- Reuses `catalogue-roundtrip-properties`' PRNG, seed list (`MOVIE_DASH_SEED`) and row builder; on
  failure prints the seed, the step and the batch.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `dev-quality-gates`: a new requirement that concurrent catalogue operations, including external
  writes, are tested as reproducible random sequences against stated invariants.

## Impact

- Tests only: new `server/__tests__/concurrency-model.test.ts`, small additions to `helpers.ts`
  (a pausing `fsHooks` factory).
- No production code changes unless the test finds a bug (next B-ID, fixed here with a fixed
  regression case).
- Runtime budget: under ~10 s locally for the default seeds.
- Docs: CLAUDE.md testing section, `IDEAS.md` Batch L P1.3, CHANGELOG.
- Depends on `catalogue-roundtrip-properties` (apply that first).
