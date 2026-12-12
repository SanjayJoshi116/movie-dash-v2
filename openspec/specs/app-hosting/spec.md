# app-hosting Specification

## Purpose

Defines how the built application is served in production: one process serving the single-page app and the API, its routing fallback, asset caching, security headers, and per-client rate limiting behind a reverse proxy. Which network interfaces the servers listen on is covered by server-exposure.

## Requirements

### Requirement: Production server serves the complete application
In production mode, a single server process SHALL serve both the built web application and the `/api` endpoints from the same origin.

#### Scenario: Open the root URL
- **WHEN** a user opens the production server's root URL in a browser
- **THEN** the Dashboard loads and shows catalogue data

#### Scenario: Deep link to a client route
- **WHEN** a user opens `/movies` or `/stats?tab=people` directly, or reloads on it
- **THEN** the application loads on that route instead of a 404 or raw JSON

#### Scenario: Unknown API path
- **WHEN** a request is made to an `/api/...` path that doesn't exist
- **THEN** the response is a JSON `404`, not the application's HTML

### Requirement: Static asset caching
The production server SHALL let browsers cache content-hashed build assets long-term. It SHALL require revalidation of the HTML entry document, so a new deployment takes effect on the next load.

#### Scenario: Redeploy
- **WHEN** a new build is deployed and a returning user reloads the page
- **THEN** the user receives the new application version

### Requirement: Security headers permit the application's own resources
The production server SHALL send a Content-Security-Policy that blocks unexpected origins. The policy SHALL still allow every resource the application needs, including movie poster images from TMDB.

#### Scenario: Posters load in production
- **WHEN** the Movies page grid is shown in production
- **THEN** TMDB poster images render, and the browser console shows no CSP violations

### Requirement: Rate limiting identifies clients behind a proxy
When the server is configured as running behind a trusted reverse proxy, rate limiting SHALL be applied per original client, not per proxy.

#### Scenario: Two clients behind one proxy
- **WHEN** proxy trust is configured and two different clients send requests through the same proxy
- **THEN** each client's requests count against its own limit

### Requirement: API responses are compressed for clients that accept it
Responses larger than a small threshold SHALL be compressed when the client says it accepts gzip,
and SHALL say that the response varies by the accepted encoding. A client that doesn't accept
compression SHALL get the plain response.

#### Scenario: Large catalogue list
- **WHEN** a client that accepts gzip lists a catalogue whose JSON is larger than 1 kB
- **THEN** the response is gzip-encoded, marked as varying by accepted encoding, and decodes to the same list

#### Scenario: Client without compression
- **WHEN** a client that sends no accepted encoding lists the same catalogue
- **THEN** the response is not compressed

### Requirement: Rate-limit state is reported in standard headers
Every API response subject to the rate limit SHALL report the limit, the requests remaining in the
current window and when the window resets, in the standard rate-limit headers, and SHALL NOT send
the legacy `X-RateLimit-*` headers.

#### Scenario: Remaining count goes down
- **WHEN** a client sends two API requests in one window
- **THEN** both responses carry the limit and reset headers, and the second reports one fewer remaining request than the first

#### Scenario: No legacy headers
- **WHEN** any API response is sent
- **THEN** it carries no `X-RateLimit-` header
