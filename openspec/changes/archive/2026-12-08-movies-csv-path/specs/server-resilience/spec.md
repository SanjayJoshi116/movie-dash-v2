## MODIFIED Requirements

### Requirement: Startup configuration errors are reported clearly
The system SHALL stop with a one-line explanatory message and a non-zero exit code when its port is already in use, the configured port is not a valid port number, proxy trust is configured as "trust every proxy" (which would let any client choose the address used for rate limiting), or the configured catalogue file path names a directory or a file whose parent folder does not exist. It SHALL log, without stopping, when an environment file exists but cannot be read. A missing environment file SHALL produce no message.

#### Scenario: Port already in use
- **WHEN** the server starts and its port is held by another process
- **THEN** it prints a message naming the port and exits with a non-zero code

#### Scenario: Invalid port
- **WHEN** the configured port is `abc`, `5000abc`, `0`, or `70000`
- **THEN** the server prints a message naming the invalid value and exits with a non-zero code, without listening

#### Scenario: Unreadable environment file
- **WHEN** an environment file exists but reading it fails
- **THEN** the server logs that it could not be read and keeps starting

#### Scenario: Proxy trust set to true
- **WHEN** `TRUST_PROXY` is `true` (any letter case)
- **THEN** the server prints a message recommending a hop count such as `1` or an address list, and exits with a non-zero code without listening

#### Scenario: Catalogue path is a directory
- **WHEN** `MOVIES_CSV` names an existing directory
- **THEN** the server prints a message naming the path and saying it must be a file, and exits with a non-zero code without listening

#### Scenario: Catalogue folder missing
- **WHEN** `MOVIES_CSV` names a file inside a folder that does not exist
- **THEN** the server prints a message naming the missing folder and exits with a non-zero code without listening
