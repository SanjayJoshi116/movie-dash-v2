# server-exposure Specification

## Purpose

Keeps the development web server and the API server reachable only from the local machine by default, so nobody on a shared network can read or change the user's catalogue.

## Requirements

### Requirement: Servers are local-only by default
The web dev server and the API server SHALL accept connections only from the local machine unless network access is explicitly enabled. The API server SHALL accept a configured listen address for deployments that need external access.

#### Scenario: Default dev start
- **WHEN** the developer runs the dev command without extra configuration
- **THEN** another device on the same network can reach neither the app nor the `/api` routes, on either port

#### Scenario: App still works locally
- **WHEN** the developer runs the dev command and opens the app on the same machine
- **THEN** the app loads and its `/api` requests succeed through the dev proxy

#### Scenario: LAN opt-in for the web app
- **WHEN** the developer starts dev with LAN access enabled
- **THEN** a phone on the same network can load the app by the machine's LAN address, while the API port itself stays local-only

#### Scenario: Deployment listen address
- **WHEN** the API server is started with an explicit listen address
- **THEN** it accepts connections on that address

### Requirement: Requests for unknown host names are refused
The API server SHALL refuse with `421` any request whose `Host` header names a host outside its allowed set: the local names (`localhost`, `127.0.0.1`, `[::1]`) on any port, its specific listen address, and any configured extra hosts. When it listens on all interfaces and no extra hosts are configured, it SHALL skip this check and log a startup warning recommending configuring them.

#### Scenario: DNS-rebinding request
- **WHEN** a page served from `attacker.example` rebinds that name to `127.0.0.1` and sends a delete to the local server
- **THEN** the server responds `421` because `attacker.example` is not an allowed host, and nothing is deleted

#### Scenario: Local use unaffected
- **WHEN** the app is opened at `http://localhost:5000` or through the dev proxy
- **THEN** every request passes the host check

#### Scenario: LAN deployment with configured hosts
- **WHEN** the server listens on all interfaces with extra hosts `192.168.1.20,media-pc`
- **THEN** requests to `http://media-pc:5000` pass and requests naming any other host get `421`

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
