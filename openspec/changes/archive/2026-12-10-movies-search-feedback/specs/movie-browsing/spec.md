## ADDED Requirements

### Requirement: Search matches every word
The Movies search SHALL split its text into words at whitespace and list a movie only when every word is found in at least one of the movie's searchable fields; different words MAY be found in different fields. Each word SHALL match as part of a longer word, ignoring case and accents. Text between a pair of double quotes SHALL count as one word, spaces included, and SHALL be found within a single field. A double quote without a partner SHALL be ignored. Search text with no words (blank, only spaces or only quotes) SHALL count as no search.

#### Scenario: Director and year
- **WHEN** the catalogue has "Inception" (director Christopher Nolan, released 2010) and the user searches "nolan 2010"
- **THEN** Inception is listed, and Nolan films from other years are not

#### Scenario: Words in any order
- **WHEN** the user searches "2010 nolan"
- **THEN** the same movies are listed as for "nolan 2010"

#### Scenario: Partial words
- **WHEN** the user searches "nol incep"
- **THEN** Inception is listed

#### Scenario: Quoted phrase
- **WHEN** the catalogue has "Star Wars" and a film whose title contains "Star" with "Wars" only in another field, and the user searches `"star wars"`
- **THEN** only the films with "star wars" inside one field are listed

#### Scenario: Unpaired quote
- **WHEN** the user searches `"nolan 2010`
- **THEN** the same movies are listed as for "nolan 2010"

### Requirement: The result count is shown and announced
The Movies page SHALL show how many movies the current search and filters list, as "<shown> of <total> movies" while a search or filter is active and "<total> movies" otherwise, with thousands separated. The count SHALL follow the search as it applies (after typing pauses), not each keystroke. The count SHALL be in a region that stays on the page and that assistive technology announces politely when its text changes. The Filters drawer's confirming button SHALL name the current count ("Show 42 movies", "Show 1 movie").

#### Scenario: Genre filter applied
- **WHEN** the catalogue has 1,989 movies, 412 of them dramas, and the user filters by genre Drama
- **THEN** the page shows "412 of 1,989 movies"

#### Scenario: No filters
- **WHEN** no search or filter is active and the catalogue has 1,989 movies
- **THEN** the page shows "1,989 movies"

#### Scenario: Count while the drawer is open
- **WHEN** the user picks a year range in the Filters drawer that leaves 42 movies
- **THEN** the drawer's button reads "Show 42 movies" before the drawer is closed

#### Scenario: Announced to screen readers
- **WHEN** a screen-reader user types a search and pauses
- **THEN** the new count is announced without moving focus from the search box
