## ADDED Requirements

### Requirement: Add Movie outcomes are announced
Every input in the Add Movie dialog SHALL have an accessible name that doesn't depend on its placeholder, and an error shown by the dialog SHALL be referenced by its inputs' descriptions. The dialog SHALL announce, through a status region that stays mounted, the number of results after each search ("12 results", "No results") and the title of each film once its import succeeds ("Imported The Matrix").

#### Scenario: Search announced
- **WHEN** a screen reader user searches and 12 results arrive
- **THEN** "12 results" is announced without moving focus

#### Scenario: Import announced
- **WHEN** the user imports "The Matrix"
- **THEN** "Imported The Matrix" is announced and focus stays in the results list
