## ADDED Requirements

### Requirement: Landing bundle composition is checked
The bundle check SHALL fail when the JavaScript the landing route downloads contains a component used only by the Movies or Stats pages, named by a denylist kept with the check: the entry modules of the table, drawer, modal, slider, segmented control, pop-confirm, message and notification components, and the app's own Movies-only and Stats-only views. Internal helper modules of those components that landing components depend on SHALL NOT fail the check. The check SHALL also fail when one of the named vendor chunks is missing from the build, or when the static imports between chunks form a cycle. A failure SHALL name the offending module and the chunk that contains it.

#### Scenario: Current build
- **WHEN** the bundle check runs on the current production build
- **THEN** the composition checks pass

#### Scenario: Movies-only component pulled onto landing
- **WHEN** a change makes the landing route import the table component
- **THEN** the bundle check fails, naming the table entry module and the landing chunk holding it, even though the landing size is still under 400 kB

#### Scenario: Vendor chunk renamed or removed
- **WHEN** the build no longer emits a chunk named `vendor-antd-shell`
- **THEN** the bundle check fails, naming the missing chunk

#### Scenario: Chunk cycle
- **WHEN** two chunks import each other statically
- **THEN** the bundle check fails, naming the chunks in the cycle

#### Scenario: Listing a chunk's modules
- **WHEN** the check is run with `--list vendor-antd-shell`
- **THEN** it prints the modules bundled into that chunk

### Requirement: Lazy routes have first-visit budgets
For each lazily loaded part (the Movies page, the Stats page and the movie drawer), the bundle check SHALL measure the gzipped JavaScript it adds on first visit, that is its statically imported chunks minus those the landing route already loaded, and SHALL fail when it exceeds its budget: 200 kB for Movies, 60 kB for Stats, 50 kB for the drawer. When run under GitHub Actions, the check SHALL write the landing and per-route sizes to the job summary.

#### Scenario: Within budget
- **WHEN** the bundle check runs on the current build
- **THEN** it prints each lazy part's first-visit size and budget and passes

#### Scenario: Route over budget
- **WHEN** a change makes the Stats page's first-visit JavaScript exceed 60 kB gzipped
- **THEN** the bundle check fails, naming the Stats route, its size and its budget

#### Scenario: CI summary
- **WHEN** the check runs in GitHub Actions
- **THEN** the job summary shows a table of the landing size and each lazy part's size against its budget
