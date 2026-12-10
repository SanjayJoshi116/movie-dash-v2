## MODIFIED Requirements

### Requirement: Load failures explain the cause
When the catalogue fails to load, the error shown SHALL include the reason the server gave, if it gave one, instead of only a generic status-code message. When the catalogue server could not be reached (no response, a gateway error from a proxy, or a server error with no error text), the error SHALL say that the catalogue server can't be reached and name the commands that start it, on the first-load error and on a failed background refresh alike. On the first load, if the server could not be reached or reports that the catalogue is still loading, the app SHALL keep showing the loading placeholder and retry automatically with increasing delays, for about 7 seconds in all, before showing an error. A failure that carries the server's error text SHALL be shown at once, without retrying.

#### Scenario: Server reports a reason
- **WHEN** the first catalogue request fails with a response body whose error is "Catalogue file could not be loaded; see server log"
- **THEN** the load error shows that text

#### Scenario: Server still loading
- **WHEN** the first catalogue request returns 503 and the next request succeeds
- **THEN** the page shows the catalogue without displaying an error

#### Scenario: Server starts a moment after the page
- **WHEN** the first catalogue requests fail with a 502 and an empty body for about two seconds, and a later request succeeds
- **THEN** the page shows the catalogue without displaying an error

#### Scenario: Server not running
- **WHEN** every catalogue request fails with a 502 and an empty body
- **THEN** after the retries the load error says the catalogue server can't be reached and names `npm run dev` and `npm start`, not a status-code message

#### Scenario: Server stops after the first load
- **WHEN** the catalogue has loaded, the server then stops, and the user adds or deletes a movie
- **THEN** the top bar's refresh-failure hint says the catalogue server can't be reached, and the last loaded data stays on screen
