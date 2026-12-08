## Context

`createApp` mounts helmet → cors → compression → json → rate limit, then routes. `bootstrap.ts` parses env into typed options and raises `ConfigError` for bad values. The CORS origin check doesn't protect same-origin (rebinding) requests. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:** opt-in widening only, zero config change for the default loopback setup; one small middleware.
**Non-Goals:** authentication of any kind (tokens, read-only mode, accounts); HTTPS termination (left to a proxy).

## Decisions

1. **Host check first** (before helmet), so refused requests do minimal work. Parse `Host` → hostname (strip port, handle `[v6]`), lower-case, compare with the set. Return `421` with a plain-text body (not JSON: it isn't an API answer). Express's `req.hostname` honours `trust proxy` (`X-Forwarded-Host`), so the guard reads the raw `req.headers.host` rather than trusting a forwarded header. Behind a proxy, users list the public name in `ALLOWED_HOSTS`.
2. **Wildcard listen without `ALLOWED_HOSTS` → check off + warning.** Enforcing would break every LAN client by default, since IPs and mDNS names can't be guessed. LAN exposure is already an explicit opt-in.
3. **A missing `Host` header** (HTTP/1.0 tools) is refused like a foreign one; browsers always send it.
4. **e2e:** the dev proxy rewrites `Host` to `127.0.0.1:5000`, so the e2e suite passes through unchanged. Server tests cover the guard with explicit `Host` headers.

## Risks / Trade-offs

- [421 confuses users who browse by LAN IP to a loopback server] → Impossible: a loopback server isn't reachable by LAN IP.
- [A reverse proxy forwarding a public `Host`] → Gets `421` until the name is listed in `ALLOWED_HOSTS`; the README says so.
