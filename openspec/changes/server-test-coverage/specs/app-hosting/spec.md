## ADDED Requirements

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
