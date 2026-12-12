# frontend-performance Specification

## Purpose

Sets load-size budgets for the production web build, so the landing page stays fast to load as features are added, and requires those budgets to be enforced automatically on every build in CI.
## Requirements
### Requirement: Landing page JavaScript stays within budget
The JavaScript a browser must download to render the Dashboard (the landing route), measured gzipped across the entry chunk and everything it statically imports, SHALL NOT exceed 400 kB. The size SHALL be measured at the same gzip compression level the production server uses when sending it.

#### Scenario: Budget check on a compliant build
- **WHEN** the production build is created and the bundle budget check runs
- **THEN** it reports the landing page's initial JavaScript size and passes when the size is 400 kB gzipped or less

#### Scenario: Regression detected
- **WHEN** a change pushes the landing page's initial JavaScript over 400 kB gzipped
- **THEN** the budget check fails, names the chunks involved, and CI fails

#### Scenario: Measured as served
- **WHEN** the budget check measures a chunk
- **THEN** its gzipped size matches what the production server sends for that chunk

### Requirement: No oversized chunks
No JavaScript chunk in the production build SHALL exceed 500 kB minified.

#### Scenario: Build output
- **WHEN** the production build completes
- **THEN** no chunk is over 500 kB minified, and the build prints no chunk-size warning

### Requirement: Page-specific code loads only when needed
Code needed only by the Movies or Stats pages SHALL NOT be part of the landing page's initial download.

#### Scenario: Dashboard first load
- **WHEN** a user opens the Dashboard in a fresh browser session
- **THEN** the table, drawer, slider and modal components used only by Movies and Stats are not downloaded until the user navigates to those pages (or, for the drawer, until a movie is opened). Components the landing page's own components depend on internally, such as tabs inside cards, may still be downloaded

### Requirement: Hover feedback is preserved
Stat cards and movie grid cards SHALL keep a visible lift-on-hover effect. When reduced motion is requested, the cards SHALL NOT move or scale on hover; they SHALL keep a non-motion hover cue (their border or shadow change).

#### Scenario: Hover a movie card
- **WHEN** the user hovers over a movie card in the grid
- **THEN** the card rises slightly and scales up smoothly, then returns when the pointer leaves

#### Scenario: Hover with reduced motion
- **WHEN** reduced motion is requested and the user hovers over a movie card
- **THEN** the card does not move or scale, and its border or shadow still shows the hover

### Requirement: Charts don't update on unrelated re-renders
A chart SHALL NOT be updated when its parent re-renders without changing the chart's data, theme or the presence of its click handler or value formatter. This holds whether or not the parent passes new function instances on each render.

#### Scenario: Animated counters next to charts
- **WHEN** the Stats Overview tab's metric counters animate after the page loads
- **THEN** the "Movies by Language" and "Movies Released per Year" charts are not updated on each counter tick

#### Scenario: Handler changes still take effect
- **WHEN** a parent passes a new click handler that drills down to different filters
- **THEN** the next click on the chart uses the new handler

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

### Requirement: The browser bundle has no general-purpose HTTP client library
The web app SHALL make its API requests with the browser's built-in request facility, and the built JavaScript SHALL NOT contain a general-purpose HTTP client library. Request failures SHALL be told apart the same way as before: no answer from the server, a gateway error, the server still loading, the server's own error text, a cancelled request, and an answer that isn't the expected data. The bundle check SHALL fail when such a library appears in any built chunk.

#### Scenario: HTTP client library back in the bundle
- **WHEN** a client file imports a general-purpose HTTP client library and the app is built
- **THEN** the bundle check fails and names the library and the chunk that contains it

#### Scenario: Load failures read the same as before
- **WHEN** the catalogue request gets no answer, a 502 with an empty body, a 503 with the server's text, or a 200 that isn't a list
- **THEN** the app reports the server as unreachable, the server's loading text, and an unexpected response, exactly as before; a cancelled request is not reported at all
