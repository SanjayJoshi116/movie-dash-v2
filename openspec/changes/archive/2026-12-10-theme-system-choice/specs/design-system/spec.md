## ADDED Requirements

### Requirement: The pre-paint theme rule matches the application's
The theme chosen before the application loads (to paint the page in the right colours) and the theme the application then applies SHALL come from the same rule: a saved light or dark choice wins, else the operating system's preference, else dark. An automated check SHALL run the pre-paint script for every combination of saved value (light, dark, none, unrecognised, storage blocked) and operating-system preference (dark, light, unavailable), and SHALL fail when the script picks a different theme than the application's rule.

#### Scenario: Script drifts from the app
- **WHEN** the pre-paint script is changed to default to light when nothing is saved and the OS preference is unavailable
- **THEN** the automated check fails, naming that combination

#### Scenario: Storage blocked
- **WHEN** reading storage throws and the OS prefers light
- **THEN** both the pre-paint script and the application pick light
