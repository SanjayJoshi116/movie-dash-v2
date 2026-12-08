## Context

All catalogue state lives in closure variables inside `createApp()` (`movies`, `csvHeaders`, `csvLayout`, `fingerprint`, `fileFormat`, `catalogueVersion`, `loadError`, `isReady`, `opChain`). Routes read and write those variables directly. Tests construct the whole app and exercise it over HTTP via `serverPool()`.

## Goals / Non-Goals

**Goals:**
- One module owns the CSV file and the in-memory catalogue; routes only talk to it.
- The store can be unit-tested with `fsHooks` and a temp CSV, no Express.
- Zero behaviour change, proven by the existing 118 server tests passing.

**Non-Goals:**
- Pluggable storage backends (SQLite etc.). The interface just shouldn't preclude them.
- Changing any route's status codes, bodies or headers.

## Decisions

1. **Store as a factory returning an object, not a class.** It matches `createApp`/`createTmdbClient`, keeps state private by closure, and avoids `this` binding in route callbacks.
   Interface sketch:
   ```
   createCatalogueStore({ csvPath, fsHooks?, logger?, onBeforeLoad? }) → {
     ready: Promise<void>;
     status(): { ready: boolean; loadError: Error | null; count: number };
     version(): number;            // ETag input; bootId stays in the store
     etag(): string;
     list(): readonly Movie[];     // current snapshot, never mutated in place
     get(id): Movie | undefined;   // via the index
     has(id): boolean;
     reloadForRead(): Promise<void>;
     enqueue<T>(fn: (tx) => Promise<T>): Promise<T>;   // tx = { reloadIfChanged, append, rewrite, remove }
     drain(): Promise<void>;
   }
   ```
   The `tx` handle exists only inside a queued op, which makes "caller must hold the queue" a type-level fact instead of a comment.
   Alternative: export the free functions with a shared state object. Rejected: callers could still mutate state outside the queue.
2. **Index rebuilt wholesale** on every load and every committed write (`new Map(rows.map(r => [r['Movie ID'], r]))`). Simple and correct; it costs O(n) per write, the same as delete's rewrite already does. With duplicate ids the *first* row wins, matching today's `find()`; `catalogue-safety-net` changes that rule.
3. **Routes as `express.Router()` factories** (`catalogueRoutes(store)`, `tmdbRoutes(store, tmdb, opts)`) mounted in `app.ts` in today's order, so the readiness middleware, the JSON 404 and the SPA fallback keep their positions.
4. **`router.param('id')`** carries the shared 1–32 char check. Express 5 still supports `router.param`.
5. **Helpers stay pure and exported** (`joinNames`, `detectFileFormat`, `toCsvLine`, `projectRow`, `DuplicateHeaderError`, `CatalogueChangedError`) from `catalogueStore.ts`; `app.ts` re-exports `joinNames` so existing test imports keep working.

## Risks / Trade-offs

- [Subtle ordering change in middleware] → Mount routers at the same paths, in the same order. `hosting.test.ts` and `routes.test.ts` cover the 404, SPA fallback and readiness ordering.
- [BOM escape mangled while moving `mapHeaders`] → After the move, run the CLAUDE.md `grep -n uFEFF` check on the new file.
- [Other queued changes conflict] → This change lands first (stated in the proposal).

## Migration Plan

Pure code move; no data or config migration. Rollback = revert the commit.
