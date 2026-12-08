## 1. Config

- [x] 1.1 `bootstrap.ts`: `parseAllowedHosts` (comma list, trimmed, lower-cased, blanks dropped); unit tests in `bootstrap.test.ts`
- [x] 1.2 `server.ts`: wire `ALLOWED_HOSTS`; compute the allowed set from `HOST`; warn when wildcard + no `ALLOWED_HOSTS`
- [x] 1.3 Add `ALLOWED_HOSTS` to `.env.example` and the README deployment section

## 2. Server

- [x] 2.1 Host-check middleware (first in the chain, raw `Host`, IPv6 brackets, any port for local names, missing `Host` refused) → `421` plain text; `createApp({ allowedHosts })`, `null` = check off

## 3. Tests and docs

- [x] 3.1 Server tests: `421` for a foreign or missing Host on API and SPA paths, local names on any port pass, `HOST`/`ALLOWED_HOSTS` entries pass, wildcard-without-list skips the check
- [x] 3.2 Update CLAUDE.md (server hardening paragraph) and the `BUG_BACKLOG.md` DNS-rebinding line (superseded by this change)
- [x] 3.3 Run lint and tests (when the user allows test runs)
