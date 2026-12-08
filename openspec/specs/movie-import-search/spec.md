# movie-import-search Specification

## Purpose

Defines how Add Movie finds films to import from TMDB: by title, by a person who acted in or directed them, and how the user picks the right person when a name is ambiguous.

## Requirements

### Requirement: Person searches offer the matching people
A person search SHALL return up to 5 matching people, each with an id, name, known-for titles, department and profile image URL when TMDB has one, together with the films of the selected person. The selected person SHALL be the one named by `personId` when the request gives one, and the first match otherwise. The existing `actor` parameter SHALL keep working as the person query.

#### Scenario: Ambiguous name
- **WHEN** the user searches the person "Chris" and TMDB matches several people
- **THEN** the response lists up to 5 people and the films of the first

#### Scenario: Choosing another person
- **WHEN** the user picks the second listed person
- **THEN** the results show that person's films and the people list is unchanged

#### Scenario: No match
- **WHEN** no person matches
- **THEN** the response has empty `people` and empty `results`

### Requirement: Films can be found by director
A person search SHALL accept a role of cast (default) or director. For director it SHALL list the films where the person is credited with the job Director, each film once, ranked by popularity and narrowed by the title text and release year when given, like cast searches.

#### Scenario: Director search
- **WHEN** the user searches person "Greta Gerwig" with role Director
- **THEN** the results are films she directed, not films she acted in

### Requirement: Add Movie lets the user pick the person and role
The Add Movie dialog SHALL let the user choose Actor or Director for the person field. After a person search, it SHALL say whose films are shown and offer the other matching people as choices that re-run the search for that person.

#### Scenario: Switching person in the dialog
- **WHEN** the dialog shows "Showing films for Chris Evans" and the user picks "Chris Pratt"
- **THEN** the results update to Chris Pratt's films and "Showing films for Chris Pratt" is announced
