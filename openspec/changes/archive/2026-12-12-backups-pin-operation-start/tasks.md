## 1. Store

- [x] 1.1 Add the pinned name form, `PINNED_BACKUPS_KEPT = 3` and separate pruning in `server/catalogueStore.ts`; ordinary pruning ignores pinned names
- [x] 1.2 Add `tx.rewrite(rows, { operation? })` and a bounded seen-operation list; pin the first backup per new id, record the id only after the copy succeeds
- [x] 1.3 Run `grep -n uFEFF server/catalogueStore.ts`

## 2. Routes and types

- [x] 2.1 Parse an optional `operation` (`/^[A-Za-z0-9_-]{1,64}$/`, else `400`) in bulk delete and refresh, and pass it to `tx.rewrite`, retries included
- [x] 2.2 Add `operation?: string` to `IdsRequest` in `src/types/api.ts`

## 3. Client

- [x] 3.1 In `Movies.tsx`, create one `crypto.randomUUID()` per bulk refresh / bulk delete and send it with every chunk
- [x] 3.2 Change the bulk-delete confirmation text to "The catalogue file before the delete is kept in .backups/ beside it."

## 4. Tests, docs, tracking

- [x] 4.1 Server tests: eight same-id refresh/bulk-delete requests keep the pre-operation copy plus five ordinary; a fourth operation prunes the oldest pinned only; malformed id → `400`, nothing written; no `operation` → today's behaviour; tag each with `// spec: catalogue-recovery | <Scenario>`
- [x] 4.2 Update README and CLAUDE.md backup paragraphs; CHANGELOG `[Unreleased]` line; mark IDEAS P2.2 done
- [x] 4.3 Run `npm run check:spec-tests`; list narrowed commands (`npx tsx --test server/__tests__/recovery.test.ts server/__tests__/maintenance.test.ts`, the Movies bulk-action e2e tests, `npx eslint` on changed files) and wait for the go-ahead
