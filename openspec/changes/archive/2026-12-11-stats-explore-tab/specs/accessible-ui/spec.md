## ADDED Requirements

### Requirement: The Top 10 list reads as a ranking
The Stats Top 10 list SHALL be an ordered list, so assistive technology announces each entry's position and the list length. Each entry's movie name SHALL be a keyboard-operable control named by the movie, and the entry SHALL show no separator for a missing director or genres.

#### Scenario: Screen reader
- **WHEN** a screen reader reaches the Top 10 list
- **THEN** it announces a list with its number of items, and each item's movie name as a control

#### Scenario: Missing director
- **WHEN** a ranked movie has genres but no director
- **THEN** its detail line shows only the genres, with no leading separator

## MODIFIED Requirements

### Requirement: Top-rated rankings require meaningful vote counts
The "highest rated" and "lowest rated" rankings on the Stats page and the Dashboard's "Top Rated" highlight SHALL include only movies with at least a minimum number of votes, and SHALL apply the same rule. When too few movies meet the minimum for a meaningful ranking, all of them MAY drop the minimum, and all SHALL drop it under the same condition. Unrated movies SHALL never be picked.

#### Scenario: Single-vote outlier
- **WHEN** a movie has a 10.0 average from one vote
- **THEN** it does not appear in the highest-rated ranking

#### Scenario: Single-vote low outlier
- **WHEN** a movie has a 1.0 average from one vote and enough movies have many votes for the minimum to apply
- **THEN** it does not appear in the lowest-rated ranking

#### Scenario: Dashboard agrees with Stats
- **WHEN** the catalogue has a 10.0 movie with 1 vote and enough movies with many votes for the minimum to apply
- **THEN** the Dashboard's Top Rated highlight shows the same movie as the first entry of the Stats Highest Rated ranking
