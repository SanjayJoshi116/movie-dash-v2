## Why

`npm start` serves the SPA and the write API from one origin on `127.0.0.1:5000`, with no authentication. A DNS-rebinding page (a hostile site whose name is re-pointed at `127.0.0.1`) would be same-origin with the local server, so CORS doesn't stop it from deleting or importing movies. The 2026-11-04 security review scored this 3/10 and left it open by decision (`BUG_BACKLOG.md:164`). A `Host` header allowlist closes it for a few lines of middleware and no change for normal use. (Vite's dev server already checks `Host` on its own side.)

## What Changes

- **Host allowlist:** requests whose `Host` header is not allowed get `421 Misdirected Request` (plain text, before any route). The allowed hosts are `localhost`, `127.0.0.1`, `[::1]` (any port), the `HOST` value when it's a specific address, and comma-separated `ALLOWED_HOSTS`. When `HOST` is a wildcard (`0.0.0.0`/`::`) and `ALLOWED_HOSTS` is unset, the check is off and a startup warning recommends setting it, since LAN names can't be guessed.
- Defaults unchanged: with none of these set, a loopback server behaves exactly as today (all local `Host` values pass).
- Not included (dropped 2026-12-08 on review): `READ_ONLY` mode and an `API_TOKEN` write token with a client token prompt. The server binds loopback by default and LAN exposure is an explicit opt-in for trusted networks; a single-user app doesn't need accounts or tokens.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `server-exposure`: adds the `Host` allowlist.

## Impact

- Server: `server/bootstrap.ts` (`parseAllowedHosts`), `server/server.ts` (env wiring, warning), a `createApp` option (`allowedHosts`), a host-check middleware.
- No client change.
- Dev: the Vite proxy already uses `changeOrigin: true`, so proxied requests arrive with `Host: 127.0.0.1:5000` and pass.
- Docs: README deployment section, `.env.example`, CLAUDE.md server paragraph, `BUG_BACKLOG.md` note that the DNS-rebinding decision is superseded.
- Depends on `split-catalogue-store`.
