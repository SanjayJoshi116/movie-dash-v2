## Context

After `split-catalogue-store`, queued ops get a `tx` with `reloadIfChanged`, `append(row)` and `rewrite(rows)`. `rewrite` checks the fingerprint and throws `CatalogueChangedError`; delete retries up to 3 times. TMDB fetches must stay outside the queue.

## Goals / Non-Goals

**Goals:** one rewrite per batch; TMDB concurrency bounded; partial success reported, not hidden.
**Non-Goals:** progress streaming for large batches (the caps keep requests short); background scheduling; a `Last Synced` column.

## Decisions

1. **Fetch outside, merge inside.** Refresh first fetches all ids (a 4-wide pool, a tiny local helper, no dependency), then enter the queue once: `reloadIfChanged` → compute the new rows from the *current* memory → one `rewrite` → `markWritten`. On `CatalogueChangedError`, recompute from the reloaded rows and retry (3 attempts, like delete). TMDB results are reused across retries.
2. **Refresh merge rule:** `merged[col] = fetched[col] !== '' ? fetched[col] : existing[col]` for columns the builder produces, and existing values for all other columns. `Movie ID` is never changed. A row deleted between fetch and merge → `not_found`.
3. **Validation:** ids are strings of 1–32 chars, de-duplicated; caps 50 (refresh) / 200 (delete) → `400` beyond. The JSON body limit stays `10kb` (200 ids fit).
4. **Routes are POSTs with bodies** rather than `DELETE` with a body (proxies drop DELETE bodies).
5. **Safety-net integration:** if present, the backup happens inside `rewrite()` automatically; bulk delete pushes one trash entry per id.
6. **UI:** antd Table `rowSelection` with `selectedRowKeys` in `Movies.tsx` state, cleared on `filtersKey` change and after actions. The actions sit in the existing toolbar, with a count in the button name. Results summary uses an `Alert` under the toolbar (not antd `message`, keeping the landing bundle unchanged; Movies is a lazy route anyway).

## Risks / Trade-offs

- [Long requests: 50 refreshes × up to 15 s worst case, 4-wide] → Bounded by the cap and the pool, and each call keeps the client's 15 s deadline. The UI shows a spinner on the action button.
- [Rate limiter: one request regardless of batch size] → Intended; TMDB's own 429 handling applies per call.
