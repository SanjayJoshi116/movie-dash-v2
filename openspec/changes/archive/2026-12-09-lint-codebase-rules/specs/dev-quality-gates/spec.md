## ADDED Requirements

### Requirement: Lint enforces the documented code rules
`npm run lint` SHALL fail, with a message giving the rule's reason, when:
- application code imports the deprecated antd list component;
- application code passes drill-down preset filters in navigation state anywhere but the drill-down context;
- application code uses React's lazy loader directly instead of the retrying wrapper;
- application code splits a value on a comma (as a string or a pattern), or on a separator lint can't read (a variable or expression), outside the shared name-splitting helper;
- server code (not its tests) checks for axios errors outside the TMDB client, calls the global `fetch`, or passes a bare error object to a console or logger call, directly or as a branch of a conditional or logical argument;
- an end-to-end spec uses an `nth-child` selector or an antd class name that antd 6 renamed;
- a stylesheet under `src/` contains a `@media` rule.

The exempt files (the drill-down context, the retrying wrapper, the name-splitting helper, the TMDB client) SHALL still lint clean. Each rule SHALL have a test showing it fires on a violating sample and stays quiet on a compliant one.

#### Scenario: Current code base
- **WHEN** `npm run lint` runs on the current code
- **THEN** it passes

#### Scenario: Direct lazy import
- **WHEN** a page module calls `React.lazy(() => import('./X'))`
- **THEN** `npm run lint` fails, telling the author to use the retrying wrapper

#### Scenario: Bare error logged on the server
- **WHEN** a server route calls `logger.error('failed', err)`
- **THEN** `npm run lint` fails, telling the author to log `describeError(err)`

#### Scenario: Error object as a conditional branch
- **WHEN** a server route calls `console.error(err instanceof Error ? err.message : err)`
- **THEN** `npm run lint` fails, telling the author to log `describeError(err)`

#### Scenario: Comma pattern split
- **WHEN** a page module calls `value.split(/,s*/)`
- **THEN** `npm run lint` fails, telling the author to use the name-splitting helper

#### Scenario: Server test uses fetch
- **WHEN** a server test calls the global `fetch` against a test server
- **THEN** lint passes

#### Scenario: Media query added
- **WHEN** `src/index.css` gains an `@media (max-width: 600px)` block
- **THEN** `npm run lint` fails, naming the file and line

#### Scenario: Rule that never fires
- **WHEN** a rule's selector is mistyped so it matches nothing
- **THEN** the lint-rule unit test for that rule fails
