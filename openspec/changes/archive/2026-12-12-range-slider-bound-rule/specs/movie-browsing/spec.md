## MODIFIED Requirements

### Requirement: Range controls keep bounds the user didn't change
Adjusting one end of a range filter SHALL NOT change the other end. A bound set more precisely than the control's step (for example by a drill-down) SHALL be kept exactly until the user moves that end.

#### Scenario: Rating drill-down, then lower handle moved
- **WHEN** the user drills down into the "2–4" rating bucket (vote range 2–3.999) and then moves the lower Vote Average handle to 2.5
- **THEN** the vote filter is 2.5–3.999, and movies rated exactly 4.0 are still not listed

#### Scenario: Handles dragged past each other
- **WHEN** the vote filter is 2–3.999 and the user drags the lower handle past the upper one, to 5.0
- **THEN** the filter becomes 3.999–5.0: the bound the user didn't move keeps its exact value

#### Scenario: Revenue bound on the order-of-magnitude track
- **WHEN** the revenue filter has an exact lower bound from a drill-down and the user moves only the upper handle on the order-of-magnitude revenue track
- **THEN** the lower bound keeps its exact dollar value, and the upper bound is the dollar amount of the new handle position
