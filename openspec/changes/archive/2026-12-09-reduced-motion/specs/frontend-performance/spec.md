## MODIFIED Requirements

### Requirement: Hover feedback is preserved
Stat cards and movie grid cards SHALL keep a visible lift-on-hover effect. When reduced motion is requested, the cards SHALL NOT move or scale on hover; they SHALL keep a non-motion hover cue (their border or shadow change).

#### Scenario: Hover a movie card
- **WHEN** the user hovers over a movie card in the grid
- **THEN** the card rises slightly and scales up smoothly, then returns when the pointer leaves

#### Scenario: Hover with reduced motion
- **WHEN** reduced motion is requested and the user hovers over a movie card
- **THEN** the card does not move or scale, and its border or shadow still shows the hover
