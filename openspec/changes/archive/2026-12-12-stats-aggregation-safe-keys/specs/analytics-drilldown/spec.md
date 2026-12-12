## ADDED Requirements

### Requirement: Any category name is counted like any other
Charts and figures that count or average movies per category name (genre, language, production
company, production country, director, actor) SHALL treat every name from the catalogue as an
ordinary category, including names that coincide with built-in property names of the platform
(such as `constructor`, `toString` or `__proto__`). Such a name SHALL get a numeric count or
average like any other name, and SHALL NOT be dropped or change another category's figures.

#### Scenario: A genre named like a built-in property
- **WHEN** two movies have the genre `constructor` and one has the genre `Drama`
- **THEN** the genre counts are `constructor: 2` and `Drama: 1`, both numbers

#### Scenario: A name that would re-parent an object
- **WHEN** a movie's production company list contains `__proto__`
- **THEN** `__proto__` appears as a category with a count of 1, and no other category is added or lost

#### Scenario: Averages for such a name
- **WHEN** a director named `toString` has two rated films with votes 6 and 8
- **THEN** that director's average is 7 over 2 films
