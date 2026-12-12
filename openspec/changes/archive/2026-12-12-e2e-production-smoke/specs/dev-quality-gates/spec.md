## ADDED Requirements

### Requirement: The built app is smoke-tested in a browser under its production headers
The end-to-end run SHALL include a small set of browser tests against the production build served
by the application's own server, with its Content-Security-Policy and static hosting, on the same
throwaway catalogue as the other end-to-end tests. These tests SHALL fail on any Content-Security-
Policy violation the page reports. They SHALL run on every CI run; locally, when no build exists,
they SHALL be skipped with a message saying how to build.

#### Scenario: Reloading a deep address
- **WHEN** the built app is open at a Stats tab or a filtered Movies address and the page is reloaded
- **THEN** the app loads again at that address, with the same tab or filters

#### Scenario: A movie opened from its address
- **WHEN** the built app is opened at a Movies address that names a movie
- **THEN** that movie's details drawer is shown

#### Scenario: Lazy parts of the built app
- **WHEN** the user opens a Stats tab, a movie's details and the Add Movie dialog in the built app
- **THEN** each loads and no policy violation is reported

#### Scenario: A blocked resource
- **WHEN** a change makes the built app load something its Content-Security-Policy doesn't allow
- **THEN** the production smoke test fails, naming the violated directive and the blocked address

#### Scenario: No build locally
- **WHEN** the end-to-end run starts locally without a production build
- **THEN** the production smoke tests are skipped with a message to run the build first, and the other tests run as usual
