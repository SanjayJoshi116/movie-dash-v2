## ADDED Requirements

### Requirement: Core flows are smoke-tested on mobile WebKit
The end-to-end run SHALL include a mobile WebKit browser project, emulating a phone, that runs a smoke test of the core flows on mocked catalogue data: the Dashboard renders, the bottom navigation reaches Movies, a search narrows the list, a movie's details open, the filters drawer opens and applies a filter, a Stats tab switch shows that tab, and the theme toggle switches theme. The rest of the suite SHALL keep running on Chromium only. CI SHALL run this project.

#### Scenario: Smoke run
- **WHEN** `npm run test:e2e` runs
- **THEN** the mobile WebKit project runs the smoke test and the Chromium project runs the full suite, and both must pass

#### Scenario: WebKit-only breakage
- **WHEN** a change breaks the bottom navigation on WebKit only
- **THEN** the mobile WebKit smoke test fails while the Chromium suite passes
