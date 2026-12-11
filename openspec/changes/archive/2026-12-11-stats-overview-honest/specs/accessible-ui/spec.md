## MODIFIED Requirements

### Requirement: Motion follows the reduced-motion preference
When the operating system or browser asks for reduced motion, the app SHALL NOT animate: drawers, modals, dropdowns and tooltips SHALL appear and disappear without transition, charts SHALL draw in their final state, and cards SHALL NOT move on hover. Summary numbers SHALL show their final values on first paint whether or not reduced motion is requested. The app SHALL follow a change to the preference while it is open, without a reload. Loading indicators that show ongoing activity MAY keep moving. Without the preference, motion SHALL be as before.

#### Scenario: Opening a drawer with reduced motion
- **WHEN** reduced motion is requested and the user opens a movie's details drawer
- **THEN** the drawer is fully shown at once, with no running transition

#### Scenario: Stats Overview numbers
- **WHEN** the user opens Stats Overview, with or without reduced motion
- **THEN** each stat card shows its final value on first paint

#### Scenario: Scope change
- **WHEN** the user narrows the Stats year range
- **THEN** the Overview numbers change straight to their new values without counting from zero

#### Scenario: Charts
- **WHEN** reduced motion is requested and a chart is drawn or its data changes
- **THEN** the chart appears in its final state without animating

#### Scenario: Preference changed while open
- **WHEN** the app is open with motion and the user turns on reduced motion in the OS
- **THEN** the next drawer, modal or hover has no motion, without reloading the page

#### Scenario: No preference
- **WHEN** no reduced-motion preference is set
- **THEN** drawers, charts and the hover lift animate as before
