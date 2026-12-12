## ADDED Requirements

### Requirement: CI runs pinned action code and proposes updates
Every action a CI workflow uses SHALL be referenced by a full commit SHA, with its release tag noted beside it. An automated update service SHALL propose npm and action updates weekly, grouping minor and patch updates.

#### Scenario: Action referenced by a tag
- **WHEN** a workflow step uses an action by a tag or branch name instead of a commit SHA
- **THEN** the CI configuration check fails and names the step

#### Scenario: Weekly updates are configured
- **WHEN** the repository's update configuration is read
- **THEN** it schedules weekly npm and GitHub Actions updates with minor and patch updates grouped

### Requirement: CI runs are bounded
Every CI job SHALL have a time limit. A newer push to the same pull request SHALL cancel that pull request's running CI run; runs for the main branch SHALL NOT be cancelled.

#### Scenario: Job without a time limit
- **WHEN** a CI job has no time limit
- **THEN** the CI configuration check fails and names the job

#### Scenario: Superseded pull-request run
- **WHEN** a pull request receives a new push while its previous CI run is still going
- **THEN** the previous run is cancelled, while a run for a push to main always finishes

### Requirement: Local and CI use one Node version
The Node version SHALL be pinned in one file that CI reads; the package SHALL require at least that version, and installing with an older Node SHALL fail.

#### Scenario: CI Node version
- **WHEN** a CI job sets up Node
- **THEN** it takes the version from the pin file, not a version written in the workflow

#### Scenario: Too old Node at install
- **WHEN** a contributor runs `npm install` with a Node older than the pinned version
- **THEN** the install fails and names the required version
