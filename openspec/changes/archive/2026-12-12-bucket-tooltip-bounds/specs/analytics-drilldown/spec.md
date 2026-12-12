## ADDED Requirements

### Requirement: Bucketed charts state each bucket's real bounds
Every chart that counts or averages movies in value buckets (rating and runtime buckets, on the Dashboard and the Stats tabs) SHALL keep its short bar labels and SHALL state, for each bucket, which values it includes. The statement SHALL appear in the bar's tooltip and as a column of the chart's data table (and its CSV). It SHALL say that the upper bound is excluded, except for the last bucket, which SHALL be described as reaching the top of the scale (10.0 for ratings) or as open-ended (runtime). These bounds SHALL be the ones the bucket counts and its drill-down uses.

#### Scenario: Rating bucket tooltip
- **WHEN** the user hovers the "4–6" bar of a rating chart
- **THEN** the tooltip says the bar covers 4.0 to under 6.0

#### Scenario: Last buckets
- **WHEN** the user opens the data table of the vote distribution and of the runtime distribution
- **THEN** the last vote bucket ("9–10") reads 9.0 to 10.0, and the last runtime bucket reads as 180 minutes and over

#### Scenario: Bounds agree with the drill-down
- **WHEN** the user clicks a bucket whose table row says "90 to under 120 min"
- **THEN** the Movies runtime filter covers 90 to 119 minutes, and the listed movies equal the bar's count
