## ADDED Requirements

### Requirement: The browser bundle has no general-purpose HTTP client library
The web app SHALL make its API requests with the browser's built-in request facility, and the built JavaScript SHALL NOT contain a general-purpose HTTP client library. Request failures SHALL be told apart the same way as before: no answer from the server, a gateway error, the server still loading, the server's own error text, a cancelled request, and an answer that isn't the expected data. The bundle check SHALL fail when such a library appears in any built chunk.

#### Scenario: HTTP client library back in the bundle
- **WHEN** a client file imports a general-purpose HTTP client library and the app is built
- **THEN** the bundle check fails and names the library and the chunk that contains it

#### Scenario: Load failures read the same as before
- **WHEN** the catalogue request gets no answer, a 502 with an empty body, a 503 with the server's text, or a 200 that isn't a list
- **THEN** the app reports the server as unreachable, the server's loading text, and an unexpected response, exactly as before; a cancelled request is not reported at all
