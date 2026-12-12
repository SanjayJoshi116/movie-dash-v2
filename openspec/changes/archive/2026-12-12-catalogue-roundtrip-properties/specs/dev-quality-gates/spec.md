## ADDED Requirements

### Requirement: The catalogue file format is tested on generated values
The server test suite SHALL check the catalogue file's read and write rules on generated values,
not only hand-picked ones: values mixing separators, quotes, line breaks, carriage returns, tabs,
formula characters, a byte-order-mark character, emoji, right-to-left text and long text, in files
with and without a byte-order mark, with LF or CRLF line endings, with and without a trailing
newline. It SHALL check that a written value reads back as written (apart from the documented
normalisations), that rewriting a file the application wrote reproduces it byte for byte, and that
formula escaping is applied exactly once. The generated cases SHALL be the same on every run, and a
failure SHALL report the seed and the value that failed so the case can be replayed.

#### Scenario: An odd value breaks the round trip
- **WHEN** a change to the writer makes a value containing a carriage return read back differently
- **THEN** the server suite fails and prints the seed and the value

#### Scenario: Replaying a failure
- **WHEN** a developer runs the round-trip tests with the reported seed
- **THEN** the same value is generated and the same check fails

#### Scenario: Same cases in CI
- **WHEN** the suite runs twice without a seed given
- **THEN** both runs test the same values
