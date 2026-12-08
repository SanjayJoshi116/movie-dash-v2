## ADDED Requirements

### Requirement: Formula escaping is one rule, tested to round-trip
The server's catalogue writes and the browser's CSV export SHALL escape the same set of leading characters against formula injection, taken from a single definition. The escaping rule SHALL be tested to round-trip: un-escaping an escaped value gives back the original.

#### Scenario: Round trip
- **WHEN** the unit tests escape and then un-escape each value in the shared case table
- **THEN** every value comes back unchanged

#### Scenario: One definition
- **WHEN** a leading character is added to the formula rule
- **THEN** both the server's stored rows and the exported CSV escape it, with no second list to update

## REMOVED Requirements

### Requirement: Offline tools use the server's formula rule, checked by tests
**Reason**: The bundled Python scripts are deleted, so there is no second copy of the rule to compare.
**Migration**: The round-trip rule continues as "Formula escaping is one rule, tested to round-trip".
