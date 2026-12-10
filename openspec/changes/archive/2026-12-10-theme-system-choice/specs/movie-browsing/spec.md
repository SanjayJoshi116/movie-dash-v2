## MODIFIED Requirements

### Requirement: Preferences degrade gracefully without storage
The application SHALL load and work normally when browser storage is unavailable. Theme and filter preferences then simply aren't remembered. The theme control SHALL offer three settings: follow the system, light and dark. The theme SHALL be saved only when the user chooses light or dark with the theme control; choosing to follow the system SHALL remove the saved choice. While no choice is saved, the theme SHALL follow the operating system's colour-scheme preference, including changes made while the application is open. The theme control's accessible name SHALL state the current setting and what activating it does. A theme change made in one tab SHALL apply to the application's other open tabs without a reload. The saved theme SHALL be stored under a key specific to this application, so other applications served from the same origin neither read nor change it.

#### Scenario: Storage blocked
- **WHEN** the browser blocks site storage
- **THEN** the application loads, the theme control works for the session, and no error is shown

#### Scenario: First visit on a light-mode system
- **WHEN** a first-time visitor's operating system prefers a light colour scheme
- **THEN** the application opens in light theme

#### Scenario: OS preference changes before any choice
- **WHEN** a visitor who has never used the theme control switches their operating system from dark to light, with the application open or before a later visit
- **THEN** the application shows the light theme

#### Scenario: User choice wins over the OS
- **WHEN** the user has chosen dark theme with the control and the operating system later switches to light
- **THEN** the application stays in dark theme, including after a reload

#### Scenario: Back to following the system
- **WHEN** on a dark-mode system the user activates the theme control three times (light, then dark, then follow the system), and the operating system later switches to light
- **THEN** no theme is saved and the application shows the light theme, including after a reload

#### Scenario: Control names its setting
- **WHEN** the theme follows a dark-mode system
- **THEN** the theme control's name says it follows the system and that activating it switches to light mode

#### Scenario: Another open tab
- **WHEN** the application is open in two tabs and the user switches to light theme in one
- **THEN** the other tab shows the light theme without a reload

#### Scenario: Another app on the same origin
- **WHEN** another application served from the same origin stores its own theme setting
- **THEN** this application's theme is unaffected
