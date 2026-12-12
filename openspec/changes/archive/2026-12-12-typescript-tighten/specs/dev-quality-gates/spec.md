## ADDED Requirements

### Requirement: Compiler settings catch more mistakes
The TypeScript projects SHALL target a current language level (the app and tests ES2022, the server ES2023), SHALL require an explicit marker on class members that override a base member, SHALL keep type-only imports distinct in the browser and test code, and SHALL make the server code check array and record reads for missing entries.

#### Scenario: Override without its marker
- **WHEN** a class component method that overrides a base method lacks the override marker
- **THEN** the type-check fails

#### Scenario: Unchecked read in server code
- **WHEN** server code passes an array element on without handling a missing entry
- **THEN** the server type-check fails

#### Scenario: A setting is dropped
- **WHEN** one of these compiler settings is removed from its project
- **THEN** the configuration check fails and names the project and the setting

### Requirement: The server build includes its files without a hand-kept list
Every TypeScript file of the server, outside its tests and build output, SHALL be type-checked and built without being listed by name.

#### Scenario: New server module
- **WHEN** a developer adds a new TypeScript file to the server folder or its routes folder
- **THEN** it is type-checked and built without editing the server's compiler configuration
