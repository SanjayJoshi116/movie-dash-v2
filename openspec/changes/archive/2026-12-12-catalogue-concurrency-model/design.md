## Context

Queue: `enqueue(op)` chains every write and the reload check; inside, `reloadIfChanged()` compares
the stat fingerprint and re-reads the file if another writer touched it. `rewrite()` copies a backup
first, writes `${csv}.<pid>.<ts>.tmp`, re-stats (throws `CatalogueChangedError` if changed), renames.
Routes: import (`POST /api/tmdb/import`, TMDB fetch outside the queue), delete, bulk-delete, restore
(trash of 20), refresh (TMDB outside the queue, merge inside, 3 attempts). The existing harness:
`startServer`, `stubTmdb`, `fsHooks`, `reached()`.

## Goals / Non-Goals

**Goals:** invariant checks after every step of seeded concurrent batches over the real HTTP app;
deterministic; fast.

**Non-Goals:** an exact serial model of the final state (the queue order of concurrent HTTP requests
isn't observable from the client, so the test checks invariants, not one expected file); fault
injection (errors) — covered by the existing fault tests; real OS file locks.

## Decisions

1. **Invariants, not a full model.** With concurrent requests the server's queue order is the
   arrival order, which the test can't fix. Every listed invariant holds under *any* serial order,
   so the test stays exact without guessing. The bookkeeping per id: `externallyAdded`,
   `deleteOk` (200), `restoreOk` (200), `importOk`.
2. **Pauses by yielding, never by timers.** A pausing hook wraps each `fsHooks` member
   (`rename`, `stat`, `appendFile`, `copyFile`, `readdir`, `unlink`): before calling the real
   function it awaits `k` turns of `setImmediate` (k from the PRNG, 0–3). That reorders the queue's
   interleaving with external writers and HTTP arrivals without wall-clock waits (the "deterministic
   and can fail" requirement forbids sleeps). External writers run between those turns from the
   same scheduler.
3. **External writers use `fs` directly** (`appendFileSync`, write-then-rename for a rewrite), as a
   hand edit or Excel would, and bump mtime explicitly (`utimesSync`) when the size wouldn't change,
   so the fingerprint sees them on file systems with coarse mtime.
4. **TMDB stubbed** with `stubTmdb`; refresh returns a changed `Overview` so a lost refresh is
   visible; import ids come from a generated range that overlaps existing ids, so 409s occur.
5. **Run size:** ~10 seeds × ~25 steps × 2–5 ops per batch; tuned in apply to stay under ~10 s.

## Risks / Trade-offs

- [Flakiness from real I/O ordering] → invariants hold for every order; if a seed is flaky, that is
  itself a finding (an invariant that depends on timing) and gets a B-ID, not a retry.
- [Windows file locks on rename during concurrent reads] → `renameWithRetry` handles them; the
  Windows CI job from `server-test-coverage` runs this file too.
- [Coarse mtime making an external write invisible] → decision 3.
