## ADDED Requirements

### Requirement: Cross-origin browser access is limited to the configured client origin
The API SHALL tell browsers that only the configured client origin (the development web server's
address by default) may read its responses. It SHALL NOT allow every origin, and SHALL NOT echo back
whichever origin a request claims.

#### Scenario: The configured client
- **WHEN** a browser page on the configured client origin requests `/api/movies`
- **THEN** the response allows that origin to read it

#### Scenario: Another site
- **WHEN** a page on another origin requests `/api/movies`
- **THEN** the response names only the configured client origin, so the browser refuses the other page access

#### Scenario: Never a wildcard
- **WHEN** any API request is answered
- **THEN** the allowed-origin header is never `*`
