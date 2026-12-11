## MODIFIED Requirements

### Requirement: Top-rated rankings require meaningful vote counts
The "highest rated" and "lowest rated" rankings on the Stats page and the Dashboard's "Top Rated" highlight SHALL include only movies with at least a minimum number of votes, and SHALL apply the same rule. The Stats People tab's "Highest Rated Directors" and "Highest Rated Actors & Actresses" SHALL average only movies that meet the same rule, and SHALL still require at least 2 such movies per person. When too few movies meet the minimum for a meaningful ranking, all of them MAY drop the minimum, and all SHALL drop it under the same condition. Unrated movies SHALL never be picked.

#### Scenario: Single-vote outlier
- **WHEN** a movie has a 10.0 average from one vote
- **THEN** it does not appear in the highest-rated ranking

#### Scenario: Single-vote low outlier
- **WHEN** a movie has a 1.0 average from one vote and enough movies have many votes for the minimum to apply
- **THEN** it does not appear in the lowest-rated ranking

#### Scenario: Dashboard agrees with Stats
- **WHEN** the catalogue has a 10.0 movie with 1 vote and enough movies with many votes for the minimum to apply
- **THEN** the Dashboard's Top Rated highlight shows the same movie as the first entry of the Stats Highest Rated ranking

#### Scenario: Director with few-vote films
- **WHEN** enough movies have many votes for the minimum to apply, and a director's films are rated 10.0 from 1 vote each
- **THEN** that director does not appear in "Highest Rated Directors"

#### Scenario: Small catalogue keeps person rankings
- **WHEN** fewer movies meet the vote minimum than the ranking needs, and a director has two rated films
- **THEN** that director can appear in "Highest Rated Directors", as with the other rankings
