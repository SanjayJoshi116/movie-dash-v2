## ADDED Requirements

### Requirement: Closing a drawer or dialog returns focus to what opened it
When a details drawer, the Filters drawer or the Add Movie dialog closes, keyboard focus SHALL
return to the control that opened it, provided that control is still on the page, so a keyboard
user continues from where they were.

#### Scenario: Movie details from the table by keyboard
- **WHEN** a keyboard user presses Enter on a movie's name link in the table and then Escape in the details drawer
- **THEN** the drawer closes and focus is on that movie's name link

#### Scenario: Movie details from the grid by keyboard
- **WHEN** a keyboard user presses Enter on a movie's name link in the grid view and then Escape in the details drawer
- **THEN** the drawer closes and focus is on that card's name link

#### Scenario: Add Movie by keyboard
- **WHEN** a keyboard user opens Add Movie, imports a search result with Enter and presses Escape
- **THEN** the status line has announced "Imported <title>", the dialog closes and focus is on the Add Movie button

### Requirement: Removing a filter chip keeps keyboard focus in place
When a filter chip's remove button or "Clear all" is activated, focus SHALL move to the next
chip's remove button, or to the previous one when it was the last chip. When no chip is left,
focus SHALL move to the page's filter control: the Filters button on the Movies page, the Release
Year Range slider on the Stats page. Focus SHALL NOT fall back to the page body.

#### Scenario: Removing a chip among several
- **WHEN** three filters are active and a keyboard user removes the middle chip
- **THEN** focus is on the remove button of the chip that followed it

#### Scenario: Removing the last chip
- **WHEN** a keyboard user removes the only active filter's chip on the Movies page
- **THEN** focus is on the Filters button

#### Scenario: Last scope chip on Stats
- **WHEN** a keyboard user removes the only scope chip on the Stats page
- **THEN** focus is on the Release Year Range slider

#### Scenario: Clear all
- **WHEN** a keyboard user activates "Clear all" on the Movies page
- **THEN** every filter is cleared and focus is on the Filters button
