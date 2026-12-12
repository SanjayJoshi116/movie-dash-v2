## ADDED Requirements

### Requirement: One command runs the static checks
A single command SHALL run lint, every type-check and the spec and review-tracker checks in that order, stopping at the first failure, and SHALL NOT run test suites.

#### Scenario: Lint error before a push
- **WHEN** a developer runs the static-check command with a lint error in the tree
- **THEN** it fails at the lint step and runs none of the later checks

### Requirement: Stopping the dev command stops both servers
The development command SHALL run the web and API servers as one unit: when the developer stops it (including by closing its terminal), when either server exits, or when the API server never starts listening, both servers and every process they started SHALL stop, leaving their ports free. A stop by the developer SHALL give the servers time to finish work in progress, such as queued catalogue writes, before forcing them.

#### Scenario: Ctrl+C
- **WHEN** the developer presses Ctrl+C in the terminal running the development command
- **THEN** both servers and their child processes stop and ports 3000 and 5000 are free

#### Scenario: One server fails to start
- **WHEN** the API server exits during start-up
- **THEN** the web server is stopped too and the command exits with a failure, the API's error still on screen

## MODIFIED Requirements

### Requirement: The dev server refuses a busy port
The web dev server SHALL exit with an error when its port is already in use, rather than starting on a different port. The development command SHALL check both of its ports before starting either server and, when one is held, SHALL name the process holding it and start nothing.

#### Scenario: Port 3000 taken
- **WHEN** `npm run dev` starts while another process holds port 3000
- **THEN** it reports port 3000 as in use, names the process holding it, and starts neither server
