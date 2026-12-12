## ADDED Requirements

### Requirement: Server tests don't depend on the template
The server tests SHALL build every catalogue fixture in code. The committed template file SHALL be read by the tests only to check its header against the application's new-file header.

#### Scenario: Editing a template row
- **WHEN** a sample row's values in the committed template change
- **THEN** the server tests' outcomes don't change

### Requirement: End-to-end runs make no poster requests to the network
During an end-to-end run, every request to the TMDB image host SHALL be answered locally with a stub image unless the test routes it itself.

#### Scenario: Catalogue with TMDB poster URLs
- **WHEN** an e2e test shows rows whose `Poster URL` points at the TMDB image host
- **THEN** the images load from the local stub and no request reaches the network
