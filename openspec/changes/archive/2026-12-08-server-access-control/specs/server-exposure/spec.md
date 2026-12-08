## ADDED Requirements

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
