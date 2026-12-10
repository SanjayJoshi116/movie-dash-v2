## ADDED Requirements

### Requirement: Revenue range is spread by order of magnitude
When the catalogue's highest box office revenue is at least ten times the larger of $1M and its lowest revenue, the revenue range control SHALL space its track by order of magnitude, so that equal distances along the track multiply the amount by the same factor. Amounts at or below $1M SHALL sit at the left end. The left and right ends SHALL stand for exactly the catalogue's lowest and highest revenue. A bound the user moves SHALL be rounded to two significant figures (more only where two would give neighbouring track positions the same amount) and kept within the catalogue's span; a bound the user doesn't move SHALL keep its exact value. Chips and the address SHALL show the dollar amounts. Otherwise the control SHALL stay evenly spaced in dollars. Each handle SHALL expose its current amount in dollars to assistive technology.

#### Scenario: Aim at a mid-budget band
- **WHEN** the catalogue's revenue runs from $10 to $2.9B
- **THEN** the $10M–$100M band takes up about 29 % of the revenue track (one of about 3.5 orders of magnitude above $1M), not about 3 %

#### Scenario: Ends are the data's span
- **WHEN** the user moves the lower handle all the way left
- **THEN** the revenue filter is removed, as no bound narrows the data

#### Scenario: Screen reader hears dollars
- **WHEN** a screen-reader user focuses the lower revenue handle
- **THEN** its value is announced as a dollar amount such as "$1.0M"

### Requirement: The Movies view and page size are remembered
The Movies page SHALL remember, in this browser, the view (table or grid) and each view's page size the user last chose, and use them on later visits, including after the browser is restarted. A choice SHALL be saved only when the user makes it; until the user has chosen a view, phone-width screens SHALL open the grid and wider screens the table. A saved value that is no longer offered SHALL be ignored. When browser storage is blocked, the page SHALL work as if nothing were saved.

#### Scenario: Grid chosen on desktop
- **WHEN** the user switches the Movies page to Grid, goes to the Dashboard, and comes back the next day
- **THEN** the Movies page opens in Grid

#### Scenario: Page size kept
- **WHEN** the user sets the table to 50 rows per page and reloads the page
- **THEN** the table shows 50 rows per page

#### Scenario: No choice yet on a phone
- **WHEN** a user who never changed the view opens the Movies page on a phone-width screen
- **THEN** the grid is shown

#### Scenario: Storage blocked
- **WHEN** browser storage is blocked and the user switches to Grid
- **THEN** the grid is shown and no error appears

## MODIFIED Requirements

### Requirement: Range controls step usefully by keyboard
Each keyboard step on a range filter control SHALL move the value by a meaningful amount for that field. For box office revenue on an order-of-magnitude track a step SHALL multiply or divide the amount by roughly the same factor everywhere on the track (about one hundredth of the track), rounded to a readable amount; on an evenly spaced revenue track a step SHALL be roughly one hundredth of the slider's span, rounded to a readable amount.

#### Scenario: Revenue by keyboard
- **WHEN** the revenue span is $1M–$2.8B and a keyboard user presses Right Arrow on the lower handle
- **THEN** the lower bound moves by a small proportion, to about $1.1M, not by $1 and not by tens of millions of dollars

#### Scenario: Revenue by keyboard near the top
- **WHEN** the revenue span is $1M–$2.8B and a keyboard user presses Left Arrow on the upper handle
- **THEN** the upper bound moves down by a similar proportion, to about $2.6B
