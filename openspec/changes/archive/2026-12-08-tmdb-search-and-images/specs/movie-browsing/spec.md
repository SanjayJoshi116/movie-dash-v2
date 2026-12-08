## ADDED Requirements

### Requirement: Posters load at a size suited to their display
Wherever a TMDB poster is shown, the app SHALL request the smallest TMDB image size that is at least as wide as the displayed width, and SHALL offer a twice-as-wide size for high-density screens. Poster URLs that are not TMDB image URLs with a size segment SHALL be shown unchanged, and the stored catalogue values SHALL NOT change.

#### Scenario: Dashboard thumbnail
- **WHEN** a 48-px-wide poster thumbnail is shown
- **THEN** the image requested is a small TMDB size (not `w500`), with a larger size offered for 2× screens

#### Scenario: Non-TMDB poster
- **WHEN** a movie's `Poster URL` points somewhere other than TMDB's image host
- **THEN** that URL is used as stored
